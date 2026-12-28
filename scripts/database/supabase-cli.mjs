// How the backup commands start the Supabase CLI. Only the migration list goes another way: the hosted check's own
// `listMigrations` (scripts/hosted-config/).
import { REPOSITORY_ROOT } from "../hosted-config/local-project.mjs";

// `--no`: without a local install npx would otherwise download the latest CLI and hand it the stored login.
const CLI = ["--no", "supabase"];
export const LOCAL_TARGET = { kind: "local" };

// CLI 3 has no flag that names the local stack: a command without `--remote` is a local one.
function targetArguments(target) {
  if (target.kind === "hosted") return [`--remote=${target.ref}`];
  if (target.kind === "local") return [];
  throw new TypeError("unknown target");
}

// The variable beats the CLI's link file and names the local stack's containers, so it is set for a hosted target, where
// it also beats the repository's env files, and never handed down for a local one.
function childEnvironment(env, target) {
  const childEnv = { ...env };
  delete childEnv.SUPABASE_PROJECT_ID;
  if (target.kind === "hosted") childEnv.SUPABASE_PROJECT_ID = target.ref;
  return childEnv;
}

/** The same command for the owner to run by hand, where the CLI's own error is seen on their screen only. */
export function commandByHand(target, command) {
  const words = ["npx", "supabase", ...command, ...targetArguments(target)];
  return words.join(" ");
}

/**
 * `target` is `{ kind: "local" }` or `{ kind: "hosted", ref }`. The CLI's output is not collected: its error text can quote
 * a connection string with a password.
 */
export function runSupabase({ spawn, env }, target, command, { timeoutMs } = {}) {
  const cliArguments = [...CLI, ...command, ...targetArguments(target)];
  const childEnv = childEnvironment(env, target);
  const options = { cwd: REPOSITORY_ROOT, env: childEnv, stdio: "ignore", timeout: timeoutMs };
  const result = spawn("npx", cliArguments, options);
  return { ok: result.status === 0 };
}

// The next two take no target, so there is no way to ask for them on a hosted project.

/** Erases the local database and builds its structure up to one migration, without the test data. */
export function resetLocalDatabase(io, lastVersion) {
  return runSupabase(io, LOCAL_TARGET, ["db", "reset", "--no-seed", "--version", lastVersion]);
}

/** Applies the repository's migrations that the local database does not have yet. */
export function applyLaterMigrations(io) {
  return runSupabase(io, LOCAL_TARGET, ["migration", "up"]);
}
