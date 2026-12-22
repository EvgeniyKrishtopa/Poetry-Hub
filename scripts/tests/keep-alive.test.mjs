// @vitest-environment node
// implements FR-4 and NFR-2 of deploy-preparation
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import { pingDatabase } from "../keep-alive/ping.mjs";

const ADDRESS = "https://abcdefghijklmnopqrst.supabase.co";
const KEY = "sb_publishable_test-key-value";
const READ_URL = `${ADDRESS}/rest/v1/poems?select=id&limit=1`;
const REQUEST_TIMEOUT_MS = 30_000;
const ENV = { SUPABASE_URL: ADDRESS, SUPABASE_PUBLISHABLE_KEY: KEY };
const ANSWER_BODY = `{"message":"Invalid API key ${KEY}","hint":"body-marker"}`;
const NOT_PUBLISHABLE_LINE =
  "keep-alive: SUPABASE_PUBLISHABLE_KEY is not a publishable key (it starts with sb_publishable_); " +
  "if it holds a secret key, rotate that key";
const NOT_CONFIGURED_LINE =
  "::notice::keep-alive: not configured, nothing was read " +
  "(set the repository variables SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY)";

function answering(response) {
  return vi.fn(async () => response);
}

// What PostgREST sends for the read: the JSON content type is what tells it from a site that answers 200 to any path.
function jsonAnswer(status = 200) {
  return new Response("[]", { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

function failingWith(error) {
  return vi.fn(async () => {
    throw error;
  });
}

function expectOneRead(fetchApi, url = READ_URL) {
  expect(fetchApi).toHaveBeenCalledTimes(1);
  const [[requestedUrl, request]] = fetchApi.mock.calls;
  expect(requestedUrl).toBe(url);
  expect(request).toEqual({
    method: "GET",
    headers: { apikey: KEY },
    redirect: "manual",
    signal: expect.any(AbortSignal),
  });
  // A timeout signal starts open: it aborts by itself after the limit.
  expect(request.signal.aborted).toBe(false);
}

function expectNothingPrinted(result, ...secrets) {
  const printed = result.lines.join("\n");
  for (const secret of secrets) expect(printed).not.toContain(secret);
}

describe("pingDatabase: an answer", () => {
  it("succeeds on 200 with an empty list, reading once and never the body", async () => {
    const response = jsonAnswer();
    const fetchApi = answering(response);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: true, lines: ["keep-alive: status 200"] });
    expectOneRead(fetchApi);
    expect(response.bodyUsed).toBe(false);
  });

  it("succeeds on a 2xx answer that is not 200", async () => {
    const fetchApi = answering(jsonAnswer(206));
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: true, lines: ["keep-alive: status 206"] });
  });

  it("accepts the JSON content type in any letter case", async () => {
    const response = new Response("[]", { headers: { "content-type": "Application/JSON" } });
    const fetchApi = answering(response);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: true, lines: ["keep-alive: status 200"] });
  });

  it.each([
    ["a page of HTML", { "content-type": "text/html; charset=utf-8" }],
    ["plain text", { "content-type": "text/plain" }],
    ["no content type at all", {}],
  ])("fails on a 200 that is %s, naming the status and printing no part of the answer", async (_case, headers) => {
    const response = new Response(ANSWER_BODY, { status: 200, headers });
    const fetchApi = answering(response);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: status 200 but the answer is not JSON"] });
    expectOneRead(fetchApi);
    expect(response.bodyUsed).toBe(false);
    expectNothingPrinted(result, KEY, "body-marker");
  });

  it.each([
    ["a redirect, which is not followed", 302],
    ["a refused key", 401],
    ["an unavailable project", 503],
  ])("fails on %s (%i), printing the status and neither the body nor the key", async (_case, status) => {
    const response = new Response(ANSWER_BODY, { status, headers: { location: "https://elsewhere.test/" } });
    const fetchApi = answering(response);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: [`keep-alive: status ${status}`] });
    expectOneRead(fetchApi);
    expect(response.bodyUsed).toBe(false);
    expectNothingPrinted(result, KEY, "body-marker", "elsewhere.test");
  });
});

