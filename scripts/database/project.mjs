// What must be true before a command starts: the tools run, and the CLI is linked to a hosted project.
import { parseAppliedVersions } from "../hosted-config/compare.mjs";
import { listMigrations } from "../hosted-config/list-migrations.mjs";
import { PROJECT_REF_PATTERN, REPOSITORY_ROOT } from "../hosted-config/local-project.mjs";
import { ReadError } from "../hosted-config/run-check.mjs";
import { fail } from "./result.mjs";

/** The CLI starts its own database tools in Docker, for a hosted project too. */
export function checkDocker({ spawn }) {
  const result = spawn("docker", ["info"], { stdio: "ignore" });
  if (result.status !== 0) return fail("Docker is not running: start Docker Desktop and run the command again");
  return { ok: true };
}

/** The hosted project this checkout is linked to. The CLI takes the variable over its link file, so this does too. */
export function findHostedTarget({ env, readLinkedRefFile }) {
  const ref = env.SUPABASE_PROJECT_ID || readLinkedRefFile();
  if (ref === undefined || !PROJECT_REF_PATTERN.test(ref)) {
    return fail("no hosted project is linked: run `npx supabase link --project-ref <ref>`");
  }
  return { ok: true, target: { kind: "hosted", ref } };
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
