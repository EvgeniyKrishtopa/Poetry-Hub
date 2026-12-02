// The one read made through the Supabase CLI. `spawn` and `env` are passed in, so tests see how the CLI is started.
import { ReadError } from "./run-check.mjs";

// `--no`: without a local install npx would otherwise download the latest CLI and hand it the access token.
const CLI_ARGUMENTS = ["--no", "supabase", "migration", "list", "--linked", "--output-format", "json"];
const CLI_TIMEOUT_MS = 120_000;

/**
 * The CLI also takes its project from env files in the repository, which beat the link file, so the ref is set in its
 * environment, where it wins over both: migrations and settings then come from one project.
 * The CLI's own error text is not passed on: it can quote a connection string with the database password.
 */
export function listMigrations({ ref, cwd, env, spawn }) {
  const childEnv = { ...env, SUPABASE_PROJECT_ID: ref };
  const stdio = ["ignore", "pipe", "ignore"];
  const options = { cwd, env: childEnv, stdio, encoding: "utf8", timeout: CLI_TIMEOUT_MS };
  const result = spawn("npx", CLI_ARGUMENTS, options);
  if (result.status !== 0) {
    throw new ReadError("the CLI failed; run `npx supabase migration list --linked` to see why");
  }
  return result.stdout;
}
