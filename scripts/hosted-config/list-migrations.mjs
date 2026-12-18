// The one read made through the Supabase CLI. `spawn` and `env` are passed in, so tests see how the CLI is started.
import { ReadError } from "./run-check.mjs";

// `--no`: without a local install npx would otherwise download the latest CLI and hand it the access token.
const CLI_ARGUMENTS_BEFORE_TARGET = ["--no", "supabase", "migration", "list"];
const CLI_ARGUMENTS_AFTER_TARGET = ["--output-format", "json"];
const CLI_TIMEOUT_MS = 120_000;

/**
 * Since CLI 3 `migration list` acts on the local stack unless told otherwise, so the checked ref is named as an
 * explicit remote target. The ref is also set in the CLI's environment: it marks that project as the linked one, which
 * the CLI requires before it sends the database password, and it beats project env files in the repository.
 * The CLI's own error text is not passed on: it can quote a connection string with the database password.
 */
export function listMigrations({ ref, cwd, env, spawn }) {
  const remoteTarget = `--remote=${ref}`;
  const cliArguments = [...CLI_ARGUMENTS_BEFORE_TARGET, remoteTarget, ...CLI_ARGUMENTS_AFTER_TARGET];
  const childEnv = { ...env, SUPABASE_PROJECT_ID: ref };
  const stdio = ["ignore", "pipe", "ignore"];
  const options = { cwd, env: childEnv, stdio, encoding: "utf8", timeout: CLI_TIMEOUT_MS };
  const result = spawn("npx", cliArguments, options);
  if (result.status !== 0) {
    throw new ReadError(`the CLI failed; run \`npx supabase migration list ${remoteTarget}\` to see why`);
  }
  return result.stdout;
}
