// The deploy gate: compares the linked hosted Supabase project with the expected setup and exits non-zero naming each
// mismatch. Run by hand right before a deploy, never in CI: docs/environment.md, "Hosted config check".
import { spawnSync } from "node:child_process";

import { listMigrations } from "./hosted-config/list-migrations.mjs";
import { REPOSITORY_ROOT, readLinkedRefFile, readRepoVersions } from "./hosted-config/local-project.mjs";
import { runCheck } from "./hosted-config/run-check.mjs";

function listLinkedMigrations(ref) {
  return listMigrations({ ref, cwd: REPOSITORY_ROOT, env: process.env, spawn: spawnSync });
}

const io = {
  env: process.env,
  readLinkedRefFile,
  readRepoVersions,
  listMigrations: listLinkedMigrations,
  fetchApi: fetch,
};
const { ok, lines } = await runCheck(io);
const print = ok ? console.log : console.error;
for (const line of lines) print(`check:hosted: ${line}`);
process.exitCode = ok ? 0 : 1;
