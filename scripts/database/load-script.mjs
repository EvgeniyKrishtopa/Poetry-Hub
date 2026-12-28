// Builds what psql reads to replace a target's rows with a backup's. Pure: parsed tables in, text out.
//
// Only rows are taken from the dump, each table behind a command written here: running the dump itself could leave
// nothing out, and psql would execute whatever the file says.
import { ACCOUNTS_TABLE } from "./dump-file.mjs";

const IDENTITIES_TABLE = "auth.identities";
const SECOND_FACTOR_TABLES = ["auth.mfa_factors", "auth.mfa_recovery_code_sets", "auth.mfa_recovery_codes"];
/**
 * Every `auth` table that points at an account, also through another table. Emptied by name and without `cascade`, so a
 * table that Supabase adds later stops the restore instead of losing its rows unnoticed.
 */
const ACCOUNT_TABLES = [
  ACCOUNTS_TABLE,
  IDENTITIES_TABLE,
  ...SECOND_FACTOR_TABLES,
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
// Hashes of real addresses, which match nobody once the local clean-up has replaced the addresses.
const BANNED_EMAILS_TABLE = "public.banned_emails";

const OPENING_STEP = "opening the transaction";
const EMPTYING_STEP = "emptying the tables";

/** What psql prints while it works, so that the caller knows how far it came. */
export const MARKERS = { began: "began ", step: "step ", committed: "committed" };

// With this role no trigger runs and no foreign key is checked, so the tables can be loaded in any order.
const OPEN_TRANSACTION = `set client_encoding = 'UTF8';
begin;
set local session_replication_role = replica;
select '${MARKERS.began}' || (to_jsonb(now()) #>> '{}');`;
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

const HIDE_ACCOUNTS = `update auth.users set
  email = concat(id, '@example.test'),
  email_change = '',
  raw_user_meta_data = '{}',
  phone = null,
  phone_change = '',
  encrypted_password = null;`;

// The provider's own account id stays, so that its owner still reaches their profile when they sign in.
const HIDE_IDENTITIES = `update auth.identities set
  identity_data = jsonb_build_object('sub', provider_id, 'email', concat(user_id, '@example.test'));`;

const LOCAL_CLEAN_UP = [
  { name: ACCOUNTS_TABLE, sql: HIDE_ACCOUNTS },
  { name: IDENTITIES_TABLE, sql: HIDE_IDENTITIES },
];

function quoteName(tableName) {
  const parts = tableName.split(".");
  return parts.map((part) => `"${part}"`).join(".");
}

function emptyTables(names) {
  const list = names.map(quoteName).join(", ");
  return { name: EMPTYING_STEP, sql: `truncate ${list};` };
}

function copyTable(name, { columns, rows }) {
  const columnList = columns.map((column) => `"${column}"`).join(", ");
  const lines = [`copy ${quoteName(name)} (${columnList}) from stdin;`, ...rows, "\\."];
  return { name, sql: lines.join("\n") };
}

function planTarget(target, publicTables) {
  if (target.kind === "hosted") {
    return { loaded: [ACCOUNTS_TABLE, IDENTITIES_TABLE, ...SECOND_FACTOR_TABLES, ...publicTables], cleanUp: [] };
  }
  if (target.kind === "local") {
    const harmless = publicTables.filter((name) => name !== BANNED_EMAILS_TABLE);
    return { loaded: [ACCOUNTS_TABLE, IDENTITIES_TABLE, ...harmless], cleanUp: LOCAL_CLEAN_UP };
  }
  throw new TypeError("unknown target");
}

/**
 * `{ text, steps }`: the text for psql, and the name of each numbered step it announces. Numbers and not names, because
 * psql runs a shell command it finds between backquotes in an announcement.
 */
export function buildLoadScript(target, tables) {
  const names = [...tables.keys()];
  const publicTables = names.filter((name) => name.startsWith(PUBLIC_PREFIX));
  const { loaded, cleanUp } = planTarget(target, publicTables);
  // A backup from before Supabase added recovery codes has no block for them.
  const present = loaded.filter((name) => tables.has(name));
  const steps = [
    { name: OPENING_STEP, sql: OPEN_TRANSACTION },
    emptyTables([...ACCOUNT_TABLES, ...publicTables]),
    ...present.map((name) => copyTable(name, tables.get(name))),
    { name: ACCOUNTS_TABLE, sql: CLEAR_TOKENS },
    ...cleanUp,
  ];
  const body = steps.map(({ sql }, index) => `\\echo ${MARKERS.step}${index}\n${sql}`);
  const text = [...body, CLOSING, ""].join("\n");
  return { text, steps: steps.map((step) => step.name) };
}

/** Whether a failed step works on tables that Supabase itself changes from time to time. */
export function touchesAccounts(stepName) {
  return stepName === EMPTYING_STEP || stepName.startsWith(AUTH_PREFIX);
}
