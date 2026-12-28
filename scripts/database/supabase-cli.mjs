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

/** The first number of the installed CLI's version; undefined when it does not start. */
export function readCliMajor({ spawn, env }) {
  // Without the `--` npx answers with its own version.
  const version = ["--no", "--", "supabase", "--version"];
  const childEnv = childEnvironment(env, LOCAL_TARGET);
  const options = { cwd: REPOSITORY_ROOT, env: childEnv, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] };
  const result = spawn("npx", version, options);
  if (result.status !== 0) return undefined;
  const [major] = result.stdout.trim().split(".");
  return major;
}

/** How the owner sees what the given buckets hold. */
export function listByHand(target, buckets) {
  const names = [...new Set(buckets)];
  return names.map((bucket) => {
    const byHand = commandByHand(target, ["storage", "ls", "-r", `ss:///${bucket}`, "--experimental"]);
    return `to see the files of ${bucket}, run: ${byHand}`;
  });
}

function runLocally(io, command) {
  const result = runSupabase(io, LOCAL_TARGET, command);
  const byHand = commandByHand(LOCAL_TARGET, command);
  return { ...result, byHand };
}

// The next two take no target, so there is no way to ask for them on a hosted project.

/** Erases the local database and builds its structure up to one migration, without the test data. */
export function resetLocalDatabase(io, lastVersion) {
  return runLocally(io, ["db", "reset", "--no-seed", "--version", lastVersion]);
}

/** Applies the repository's migrations that the local database does not have yet. */
export function applyLaterMigrations(io) {
  return runLocally(io, ["migration", "up"]);
}