describe("pingDatabase: no answer", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("bounds the request with AbortSignal.timeout of 30 s and hands that very signal to fetch", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const fetchApi = answering(jsonAnswer());
    await pingDatabase({ env: ENV, fetchApi });

    expect(timeoutSpy).toHaveBeenCalledTimes(1);
    expect(timeoutSpy).toHaveBeenCalledWith(REQUEST_TIMEOUT_MS);
    const [timeoutCall] = timeoutSpy.mock.results;
    const [[, request]] = fetchApi.mock.calls;
    expect(request.signal).toBe(timeoutCall.value);
  });

  it("fails on a timeout, naming the limit", async () => {
    const timeout = new DOMException("The operation was aborted due to timeout", "TimeoutError");
    const fetchApi = failingWith(timeout);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: no answer within 30 s"] });
    expectOneRead(fetchApi);
  });

  it("fails on a network error, naming its type and never its message", async () => {
    const networkError = new TypeError(`fetch failed: could not reach ${ADDRESS} with ${KEY}`);
    const fetchApi = failingWith(networkError);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: network error (TypeError)"] });
    expectOneRead(fetchApi);
    expectNothingPrinted(result, KEY, ADDRESS);
  });

  it("adds the cause's code to a network error when it is a plain upper-case code", async () => {
    const networkError = new TypeError(`fetch failed: ${KEY}`, { cause: { code: "ENOTFOUND" } });
    const fetchApi = failingWith(networkError);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: network error (TypeError, ENOTFOUND)"] });
    expectNothingPrinted(result, KEY);
  });

  it.each([
    ["a code that is not upper case", "enotfound"],
    ["a code that carries a second line", "ENOTFOUND\n::error::injected"],
    ["a code that is not a string", 5],
    ["a code that is empty", ""],
  ])("leaves out the cause's code when it is %s", async (_case, code) => {
    const networkError = new TypeError("fetch failed", { cause: { code } });
    const fetchApi = failingWith(networkError);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: network error (TypeError)"] });
  });
});

describe("pingDatabase: the variables", () => {
  it.each([
    ["both missing", {}],
    ["both empty strings, as GitHub passes a variable that does not exist", { SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "" }],
    ["both only spaces", { SUPABASE_URL: "   ", SUPABASE_PUBLISHABLE_KEY: " \n " }],
  ])("succeeds with a notice and no request when %s", async (_case, env) => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env, fetchApi });

    expect(result).toEqual({ ok: true, lines: [NOT_CONFIGURED_LINE] });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it.each([
    ["the key missing", { SUPABASE_URL: ADDRESS }, "SUPABASE_PUBLISHABLE_KEY"],
    ["the key an empty string", { SUPABASE_URL: ADDRESS, SUPABASE_PUBLISHABLE_KEY: "" }, "SUPABASE_PUBLISHABLE_KEY"],
    ["the key only spaces", { SUPABASE_URL: ADDRESS, SUPABASE_PUBLISHABLE_KEY: "  " }, "SUPABASE_PUBLISHABLE_KEY"],
    ["the address missing", { SUPABASE_PUBLISHABLE_KEY: KEY }, "SUPABASE_URL"],
    ["the address an empty string", { SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: KEY }, "SUPABASE_URL"],
    ["the address only spaces", { SUPABASE_URL: "  ", SUPABASE_PUBLISHABLE_KEY: KEY }, "SUPABASE_URL"],
  ])("fails naming the other variable, with no request, when only one is set: %s", async (_case, env, missing) => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env, fetchApi });

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([`keep-alive: ${missing} is not set (set both variables or neither)`]);
    expect(fetchApi).not.toHaveBeenCalled();
    expectNothingPrinted(result, KEY, ADDRESS);
  });
});

describe("pingDatabase: the key", () => {
  it.each([
    ["a secret key", "sb_secret_abcdefghijklmnop"],
    ["a legacy key, which is a JWT", "eyJhbGciOiJIUzI1NiJ9.e30.signature-value"],
    ["a personal access token", "sbp_abcdefghijklmnop"],
    ["the placeholder of the docs, with its ellipsis", "sb_publishable_…"],
    ["a key with a space inside", "sb_publishable_abc def"],
  ])("fails before any request on %s, printing no part of the value", async (_case, value) => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_PUBLISHABLE_KEY: value }, fetchApi });

    expect(result).toEqual({ ok: false, lines: [NOT_PUBLISHABLE_LINE] });
    expect(fetchApi).not.toHaveBeenCalled();
    expectNothingPrinted(result, value);
  });

  it("accepts the shortest publishable key, one character after the prefix", async () => {
    const fetchApi = answering(jsonAnswer());
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_PUBLISHABLE_KEY: "sb_publishable_a" }, fetchApi });

    expect(result.ok).toBe(true);
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });
});

