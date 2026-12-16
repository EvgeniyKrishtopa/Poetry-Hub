// @vitest-environment node
// implements FR-8 of add-contentful-home-greeting
// The installed Next still exports the matcher helper under its pre-rename name;
// newer releases call it unstable_doesProxyMatch.
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest, NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupabaseConfig } from "@/shared/lib/supabase/config";
import { refreshSession } from "@/shared/lib/supabase/session";

import { applySecurityHeaders, config, proxy, SECURITY_HEADERS } from "../proxy";

// The real config by default; a single test swaps in an unexpected (non-config) failure.
vi.mock("@/shared/lib/supabase/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/lib/supabase/config")>();
  return { getSupabaseConfig: vi.fn(actual.getSupabaseConfig) };
});

vi.mock("@/shared/lib/supabase/session", () => ({ refreshSession: vi.fn(), SESSION_CACHE_CONTROL: "private, no-store" }));

const MATCHED_PATHS = ["/", "/poems/some-poem"];
const EXCLUDED_PATHS = [
  "/_next/static/x.js",
  "/_next/image",
  "/favicon.ico",
  "/robots.txt",
  "/poems/mr.smith",
];
const REQUEST_URL = "http://localhost:3000/";
const SESSION_COOKIE = "sb-test-auth-token";
const SESSION_CACHE_CONTROL = "private, no-store";

function expectSecurityHeaders(response: NextResponse): void {
  expect(Object.keys(SECURITY_HEADERS)).toHaveLength(4);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(response.headers.get(name)).toBe(value);
  }
}

afterEach(() => {
  vi.mocked(refreshSession).mockReset();
});

describe("applySecurityHeaders", () => {
  it("sets all four security headers with their exact values", () => {
    expectSecurityHeaders(applySecurityHeaders(NextResponse.next()));
  });
});

// implements FR-2 of pre-deploy-security-hardening
describe("content security policy", () => {
  const SUPABASE_URL = "https://abc.supabase.co/some/path";
  const BASE_DIRECTIVES = ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'"];

  function readDirectives(response: NextResponse): string[] {
    const policy = response.headers.get("Content-Security-Policy") ?? "";
    return policy.split("; ");
  }

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends exactly the four directives, with the configured Supabase origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_known-key");
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session: "signed-out" });

    const response = await proxy(new NextRequest(REQUEST_URL));

    const formAction = "form-action 'self' https://abc.supabase.co https://accounts.google.com";
    expect(readDirectives(response)).toEqual([...BASE_DIRECTIVES, formAction]);
  });

  it("omits only the Supabase origin on an invalid configuration, and still answers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session: "unknown" });

    const response = await proxy(new NextRequest(REQUEST_URL));

    const formAction = "form-action 'self' https://accounts.google.com";
    expect(readDirectives(response)).toEqual([...BASE_DIRECTIVES, formAction]);
  });

  it("lets a failure that is not a config error surface", () => {
    const failure = new TypeError("unexpected");
    vi.mocked(getSupabaseConfig).mockImplementationOnce(() => {
      throw failure;
    });

    expect(() => applySecurityHeaders(NextResponse.next())).toThrow(failure);
  });

  it("is on the sign-in redirect too", async () => {
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session: "signed-out" });
    const accountRequest = new NextRequest(`${REQUEST_URL}account`);

    const response = await proxy(accountRequest);

    expect(response.status).toBe(307);
    expect(readDirectives(response)).toEqual(expect.arrayContaining(BASE_DIRECTIVES));
  });
});

