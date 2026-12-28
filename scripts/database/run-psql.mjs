// Runs psql inside the local stack's database container, because the owner's machine has none.
import { MARKERS, touchesAccounts } from "./load-script.mjs";
import { fail } from "./result.mjs";

/** The CLI names the container after `project_id` in supabase/config.toml. */
export const DATABASE_CONTAINER = "supabase_db_Poetry-Hub";
const PSQL = [
  "psql",
  "--no-psqlrc",
  "--quiet",
  "--no-align",
  "--tuples-only",
  // Without it psql goes on after a refused row, reads the table's other rows as commands and still exits with 0.
  "--set=ON_ERROR_STOP=1",
  // Errors are reported by their code only: the full text quotes the refused row.
  "--set=VERBOSITY=sqlstate",
];
const LOCAL_CONNECTION = ["--username=postgres", "--dbname=postgres"];
const ERROR_CODE_PATTERN = /ERROR:\s+([0-9A-Z]{5})/;

function connectionArguments(target) {
  if (target.kind === "local") return LOCAL_CONNECTION;
  throw new TypeError("unknown target");
}

function startPsql({ spawn }, target, input) {
  const connection = connectionArguments(target);
  const command = ["exec", "-i", DATABASE_CONTAINER, ...PSQL, ...connection];
  return spawn("docker", command, { input, encoding: "utf8", maxBuffer: Infinity });
}

function describeRefusal(stepName, code) {
  const line = `${stepName}: refused by the database (error ${code}), and every change was taken back`;
  if (!touchesAccounts(stepName)) return [line];
  return [line, "Supabase changes its account tables from time to time, so a backup may not fit a newer or older version"];
}

/**
 * Runs what `buildLoadScript` built. `{ ok: true, beganAt }`, or `{ ok: false, isUnknown, lines }`: without the last
 * marker and without an error code the connection was lost, and then nobody can tell whether the rows were replaced.
 */
export function runLoadScript(io, target, { text, steps }) {
  const result = startPsql(io, target, text);
  const printed = result.stdout.split("\n");
  if (printed.includes(MARKERS.committed)) {
    const beganLine = printed.find((line) => line.startsWith(MARKERS.began));
    return { ok: true, beganAt: beganLine.slice(MARKERS.began.length) };
  }
  const refusal = ERROR_CODE_PATTERN.exec(result.stderr);
  if (refusal === null) {
    const failure = fail("the database stopped answering, so it is unknown whether the rows were replaced");
    return { ...failure, isUnknown: true };
  }
  const lastStep = printed.findLast((line) => line.startsWith(MARKERS.step));
  const stepNumber = Number(lastStep.slice(MARKERS.step.length));
  const lines = describeRefusal(steps[stepNumber], refusal[1]);
  return { ...fail(...lines), isUnknown: false };
}

/** The answer of a query that returns one JSON value. */
export function readJson(io, target, query) {
  const result = startPsql(io, target, query);
  if (result.status !== 0) return { ok: false };
  const value = JSON.parse(result.stdout);
  return { ok: true, value };
}
