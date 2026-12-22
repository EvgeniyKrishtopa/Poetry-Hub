// The keep-alive read: one request to the hosted project's REST API, so Supabase Free sees database activity and does
// not pause the project after a quiet week. Everything that touches the outside world is passed in, so tests run it
// without a network.

const URL_VARIABLE = "SUPABASE_URL";
const KEY_VARIABLE = "SUPABASE_PUBLISHABLE_KEY";

// The anonymous role may read the id column of `poems` under RLS, and an empty table still runs a database query.
const READ_PATH = "/rest/v1/poems?select=id&limit=1";
const ALLOWED_PROTOCOLS = ["http:", "https:"];
// GitHub shows the key variable in a public log, so only a publishable key may sit there: a secret key put there by
// mistake would be published and the run would still go green. Printable ASCII only, so a character a header cannot
// hold is caught here instead of reading as a network error.
const PUBLISHABLE_KEY_PATTERN = /^sb_publishable_[\x21-\x7E]+$/;
const JSON_CONTENT_TYPE = "application/json";
const CAUSE_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;
const REQUEST_TIMEOUT_MS = 30_000;
const MS_PER_SECOND = 1000;

const NOT_CONFIGURED_NOTICE =
  `::notice::keep-alive: not configured, nothing was read ` +
  `(set the repository variables ${URL_VARIABLE} and ${KEY_VARIABLE})`;

function ok(...lines) {
  return { ok: true, lines };
}

function fail(...lines) {
  return { ok: false, lines };
}

// GitHub passes a variable that does not exist as an empty string, and a pasted value may carry spaces or a newline.
function readVariable(env, name) {
  const value = env[name] ?? "";
  return value.trim();
}

// Built from the read path and the address together, so a trailing slash cannot double the slash before `/rest`.
function buildReadUrl(address) {
  if (!URL.canParse(READ_PATH, address)) return undefined;
  const readUrl = new URL(READ_PATH, address);
  if (!ALLOWED_PROTOCOLS.includes(readUrl.protocol)) return undefined;
  return readUrl;
}

// Only the error's type, and the cause's code when it is a plain upper-case constant of Node's such as ENOTFOUND, are
// printed: the message may quote the address or the key, and a code of any other shape is not trusted into a log line.
function describeRequestError(error) {
  if (error.name === "TimeoutError") {
    const seconds = REQUEST_TIMEOUT_MS / MS_PER_SECOND;
    return `keep-alive: no answer within ${seconds} s`;
  }
  const code = error.cause?.code;
  if (typeof code === "string" && CAUSE_CODE_PATTERN.test(code)) {
    return `keep-alive: network error (${error.name}, ${code})`;
  }
  return `keep-alive: network error (${error.name})`;
}

export async function pingDatabase({ env, fetchApi }) {
  const address = readVariable(env, URL_VARIABLE);
  const key = readVariable(env, KEY_VARIABLE);

  if (address === "" && key === "") return ok(NOT_CONFIGURED_NOTICE);
  if (address === "") return fail(`keep-alive: ${URL_VARIABLE} is not set (set both variables or neither)`);
  if (key === "") return fail(`keep-alive: ${KEY_VARIABLE} is not set (set both variables or neither)`);
  if (!PUBLISHABLE_KEY_PATTERN.test(key)) {
    // The value is never printed. The hint is for a secret key that was set by mistake: it has been shown in a log.
    return fail(
      `keep-alive: ${KEY_VARIABLE} is not a publishable key (it starts with sb_publishable_); ` +
        `if it holds a secret key, rotate that key`,
    );
  }

  const readUrl = buildReadUrl(address);
  if (readUrl === undefined) return fail(`keep-alive: ${URL_VARIABLE} is not a valid address`);

  // Node's fetch follows redirects by default, so a mistyped address that redirects to a page answering 200 would turn
  // the run green with no database query. `manual` hands the 3xx back, and it fails like any other status.
  const request = {
    method: "GET",
    // The publishable key goes in `apikey`, never as a bearer token: it is not a JWT.
    headers: { apikey: key },
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  };

  let response;
  try {
    response = await fetchApi(readUrl.href, request);
  } catch (error) {
    return fail(describeRequestError(error));
  }

  // The answer's body is never read or printed: an error body can quote the request.
  const line = `keep-alive: status ${response.status}`;
  if (!response.ok) return fail(line);

  // A mistyped address can land on a site that answers 200 to any path with no database read behind it. PostgREST
  // answers the read with JSON, so a 2xx of another content type does not count. Only the header is looked at.
  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.toLowerCase().startsWith(JSON_CONTENT_TYPE);
  if (!isJson) return fail(`${line} but the answer is not JSON`);
  return ok(line);
}
