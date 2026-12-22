// @vitest-environment node
// implements FR-4 and NFR-2 of deploy-preparation
import { describe, expect, it, vi } from "vitest";

import { pingDatabase } from "../keep-alive/ping.mjs";

const ADDRESS = "https://abcdefghijklmnopqrst.supabase.co";
const KEY = "sb_publishable_test-key-value";
const READ_URL = `${ADDRESS}/rest/v1/poems?select=id&limit=1`;
const ENV = { SUPABASE_URL: ADDRESS, SUPABASE_PUBLISHABLE_KEY: KEY };
const ANSWER_BODY = `{"message":"Invalid API key ${KEY}","hint":"body-marker"}`;
const NOT_CONFIGURED_LINE =
  "::notice::keep-alive: not configured, nothing was read " +
  "(set the repository variables SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY)";

function answering(response) {
  return vi.fn(async () => response);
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
    const response = new Response("[]", { status: 200 });
    const fetchApi = answering(response);
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: true, lines: ["keep-alive: status 200"] });
    expectOneRead(fetchApi);
    expect(response.bodyUsed).toBe(false);
  });

  it("succeeds on a 2xx answer that is not 200", async () => {
    const fetchApi = answering(new Response("[]", { status: 206 }));
    const result = await pingDatabase({ env: ENV, fetchApi });

    expect(result).toEqual({ ok: true, lines: ["keep-alive: status 206"] });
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

describe("pingDatabase: the address", () => {
  it.each([
    ["a trailing slash", `${ADDRESS}/`],
    ["spaces and a newline around it", `  ${ADDRESS}\n`],
  ])("reads the same address with %s, without a doubled slash", async (_case, address) => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_URL: address }, fetchApi });

    expect(result.ok).toBe(true);
    expectOneRead(fetchApi);
  });

  it("sends the key without the spaces or newline a pasted value carries", async () => {
    const fetchApi = answering(new Response("[]"));
    const result = await pingDatabase({ env: { ...ENV, SUPABASE_PUBLISHABLE_KEY: `${KEY}\n` }, fetchApi });

    expect(result.ok).toBe(true);
    expectOneRead(fetchApi);
  });

  it("reads a local stack over http", async () => {
    const fetchApi = answering(new Response("[]"));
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
