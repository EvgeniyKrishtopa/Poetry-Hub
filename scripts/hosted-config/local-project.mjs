// What this checkout knows about the hosted project: the CLI's link and the repository's migrations. Used by the hosted
// check and by the backup commands (scripts/database/).
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT_URL = new URL("../../", import.meta.url);
const MIGRATIONS_FOLDER = new URL("supabase/migrations/", ROOT_URL);
const LINKED_REF_FILE = new URL("supabase/.temp/project-ref", ROOT_URL);
const MIGRATION_FILE_PATTERN = /^(\d+)_.*\.sql$/;

export const REPOSITORY_ROOT = fileURLToPath(ROOT_URL);
// A hosted project ref. Checked before it becomes part of a request address or of a command.
export const PROJECT_REF_PATTERN = /^[a-z]{20}$/;

export function readLinkedRefFile() {
  try {
    const content = readFileSync(LINKED_REF_FILE, "utf8");
    return content.trim();
  } catch {
    return undefined;
  }
}

/** The project the CLI acts on: it takes SUPABASE_PROJECT_ID over its link file, so this reads them in the same order. */
export function findLinkedRef({ env, readLinkedRefFile }) {
  return env.SUPABASE_PROJECT_ID || readLinkedRefFile();
}

export function readRepoVersions() {
  const fileNames = readdirSync(MIGRATIONS_FOLDER);
  const matches = fileNames.map((fileName) => MIGRATION_FILE_PATTERN.exec(fileName));
  const migrationMatches = matches.filter((match) => match !== null);
  return migrationMatches.map((match) => match[1]);
}
