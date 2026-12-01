// The deploy gate: compares the linked hosted Supabase project with the expected setup and exits non-zero naming each
// mismatch. Run by hand right before a deploy, never in CI: docs/environment.md, "Hosted config check".
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { ReadError, runCheck } from "./hosted-config/run-check.mjs";

const REPOSITORY_ROOT = new URL("../", import.meta.url);
const MIGRATIONS_FOLDER = new URL("supabase/migrations/", REPOSITORY_ROOT);
const LINKED_REF_FILE = new URL("supabase/.temp/project-ref", REPOSITORY_ROOT);
const MIGRATION_FILE_PATTERN = /^(\d+)_.*\.sql$/;
const CLI_TIMEOUT_MS = 120_000;

function readLinkedRefFile() {
  try {
    const content = readFileSync(LINKED_REF_FILE, "utf8");
    return content.trim();
  } catch {
    return undefined;
  }
}

function readRepoVersions() {
  const fileNames = readdirSync(MIGRATIONS_FOLDER);
  const matches = fileNames.map((fileName) => MIGRATION_FILE_PATTERN.exec(fileName));
  const migrationMatches = matches.filter((match) => match !== null);
  return migrationMatches.map((match) => match[1]);
}

// The CLI's own error text is not passed on: it can quote a connection string with the database password.
function listMigrations() {
  const cliArguments = ["supabase", "migration", "list", "--linked", "--output-format", "json"];
  const cwd = fileURLToPath(REPOSITORY_ROOT);
  const stdio = ["ignore", "pipe", "ignore"];
  const result = spawnSync("npx", cliArguments, { cwd, stdio, encoding: "utf8", timeout: CLI_TIMEOUT_MS });
  if (result.status !== 0) {
    throw new ReadError("the CLI failed; run `npx supabase migration list --linked` to see why");
  }
  return result.stdout;
}

const io = { env: process.env, readLinkedRefFile, readRepoVersions, listMigrations, fetchApi: fetch };
const { ok, lines } = await runCheck(io);
const print = ok ? console.log : console.error;
for (const line of lines) print(`check:hosted: ${line}`);
process.exitCode = ok ? 0 : 1;
