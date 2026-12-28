// Reads a data dump of `supabase db dump --data-only --use-copy`. Pure: text in, values out.
//
// A table is one block: a `COPY "schema"."table" ("column", ...) FROM stdin;` line, one line per row, and a line with
// `\.` alone. A tab or a line break inside a value is written as `\t` or `\n`, so a row never spans two lines.

const COPY_LINE_PATTERN = /^COPY "?([^".]+)"?\."?([^".]+)"? \((.+)\) FROM stdin;$/;
const END_OF_ROWS = "\\.";
const NULL_FIELD = "\\N";
const ESCAPE_PATTERN = /\\(.)/g;
const ESCAPED_CHARACTERS = { b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };

export const ACCOUNTS_TABLE = "auth.users";
const POEMS_TABLE = "public.poems";
const PROFILES_TABLE = "public.author_profiles";
const FILES_TABLE = "storage.objects";
/** A dump writes a block for an empty table too, so one without these is not whole. */
export const REQUIRED_TABLES = [ACCOUNTS_TABLE, PROFILES_TABLE, POEMS_TABLE, FILES_TABLE];
export const BUCKETS = ["author-photos", "poem-illustrations"];

function parseColumns(list) {
  const names = list.split(", ");
  return names.map((name) => name.replaceAll('"', ""));
}

/**
 * `{ ok: true, tables }`, where `tables` maps `schema.table` to its `columns` and its raw `rows`; `{ ok: false }` for a
 * file that was cut short, whose last block has no end, or damaged. A dump writes a carriage return inside a value as
 * `\r`, and psql would take a raw one after `\.` for the end of the table and run the next line as a command.
 */
export function parseDump(text) {
  const tables = new Map();
  let current;
  for (const line of text.split("\n")) {
    if (current !== undefined) {
      if (line.includes("\r")) return { ok: false };
      if (line === END_OF_ROWS) current = undefined;
      else current.rows.push(line);
      continue;
    }
    const match = COPY_LINE_PATTERN.exec(line);
    if (match === null) continue;
    const [, schema, name, columnList] = match;
    current = { columns: parseColumns(columnList), rows: [] };
    tables.set(`${schema}.${name}`, current);
  }
  if (current !== undefined) return { ok: false };
  return { ok: true, tables };
}

export function decodeField(field) {
  if (field === NULL_FIELD) return null;
  return field.replace(ESCAPE_PATTERN, (_match, character) => ESCAPED_CHARACTERS[character] ?? character);
}

/** For text without tabs and line breaks, such as what `JSON.stringify` returns. */
export function encodeField(text) {
  return text.replaceAll("\\", "\\\\");
}

/** The rows of one table as objects of decoded text values; none when the dump has no such table. */
function readRows(tables, tableName) {
  const table = tables.get(tableName);
  if (table === undefined) return [];
  return table.rows.map((row) => {
    const fields = row.split("\t");
    const entries = table.columns.map((column, index) => [column, decodeField(fields[index])]);
    return Object.fromEntries(entries);
  });
}

export function countRows(tables) {
  const entries = [...tables].map(([name, table]) => [name, table.rows.length]);
  return Object.fromEntries(entries);
}

/** The pictures the site shows: a file that no row names is a leftover. */
export function listNamedPictures(tables) {
  const [photosBucket, illustrationsBucket] = BUCKETS;
  const profiles = readRows(tables, PROFILES_TABLE);
  const poems = readRows(tables, POEMS_TABLE);
  const photos = profiles.map((profile) => ({ bucket: photosBucket, path: profile.photo_path }));
  const illustrations = poems.map((poem) => ({ bucket: illustrationsBucket, path: poem.illustration_path }));
  return [...photos, ...illustrations].filter((picture) => picture.path !== null);
}

/** The numbers the site shows: a profile without both names is a draft. */
export function countNumbers(tables) {
  const poems = readRows(tables, POEMS_TABLE);
  const profiles = readRows(tables, PROFILES_TABLE);
  const authors = profiles.filter((profile) => profile.first_name !== null && profile.last_name !== null);
  const pictures = listNamedPictures(tables);
  return { poems: poems.length, authors: authors.length, pictures: pictures.length };
}

/** Every file the two buckets hold, leftovers included, as Storage itself recorded it. */
export function listPictures(tables) {
  const files = readRows(tables, FILES_TABLE);
  const pictures = files.filter((file) => BUCKETS.includes(file.bucket_id));
  return pictures.map((file) => {
    // An upload that broke off can leave a row with no metadata: a file whose size is unknown.
    const metadata = file.metadata === null ? {} : JSON.parse(file.metadata);
    return {
      bucket: file.bucket_id,
      path: file.name,
      size: metadata.size,
      type: metadata.mimetype,
      cacheControl: metadata.cacheControl,
    };
  });
}
