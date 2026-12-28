// What must be true before a command starts: the tools run, and the CLI is linked to a hosted project.
import { parseAppliedVersions } from "../hosted-config/compare.mjs";
import { listMigrations } from "../hosted-config/list-migrations.mjs";
import { PROJECT_REF_PATTERN, REPOSITORY_ROOT, findLinkedRef } from "../hosted-config/local-project.mjs";
import { ReadError } from "../hosted-config/run-check.mjs";
import { fail } from "./result.mjs";
import { LOCAL_TARGET, readCliMajor, runSupabase } from "./supabase-cli.mjs";

/** The CLI starts its own database tools in Docker, for a hosted project too. */
export function checkDocker({ spawn }) {
  const result = spawn("docker", ["info"], { stdio: "ignore" });
  if (result.status !== 0) return fail("Docker is not running: start Docker Desktop and run the command again");
  return { ok: true };
}

// Before version 3 a storage command without `--remote` went to the linked hosted project.
const CLI_MAJOR = "3";

export function checkLocalStack(io) {
  const major = readCliMajor(io);
  if (major !== CLI_MAJOR) return fail(`the Supabase CLI here is not version ${CLI_MAJOR}: run \`npm ci\` first`);
  const status = runSupabase(io, LOCAL_TARGET, ["status"]);
  if (!status.ok) return fail("the local stack is not running: run `npx supabase start` and then the command again");
  return { ok: true };
}

/** The hosted project this checkout is linked to. */
export function findHostedTarget({ env, readLinkedRefFile }) {
  const ref = findLinkedRef({ env, readLinkedRefFile });
  if (ref === undefined || !PROJECT_REF_PATTERN.test(ref)) {
    return fail("no hosted project is linked: run `npx supabase link --project-ref <ref>`");
  }
  return { ok: true, target: { kind: "hosted", ref } };
}

/** The local structure is built from this checkout, so it needs every migration that the rows were saved with. */
export function checkRepoMigrations(migrations, readRepoVersions) {
  const repoVersions = readRepoVersions();
  const unknown = migrations.filter((version) => !repoVersions.includes(version));
  if (unknown.length === 0) return { ok: true };
  const names = unknown.join(", ");
  return fail(`this checkout is too old, it has no migration ${names}: update it first`);
}

/** The versions of the migrations applied to the hosted project. */
export function readAppliedMigrations({ spawn, env }, target) {
  try {
    const output = listMigrations({ ref: target.ref, cwd: REPOSITORY_ROOT, env, spawn });
    const versions = parseAppliedVersions(output);
    return { ok: true, versions };
  } catch (error) {
    // Only a message written in this repository is passed on; another error's text can quote the CLI's answer.
    const reason = error instanceof ReadError ? error.message : error.name;
    return fail(`the migration list could not be read (${reason})`);
  }
}