describe("pingDatabase: the address", () => {
  it.each([
    ["a trailing slash", `${ADDRESS}/`],
    ["spaces and a newline around it", `  ${ADDRESS}\n`],
  ])("reads the same address with %s, without a doubled slash", async (_case, address) => {
    const fetchApi = answering(jsonAnswer());
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_URL: address }, fetchApi });

    expect(result.ok).toBe(true);
    expectOneRead(fetchApi);
  });

  it("sends the key without the spaces or newline a pasted value carries", async () => {
    const fetchApi = answering(jsonAnswer());
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_PUBLISHABLE_KEY: `${KEY}\n` }, fetchApi });

    expect(result.ok).toBe(true);
    expectOneRead(fetchApi);
  });

  it("reads a local stack over http", async () => {
    const fetchApi = answering(jsonAnswer());
    const env = { ...ENV, SUPABASE_URL: "http://127.0.0.1:54321" };
    const result = await pingDatabase({ env, fetchApi });

    expect(result.ok).toBe(true);
    expectOneRead(fetchApi, "http://127.0.0.1:54321/rest/v1/poems?select=id&limit=1");
  });

  it.each([
    ["no scheme", "xyz.supabase.co"],
    ["a host and port with no scheme", "localhost:54321"],
    ["a scheme that is neither http nor https", "ftp://xyz.supabase.co"],
  ])("fails before any request on an address with %s", async (_case, address) => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_URL: address }, fetchApi });

    expect(result).toEqual({ ok: false, lines: ["keep-alive: SUPABASE_URL is not a valid address"] });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});

const ENTRY_PATH = fileURLToPath(new URL("../keep-alive.mjs", import.meta.url));
const BARE_ENV = { PATH: process.env.PATH };
const LOCAL_HOST = "127.0.0.1";
// Port 0 asks the system for a free one, so parallel test files never collide on a port.
const ANY_FREE_PORT = 0;

// The entry runs as a child process, the way `npm run keep-alive` runs it. It is started asynchronously: a synchronous
// spawn would block this process's event loop, and the local servers below answer on it.
function runEntry(env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [ENTRY_PATH], { env });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

const startedServers = [];

async function startServer(handler) {
  const server = createServer(handler);
  startedServers.push(server);
  await new Promise((resolve) => server.listen(ANY_FREE_PORT, LOCAL_HOST, resolve));
  const { port } = server.address();
  return `http://${LOCAL_HOST}:${port}`;
}

async function stopStartedServers() {
  const servers = startedServers.splice(0);
  for (const server of servers) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

function entryEnvFor(address) {
  return { ...BARE_ENV, SUPABASE_URL: address, SUPABASE_PUBLISHABLE_KEY: KEY };
}

describe("scripts/keep-alive.mjs, run as a child process", () => {
  afterEach(stopStartedServers);

  it("exits 0 with the notice on stdout when neither variable is set", async () => {
    const result = await runEntry(BARE_ENV);

    expect(result).toEqual({ status: 0, stdout: `${NOT_CONFIGURED_LINE}\n`, stderr: "" });
  });

  it("exits 1 with the failure on stderr when only the key is set", async () => {
    const result = await runEntry({ ...BARE_ENV, SUPABASE_PUBLISHABLE_KEY: KEY });

    expect(result).toEqual({
      status: 1,
      stdout: "",
      stderr: "keep-alive: SUPABASE_URL is not set (set both variables or neither)\n",
    });
  });

  it("exits 0 on a 200, having sent the key in `apikey` and no `Authorization`", async () => {
    const requests = [];
    const address = await startServer((request, response) => {
      requests.push({
        url: request.url,
        apikey: request.headers.apikey,
        authorization: request.headers.authorization,
      });
      response.writeHead(200, { "content-type": "application/json" });
      response.end("[]");
    });
    const result = await runEntry(entryEnvFor(address));

    expect(result).toEqual({ status: 0, stdout: "keep-alive: status 200\n", stderr: "" });
    expect(requests).toEqual([{ url: "/rest/v1/poems?select=id&limit=1", apikey: KEY, authorization: undefined }]);
  });

  it("exits 1 on a 200 that is a web page, not the database's JSON", async () => {
    const address = await startServer((request, response) => {
      response.writeHead(200, { "content-type": "text/html" });
      response.end("<html>welcome</html>");
    });
    const result = await runEntry(entryEnvFor(address));

    expect(result).toEqual({ status: 1, stdout: "", stderr: "keep-alive: status 200 but the answer is not JSON\n" });
  });

  it("exits 1 on a 302 and never reaches the address it points to", async () => {
    let hitsOnTarget = 0;
    const target = await startServer((request, response) => {
      hitsOnTarget += 1;
      response.writeHead(200);
      response.end("[]");
    });
    const redirecting = await startServer((request, response) => {
      response.writeHead(302, { location: target });
      response.end("redirecting");
    });
    const result = await runEntry(entryEnvFor(redirecting));

    expect(result).toEqual({ status: 1, stdout: "", stderr: "keep-alive: status 302\n" });
    expect(hitsOnTarget).toBe(0);
  });

  it("exits 1 on a 401, printing neither the answer's body, which quotes the key, nor the key", async () => {
    const address = await startServer((request, response) => {
      response.writeHead(401, { "content-type": "application/json" });
      response.end(ANSWER_BODY);
    });
    const result = await runEntry(entryEnvFor(address));

    expect(result).toEqual({ status: 1, stdout: "", stderr: "keep-alive: status 401\n" });
  });
});