// implements FR-6 of add-supabase-auth
describe("proxy", () => {
  it("refreshes the session for the incoming request", async () => {
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session: "signed-out" });
    const request = new NextRequest(REQUEST_URL);

    await proxy(request);

    expect(refreshSession).toHaveBeenCalledWith(request);
  });

  it("keeps the refreshed cookie and no-store, and adds the security headers", async () => {
    const refreshed = NextResponse.next();
    refreshed.cookies.set(SESSION_COOKIE, "refreshed");
    refreshed.headers.set("Cache-Control", SESSION_CACHE_CONTROL);
    vi.mocked(refreshSession).mockResolvedValue({ response: refreshed, session: "signed-in" });

    const response = await proxy(new NextRequest(REQUEST_URL));

    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("refreshed");
    expect(response.headers.get("Cache-Control")).toBe(SESSION_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  it("adds the security headers to a plain response without setting a cookie", async () => {
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session: "signed-out" });

    const response = await proxy(new NextRequest(REQUEST_URL));

    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBeNull();
    expectSecurityHeaders(response);
  });
});

describe("proxy redirect for account routes", () => {
  const ORIGIN = "http://localhost:3000";

  function request(path: string, init?: { method?: string; headers?: Record<string, string> }): NextRequest {
    return new NextRequest(`${ORIGIN}${path}`, init);
  }

  function signedOut(response = NextResponse.next()) {
    vi.mocked(refreshSession).mockResolvedValue({ response, session: "signed-out" });
  }

  // implements FR-19 of add-author-profiles
  it("sends a signed-out GET for /account/author to /login with a 307, headers, and no-store", async () => {
    signedOut();

    const response = await proxy(request("/account/author"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.origin).toBe(ORIGIN);
    expect(location.pathname).toBe("/login");
    expect(location.search).toBe("");
    expect(response.headers.get("Cache-Control")).toBe(SESSION_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  // implements FR-19 of add-author-profiles
  it.each(["/account", "/account/", "/account/author/x"])("redirects a signed-out %s", async (path) => {
    signedOut();

    const response = await proxy(request(path));

    expect(response.status).toBe(307);
  });

  // implements FR-16 of add-poem-collections
  it.each([
    ["create page", "/account/poems/collections/new"],
    ["collection page", "/account/poems/collections/40000000-0000-4000-8000-000000000031"],
    ["edit page", "/account/poems/collections/40000000-0000-4000-8000-000000000031/edit"],
  ])("redirects a signed-out request for the collection %s to /login", async (_page, path) => {
    signedOut();

    const response = await proxy(request(path));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("Location") ?? "").pathname).toBe("/login");
  });

  // implements FR-13 of add-poems-to-collections
  it("redirects a signed-out request for the collection poems page to /login", async () => {
    signedOut();

    const response = await proxy(request("/account/poems/collections/40000000-0000-4000-8000-000000000031/poems"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("Location") ?? "").pathname).toBe("/login");
  });

  // implements FR-19 of add-author-profiles
  it.each(["/accounts", "/authors", "/"])("lets a signed-out %s through", async (path) => {
    signedOut();

    const response = await proxy(request(path));

    expect(response.headers.get("location")).toBeNull();
  });

  // implements FR-19 of add-author-profiles
  it("carries a revoked session's cleared cookies on the redirect", async () => {
    const refreshed = NextResponse.next();
    refreshed.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
    signedOut(refreshed);

    const response = await proxy(request("/account"));

    expect(response.status).toBe(307);
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    // Copied with its options, so the browser really deletes it.
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("Path=/");
  });

  // implements FR-19, FR-9 of add-author-profiles
  it("never redirects a Server Action call, so the action can report the expired session", async () => {
    signedOut();

    const response = await proxy(request("/account/author", { method: "POST", headers: { "Next-Action": "abc123" } }));

    expect(response.headers.get("location")).toBeNull();
    expectSecurityHeaders(response);
  });

  // implements FR-19 of add-author-profiles
  it("lets a POST without Next-Action through too (only GET and HEAD are page requests)", async () => {
    signedOut();

    const response = await proxy(request("/account", { method: "POST" }));

    expect(response.headers.get("location")).toBeNull();
  });

  // implements FR-19 of add-author-profiles
  it.each(["signed-in", "unknown"] as const)("lets a %s request for /account through", async (session) => {
    vi.mocked(refreshSession).mockResolvedValue({ response: NextResponse.next(), session });

    const response = await proxy(request("/account"));

    expect(response.headers.get("location")).toBeNull();
    expectSecurityHeaders(response);
  });
});

// implements FR-1 of guest-only-auth-pages
describe("proxy redirect for guest-only pages", () => {
  const ORIGIN = "http://localhost:3000";

  function request(path: string, init?: { method?: string; headers?: Record<string, string> }): NextRequest {
    return new NextRequest(`${ORIGIN}${path}`, init);
  }

  function withSession(session: "signed-in" | "signed-out" | "unknown", response = NextResponse.next()) {
    vi.mocked(refreshSession).mockResolvedValue({ response, session });
  }

  function expectHomeRedirect(response: NextResponse): void {
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "", REQUEST_URL);
    expect(location.origin).toBe(ORIGIN);
    expect(location.pathname).toBe("/");
    expect(location.search).toBe("");
  }

  it("sends a signed-in GET for /login home with a 307, headers, and no-store", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login"));

    expectHomeRedirect(response);
    expect(response.headers.get("Cache-Control")).toBe(SESSION_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  it.each(["/signup", "/signup/", "/login?error=confirm-failed", "/signup?error=recovery-failed"])(
    "sends a signed-in %s home without the query",
    async (path) => {
      withSession("signed-in");

      const response = await proxy(request(path));

      expectHomeRedirect(response);
    },
  );

  it("treats a HEAD like a GET", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login", { method: "HEAD" }));

    expectHomeRedirect(response);
  });

  it.each(["/login-help", "/signups"])("lets a signed-in %s through", async (path) => {
    withSession("signed-in");

    const response = await proxy(request(path));

    expect(response.headers.get("location")).toBeNull();
  });

  it.each([
    ["signed-out", "/login"],
    ["signed-out", "/signup"],
    ["unknown", "/login"],
  ] as const)("lets a %s request for %s through", async (session, path) => {
    withSession(session);

    const response = await proxy(request(path));

    expect(response.headers.get("location")).toBeNull();
  });

  it("never redirects the sign-in Server Action", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login", { method: "POST", headers: { "Next-Action": "abc123" } }));

    expect(response.headers.get("location")).toBeNull();
    expectSecurityHeaders(response);
  });

  it.each([
    "/login?error=recovery-failed",
    "/login/?error=recovery-failed",
    "/login?error=recovery-failed&x=1",
  ])("lets a signed-in %s through, so the new-letter offer stays reachable", async (path) => {
    withSession("signed-in");

    const response = await proxy(request(path));

    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects a signed-in error value that only starts like the exempt one", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login?error=recovery-failed-x"));

    expectHomeRedirect(response);
  });

  it("lets the first error value decide when the address carries two", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login?error=confirm-failed&error=recovery-failed"));

    expectHomeRedirect(response);
  });

  it("lets a signed-in POST without Next-Action through", async () => {
    withSession("signed-in");

    const response = await proxy(request("/login", { method: "POST" }));

    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/reset-password", "/auth/confirm", "/auth/callback"])("lets a signed-in %s through", async (path) => {
    withSession("signed-in");

    const response = await proxy(request(path));

    expect(response.headers.get("location")).toBeNull();
  });

  it("carries the refreshed session cookies on the redirect", async () => {
    const refreshed = NextResponse.next();
    refreshed.cookies.set(SESSION_COOKIE, "refreshed");
    withSession("signed-in", refreshed);

    const response = await proxy(request("/login"));

    expectHomeRedirect(response);
    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("refreshed");
  });

  // implements NFR-1 of guest-only-auth-pages
  it("reads the session once for a redirected request", async () => {
    withSession("signed-in");

    await proxy(request("/login"));

    expect(refreshSession).toHaveBeenCalledTimes(1);
  });
});

describe("proxy matcher", () => {
  it.each(MATCHED_PATHS)("runs for %s", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });

  it.each(EXCLUDED_PATHS)("does not run for %s", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });
});
