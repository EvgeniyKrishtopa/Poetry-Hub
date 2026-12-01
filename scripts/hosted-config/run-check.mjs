// The order of the hosted check: guards first, then the three reads, then the comparison. Everything that touches
// the outside world is passed in, so tests run it without a project, a CLI or a network.
import { compareAuthConfig, compareMigrations, compareSeededAccounts, parseAppliedVersions } from "./compare.mjs";

const REQUIRED_VARIABLES = ["SUPABASE_ACCESS_TOKEN", "SUPABASE_PROJECT_REF", "EXPECTED_SITE_URL"];
// A hosted project ref. Checked before it becomes part of a request address.
const PROJECT_REF_PATTERN = /^[a-z]{20}$/;
const MANAGEMENT_API = "https://api.supabase.com/v1/projects";
const SEEDED_ACCOUNTS_QUERY =
  "select row_security_active('auth.users') as filtered, count(*)::int as seeded " +
  "from auth.users where lower(email) like '%@example.test'";

const REQUEST_TIMEOUT_MS = 30_000;

/**
 * A failed read whose message was written here and holds no secret. Only these messages are printed: another error's
 * text may quote the token (an invalid header value) or an answer's body (a JSON parse error).
 */
export class ReadError extends Error {}

function fail(...lines) {
  return { ok: false, lines };
}

function readSiteOrigin(value) {
  if (!URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (url.protocol !== "https:") return undefined;
  return url.origin;
}

/** The body of one Management API answer. An error carries the status only: a body may hold secrets. */
async function requestJson(fetchApi, url, token, body) {
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const method = body === undefined ? "GET" : "POST";
  const payload = body === undefined ? undefined : JSON.stringify(body);
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const response = await fetchApi(url, { method, headers, body: payload, signal });
  if (!response.ok) throw new ReadError(`HTTP ${response.status}`);
  return response.json();
}

/** One part of the check. A part that cannot be read is a problem, never a pass. */
async function checkPart(name, check) {
  try {
    return await check();
  } catch (error) {
    // Another error gives its type only (`TimeoutError`, `SyntaxError`), never its text.
    const reason = error instanceof ReadError ? error.message : error.name;
    return [`${name}: could not be read (${reason})`];
  }
}

export async function runCheck({ env, readLinkedRefFile, readRepoVersions, listMigrations, fetchApi }) {
  const unset = REQUIRED_VARIABLES.filter((name) => !env[name]);
  if (unset.length > 0) return fail(`set these variables in your shell: ${unset.join(", ")}`);

  const ref = env.SUPABASE_PROJECT_REF;
  if (!PROJECT_REF_PATTERN.test(ref)) return fail("SUPABASE_PROJECT_REF is not a project ref (20 letters)");

  const siteOrigin = readSiteOrigin(env.EXPECTED_SITE_URL);
  if (siteOrigin === undefined) return fail("EXPECTED_SITE_URL is not an https address");

  // The CLI takes SUPABASE_PROJECT_ID over its link file, so the guard reads them in the same order.
  const linkedRef = env.SUPABASE_PROJECT_ID || readLinkedRefFile();
  if (linkedRef !== ref) {
    return fail("the CLI is not linked to SUPABASE_PROJECT_REF: run `npx supabase link --project-ref <ref>`");
  }

  const token = env.SUPABASE_ACCESS_TOKEN;
  const projectUrl = `${MANAGEMENT_API}/${ref}`;

  const migrationProblems = await checkPart("migration list", async () => {
    const output = listMigrations(ref);
    const appliedVersions = parseAppliedVersions(output);
    const repoVersions = readRepoVersions();
    return compareMigrations(repoVersions, appliedVersions);
  });
  const configProblems = await checkPart("auth config", async () => {
    const config = await requestJson(fetchApi, `${projectUrl}/config/auth`, token);
    return compareAuthConfig(config, siteOrigin);
  });
  const accountProblems = await checkPart("example.test accounts", async () => {
    const queryUrl = `${projectUrl}/database/query/read-only`;
    const rows = await requestJson(fetchApi, queryUrl, token, { query: SEEDED_ACCOUNTS_QUERY });
    return compareSeededAccounts(rows);
  });

  const problems = [...migrationProblems, ...configProblems, ...accountProblems];
  if (problems.length > 0) return fail(...problems);
  return { ok: true, lines: ["the hosted project matches the expected setup"] };
}
