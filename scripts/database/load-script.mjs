// Builds what psql reads to replace a target's rows with a backup's. Pure: parsed tables in, text out.
//
// Only rows are taken from the dump, each table behind a command written here: running the dump itself could leave
// nothing out, and psql would execute whatever the file says.
import { ACCOUNTS_TABLE, decodeField, encodeField } from "./dump-file.mjs";

const IDENTITIES_TABLE = "auth.identities";
const SECOND_FACTOR_TABLES = ["auth.mfa_factors", "auth.mfa_recovery_code_sets", "auth.mfa_recovery_codes"];
const HOSTED_ACCOUNT_TABLES = [ACCOUNTS_TABLE, IDENTITIES_TABLE, ...SECOND_FACTOR_TABLES];
/**
 * Every `auth` table that points at an account, also through another table. Emptied by name and without `cascade`, so a
 * table that Supabase adds later stops the restore instead of losing its rows unnoticed.
 */
const EMPTIED_ACCOUNT_TABLES = [
  ...HOSTED_ACCOUNT_TABLES,
  "auth.mfa_amr_claims",
  "auth.mfa_challenges",
  "auth.oauth_authorizations",
  "auth.oauth_consents",
  "auth.one_time_tokens",
  "auth.refresh_tokens",
  "auth.scim_users",
  "auth.sessions",
  "auth.webauthn_challenges",
  "auth.webauthn_credentials",
];
const PUBLIC_PREFIX = "public.";
const AUTH_PREFIX = "auth.";
// Hashes of real addresses, which match nobody in a copy without the addresses.
const BANNED_EMAILS_TABLE = "public.banned_emails";

const OPENING_STEP = "opening the transaction";
const EMPTYING_STEP = "emptying the tables";

/** What psql prints while it works, so that the caller knows how far it came. */
export const MARKERS = { step: "step ", committed: "committed" };

// With this role no trigger runs and no foreign key is checked, so the tables can be loaded in any order.
const OPEN_TRANSACTION = `set client_encoding = 'UTF8';
begin;
set local session_replication_role = replica;`;
const CLOSING = `commit;
\\echo ${MARKERS.committed}`;

// Empty strings and not nulls: Supabase Auth cannot read null in these columns.
const CLEAR_TOKENS = `update auth.users set
  confirmation_token = '',
  recovery_token = '',
  email_change_token_new = '',
  email_change_token_current = '',
  phone_change_token = '',
  reauthentication_token = '';`;

function madeUpAddress(userId) {
  return `${userId}@example.test`;
}

// The provider's own account id stays, so that its owner still reaches their profile when they sign in.
function madeUpIdentity(identity) {
  const providerId = decodeField(identity.provider_id);
  const address = madeUpAddress(identity.user_id);
  const data = JSON.stringify({ sub: providerId, email: address });
  return encodeField(data);
}

/**
 * What the local copy holds of an account: the `kept` columns, and the `madeUp` ones computed from the row. Any other
 * column is left out, also one that Supabase adds later, until somebody has looked at what it holds.
 */
const LOCAL_ACCOUNT_TABLES = {
  [ACCOUNTS_TABLE]: {
    kept: [
      "instance_id",
      "id",
      "aud",
      "role",
      "email_confirmed_at",
      "last_sign_in_at",
      "raw_app_meta_data",
      "is_super_admin",
      "created_at",
      "updated_at",
      "banned_until",
      "is_sso_user",
      "deleted_at",
      "is_anonymous",
    ],
    madeUp: {
      email: (account) => madeUpAddress(account.id),
      raw_user_meta_data: () => "{}",
      // Not left out, because Supabase Auth cannot read null here.
      email_change: () => "",
    },
  },
  [IDENTITIES_TABLE]: {
    kept: ["id", "provider_id", "user_id", "provider", "last_sign_in_at", "created_at", "updated_at"],
    madeUp: { identity_data: madeUpIdentity },
  },
};

/** Done here and not by an update in the database, because the database's own log quotes a row that it refuses. */
function hideReaders({ columns, rows }, { kept, madeUp }) {
  const keptColumns = columns.filter((column) => kept.includes(column));
  const newRows = rows.map((row) => {
    const fields = row.split("\t");
    const entries = columns.map((column, index) => [column, fields[index]]);
    const original = Object.fromEntries(entries);
    const keptFields = keptColumns.map((column) => original[column]);
    const madeUpFields = Object.values(madeUp).map((compute) => compute(original));
    return [...keptFields, ...madeUpFields].join("\t");
  });
  return { columns: [...keptColumns, ...Object.keys(madeUp)], rows: newRows };
}

function chooseLocalTables(tables, publicNames) {
  const accountNames = Object.keys(LOCAL_ACCOUNT_TABLES).filter((name) => tables.has(name));
  const accounts = accountNames.map((name) => {
    const table = tables.get(name);
    const hidden = hideReaders(table, LOCAL_ACCOUNT_TABLES[name]);
    return [name, hidden];
  });
  const harmless = publicNames.filter((name) => name !== BANNED_EMAILS_TABLE);
  return [...accounts, ...harmless.map((name) => [name, tables.get(name)])];
}

function chooseHostedTables(tables, publicNames) {
  // A backup from before Supabase added recovery codes has no block for them.
  const accountNames = HOSTED_ACCOUNT_TABLES.filter((name) => tables.has(name));
  return [...accountNames, ...publicNames].map((name) => [name, tables.get(name)]);
}

function chooseTables(target, tables, publicNames) {
  if (target.kind === "hosted") return chooseHostedTables(tables, publicNames);
  if (target.kind === "local") return chooseLocalTables(tables, publicNames);
  throw new TypeError("unknown target");
}

function quoteName(tableName) {
  const parts = tableName.split(".");
  return parts.map((part) => `"${part}"`).join(".");
}

function emptyTables(names) {
  const list = names.map(quoteName).join(", ");
  return { name: EMPTYING_STEP, sql: `truncate ${list};` };
}

function copyTable([name, { columns, rows }]) {
  const columnList = columns.map((column) => `"${column}"`).join(", ");
  const lines = [`copy ${quoteName(name)} (${columnList}) from stdin;`, ...rows, "\\."];
  return { name, sql: lines.join("\n") };
}

/**
 * `{ target, text, steps }`: the text for psql, the only target it may be sent to, and the name of each numbered step it
 * announces. Numbers and not names, because psql runs a shell command it finds between backquotes in an announcement.
 */
export function buildLoadScript(target, tables) {
  const publicNames = [...tables.keys()].filter((name) => name.startsWith(PUBLIC_PREFIX));
  const loaded = chooseTables(target, tables, publicNames);
  const steps = [
    { name: OPENING_STEP, sql: OPEN_TRANSACTION },
    emptyTables([...EMPTIED_ACCOUNT_TABLES, ...publicNames]),
    ...loaded.map(copyTable),
    { name: ACCOUNTS_TABLE, sql: CLEAR_TOKENS },
  ];
  const body = steps.map(({ sql }, index) => `\\echo ${MARKERS.step}${index}\n${sql}`);
  const text = [...body, CLOSING, ""].join("\n");
  return { target, text, steps: steps.map((step) => step.name) };
}

/** Whether a failed step works on tables that Supabase itself changes from time to time. */
export function touchesAccounts(stepName) {
  return stepName === EMPTYING_STEP || stepName.startsWith(AUTH_PREFIX);
}
