// Reads the data file of a backup, made by `supabase db dump --data-only --use-copy`. Pure: text in, values out.

// One table: its COPY line, one line per row, and a line with `\.` alone.
const TABLE_PATTERN = /^COPY "(\w+)"\."(\w+)" \((.+)\) FROM stdin;\n([\s\S]*?)^\\\.$/gm;
const ACCOUNT_TABLES = ["auth.users", "auth.identities"];
// Without them the admin could not sign in to a restored site.
const SECOND_FACTOR_TABLES = ["auth.mfa_factors", "auth.mfa_recovery_code_sets", "auth.mfa_recovery_codes"];
// Hashes of real addresses, which match nobody in a copy without the addresses.
const BANNED_EMAILS_TABLE = "public.banned_emails";
const FILES_TABLE = "storage.objects";

// Empty strings and not nulls, because Supabase Auth cannot read null in these columns.
const CLEAR_TOKENS = `update auth.users set confirmation_token = '', recovery_token = '', email_change_token_new = '',
  email_change_token_current = '', phone_change_token = '', reauthentication_token = '';`;
// The provider's account id stays, so its owner still reaches their profile when they sign in.
const HIDE_READERS = `update auth.users set email = id || '@example.test', encrypted_password = '', phone = null,
  raw_user_meta_data = '{}', email_change = '', phone_change = '';
update auth.identities
  set identity_data = jsonb_build_object('sub', provider_id, 'email', user_id || '@example.test');`;

function readTables(dump) {
  const matches = [...dump.matchAll(TABLE_PATTERN)];
  return matches.map(([block, schema, name, columns, rows]) => ({ name: `${schema}.${name}`, block, columns, rows }));
}

/** Every uploaded file as Storage recorded it: `{ bucket, path, size, type, cacheControl }`. */
export function listPictures(dump) {
  const tables = readTables(dump);
  const files = tables.find((table) => table.name === FILES_TABLE);
  if (files === undefined) throw new Error(`the data file is not whole: it has no ${FILES_TABLE}`);
  const columns = files.columns.replaceAll('"', "").split(", ");
  const rows = files.rows.split("\n").slice(0, -1);
  const records = rows.map((row) => row.split("\t"));
  // An upload that broke off leaves a row without metadata and no file.
  const uploaded = records.filter((fields) => fields[columns.indexOf("metadata")] !== "\\N");
  return uploaded.map((fields) => {
    const field = (column) => fields[columns.indexOf(column)].replaceAll("\\\\", "\\");
    const metadata = JSON.parse(field("metadata"));
    return {
      bucket: field("bucket_id"),
      path: field("name"),
      size: metadata.size,
      type: metadata.mimetype,
      cacheControl: metadata.cacheControl,
    };
  });
}

function buildLoadSql(loaded, lastStep) {
  const names = loaded.map((table) => table.name);
  const blocks = loaded.map((table) => table.block);
  return [
    "begin;",
    // With this role no trigger runs and no foreign key is checked, so the order of the tables does not matter.
    "set local session_replication_role = replica;",
    `truncate ${names.join(", ")} cascade;`,
    ...blocks,
    CLEAR_TOKENS,
    lastStep,
    "commit;",
    "",
  ].join("\n");
}

/** Replaces the local rows, all or none: made-up addresses, and no session, token or second factor. */
export function buildLocalSql(dump) {
  const tables = readTables(dump);
  const loaded = tables.filter(({ name }) => {
    return ACCOUNT_TABLES.includes(name) || (name.startsWith("public.") && name !== BANNED_EMAILS_TABLE);
  });
  return buildLoadSql(loaded, HIDE_READERS);
}

/** Replaces the rows of the real site, all or none. Sessions stay out, so everybody signs in again. */
export function buildSiteSql(dump) {
  const accountTables = [...ACCOUNT_TABLES, ...SECOND_FACTOR_TABLES];
  const tables = readTables(dump);
  const loaded = tables.filter(({ name }) => accountTables.includes(name) || name.startsWith("public."));
  return buildLoadSql(loaded, "");
}
