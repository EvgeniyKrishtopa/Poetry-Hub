// @vitest-environment node
import { createServerClient } from "@supabase/ssr";
import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getSupabaseConfig } from "../config";
import { getSessionCookieOptions } from "../cookie-options";
import { refreshSession } from "../session";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(),
}));

// The real config by default; a single test swaps in an unexpected (non-config) failure.
vi.mock("../config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../config")>();
  return { getSupabaseConfig: vi.fn(actual.getSupabaseConfig) };
});

type CookieToSet = { name: string; value: string; options: Record<string, unknown> };
type CookieMethods = {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: CookieToSet[], headers: Record<string, string>) => void;
};

const URL_VAR = "NEXT_PUBLIC_SUPABASE_URL";
const KEY_VAR = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";
const COOKIE_NAME = "sb-abc-auth-token";
const LIBRARY_CACHE_HEADERS = {
  "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
  Expires: "0",
  Pragma: "no-cache",
};

const getClaims = vi.fn<() => Promise<unknown>>();

/** Makes the mocked client's `getClaims` run `onClaims` against the cookie methods it was given. */
function mockClient(onClaims: (cookies: CookieMethods) => Promise<unknown>): void {
  vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
    const cookies = options.cookies as unknown as CookieMethods;
    getClaims.mockImplementation(() => onClaims(cookies));
    return { auth: { getClaims } } as unknown as ReturnType<typeof createServerClient>;
  });
}

function makeRequest(cookie?: string): NextRequest {
  return new NextRequest("https://poetry.example/", {
    headers: cookie ? { cookie } : {},
  });
}

describe("refreshSession", () => {
  beforeEach(() => {
    vi.stubEnv(URL_VAR, "https://abc.supabase.co");
    vi.stubEnv(KEY_VAR, "sb_publishable_known-key");
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  // implements FR-6 of add-supabase-auth
  it("puts a refreshed cookie on the response with exactly private, no-store", async () => {
    mockClient(async (cookies) => {
      cookies.setAll(
        [{ name: COOKIE_NAME, value: "fresh", options: { path: "/" } }],
        LIBRARY_CACHE_HEADERS,
      );
      return { data: { claims: {} }, error: null };
    });

    const request = makeRequest(`${COOKIE_NAME}=stale`);
    const { response } = await refreshSession(request);

    expect(request.cookies.get(COOKIE_NAME)?.value).toBe("fresh");
    expect(response.cookies.get(COOKIE_NAME)?.value).toBe("fresh");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Pragma")).toBe("no-cache");
  });

  // implements FR-1 of pre-deploy-security-hardening
  it("refreshes with the shared cookie options", async () => {
    mockClient(async () => ({ data: null, error: null }));

    await refreshSession(makeRequest());

    const options = vi.mocked(createServerClient).mock.calls.at(-1)?.[2];
    expect(options?.cookieOptions).toEqual(getSessionCookieOptions());
    expect(options?.cookieOptions).toMatchObject({ httpOnly: true, sameSite: "lax" });
  });

  // implements FR-1 of pre-deploy-security-hardening
  it("keeps the attributes on the refreshed cookie it puts on the response", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const options = { ...getSessionCookieOptions(), path: "/" };
    mockClient(async (cookies) => {
      cookies.setAll([{ name: COOKIE_NAME, value: "fresh", options }], {});
      return { data: { claims: {} }, error: null };
    });

    const { response } = await refreshSession(makeRequest(`${COOKIE_NAME}=stale`));

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toMatch(/SameSite=lax/i);
  });

  it("keeps the library's cache headers across a second write", async () => {
    mockClient(async (cookies) => {
      cookies.setAll([{ name: COOKIE_NAME, value: "one", options: {} }], LIBRARY_CACHE_HEADERS);
      cookies.setAll([{ name: `${COOKIE_NAME}.1`, value: "two", options: {} }], {});
      return { data: null, error: null };
    });

    const { response } = await refreshSession(makeRequest());

    expect(response.cookies.get(`${COOKIE_NAME}.1`)?.value).toBe("two");
    expect(response.headers.get("Expires")).toBe("0");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("reads the request's cookies", async () => {
    let seen: { name: string; value: string }[] = [];
    mockClient(async (cookies) => {
      seen = cookies.getAll();
      return { data: null, error: null };
    });

    await refreshSession(makeRequest(`${COOKIE_NAME}=stale`));

    expect(seen).toEqual([{ name: COOKIE_NAME, value: "stale" }]);
  });

  it("sets no cookie and adds no Cache-Control when nothing was written", async () => {
    mockClient(async () => ({ data: null, error: null }));

    const { response } = await refreshSession(makeRequest());

    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBeNull();
  });

  it("adds no Cache-Control override when setAll writes no cookie", async () => {
    mockClient(async (cookies) => {
      cookies.setAll([], {});
      return { data: null, error: null };
    });

    const { response } = await refreshSession(makeRequest());

    expect(response.headers.get("Cache-Control")).toBeNull();
  });

  // implements FR-8 of add-supabase-auth
  it("logs the variable names and skips the refresh on a config error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv(URL_VAR, undefined);
    vi.stubEnv(KEY_VAR, " has space");

    const { response } = await refreshSession(makeRequest());

    expect(consoleError).toHaveBeenCalledWith(`[supabase] invalid configuration: ${URL_VAR}, ${KEY_VAR}`);
    expect(createServerClient).not.toHaveBeenCalled();
    expect(getClaims).not.toHaveBeenCalled();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rethrows a config failure that is not a SupabaseConfigError", async () => {
    const unexpected = new TypeError("unexpected");
    vi.mocked(getSupabaseConfig).mockImplementationOnce(() => {
      throw unexpected;
    });

    await expect(refreshSession(makeRequest())).rejects.toBe(unexpected);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("returns the un-refreshed response, without logging, when getClaims throws", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mockClient(async (cookies) => {
      cookies.setAll([{ name: COOKIE_NAME, value: "half-written", options: {} }], LIBRARY_CACHE_HEADERS);
      throw new TypeError("fetch failed");
    });

    const { response } = await refreshSession(makeRequest(`${COOKIE_NAME}=stale`));

    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  // implements FR-19 of add-author-profiles
  it.each([
    ["signed-in", { data: { claims: { sub: "user-1" } }, error: null }],
    ["signed-out", { data: null, error: new Error("Invalid Refresh Token") }],
    ["unknown", { data: null, error: new AuthRetryableFetchError("fetch failed", 0) }],
  ])("reports %s from its single getClaims call", async (expected, result) => {
    mockClient(async () => result);

    const { session } = await refreshSession(makeRequest());

    expect(session).toBe(expected);
    expect(getClaims).toHaveBeenCalledTimes(1);
  });

  it("logs a returned outage by error name and status only", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mockClient(async () => ({ data: null, error: new AuthRetryableFetchError("fetch failed: secret-token-value", 0) }));

    await refreshSession(makeRequest());

    expect(consoleError).toHaveBeenCalledExactlyOnceWith("[supabase] session refresh unavailable: AuthRetryableFetchError 0");
    // implements FR-19 of pre-deploy-security-hardening: the proxy sends nothing
    expect(reportServerFailure).not.toHaveBeenCalled();
  });

  // implements FR-19 of add-author-profiles
  it("reports unknown when getClaims throws or the config is missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockClient(async () => {
      throw new TypeError("fetch failed");
    });
    expect((await refreshSession(makeRequest())).session).toBe("unknown");

    vi.stubEnv(URL_VAR, undefined);
    expect((await refreshSession(makeRequest())).session).toBe("unknown");
  });

  it("keeps setAll's removals when getClaims resolves with an error", async () => {
    mockClient(async (cookies) => {
      cookies.setAll([{ name: COOKIE_NAME, value: "", options: { maxAge: 0 } }], LIBRARY_CACHE_HEADERS);
      return { data: null, error: new Error("Invalid Refresh Token") };
    });

    const { response } = await refreshSession(makeRequest(`${COOKIE_NAME}=revoked`));

    expect(response.headers.get("set-cookie")).toContain(`${COOKIE_NAME}=;`);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
