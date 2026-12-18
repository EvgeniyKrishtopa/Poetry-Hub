// @vitest-environment node
// implements FR-14, NFR-2 and NFR-3 of pre-deploy-security-hardening
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import { listMigrations } from "../hosted-config/list-migrations.mjs";
import { ReadError, runCheck } from "../hosted-config/run-check.mjs";
import { CORRECT_CONFIG, SITE_ORIGIN } from "./hosted-config-fixtures.mjs";

const REF = "abcdefghijklmnopqrst";
const OTHER_REF = "zyxwvutsrqponmlkjihg";
const TOKEN = "sbp_token-value";
const ENV = { SUPABASE_ACCESS_TOKEN: TOKEN, SUPABASE_PROJECT_REF: REF, EXPECTED_SITE_URL: SITE_ORIGIN };
const NO_SEEDED_ACCOUNTS = [{ filtered: false, seeded: 0 }];
const MIGRATION_LIST = JSON.stringify({ migrations: [{ local: "1", remote: "1" }] });

function answer(body, status = 200) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Response(text, { status });
}

function managementApi({ config = CORRECT_CONFIG, rows = NO_SEEDED_ACCOUNTS } = {}) {
  return vi.fn(async (url) => (url.endsWith("/config/auth") ? answer(config) : answer(rows, 201)));
}

function setUp(overrides = {}) {
  return {
    env: ENV,
    readLinkedRefFile: vi.fn(() => REF),
    readRepoVersions: vi.fn(() => ["1"]),
    listMigrations: vi.fn(() => MIGRATION_LIST),
    fetchApi: managementApi(),
    ...overrides,
  };
}

function expectNothingCompared(io) {
  expect(io.listMigrations).not.toHaveBeenCalled();
  expect(io.fetchApi).not.toHaveBeenCalled();
}

describe("runCheck", () => {
  it("passes a project that matches, asking the named project with the token", async () => {
    const io = setUp();
    const result = await runCheck(io);

    expect(result).toEqual({ ok: true, lines: ["the hosted project matches the expected setup"] });
    const urls = io.fetchApi.mock.calls.map(([url]) => url);
    expect(urls).toEqual([
      `https://api.supabase.com/v1/projects/${REF}/config/auth`,
      `https://api.supabase.com/v1/projects/${REF}/database/query/read-only`,
    ]);
    const [[, request]] = io.fetchApi.mock.calls;
    expect(request.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(io.listMigrations).toHaveBeenCalledWith(REF);
  });

  it("reports every problem of every part at once", async () => {
    const config = { ...CORRECT_CONFIG, security_captcha_enabled: false };
    const rows = [{ filtered: false, seeded: 1 }];
    const fetchApi = managementApi({ config, rows });
    const io = setUp({ readRepoVersions: () => ["1", "2"], fetchApi });
    const result = await runCheck(io);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      "migration 2: not applied to the hosted project",
      "security_captcha_enabled: expected true",
      "example.test accounts: expected none, found 1",
    ]);
  });

  it.each(Object.keys(ENV))("fails without %s, comparing nothing", async (name) => {
    const io = setUp({ env: { ...ENV, [name]: "" } });
    const result = await runCheck(io);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(name);
    expectNothingCompared(io);
  });

  it.each([
    ["a ref that would change the request address", { SUPABASE_PROJECT_REF: "../organizations" }],
    ["a site address that is not a URL", { EXPECTED_SITE_URL: "poetry-hub.test" }],
    ["a site address without https", { EXPECTED_SITE_URL: "http://localhost:3000" }],
  ])("fails on %s, comparing nothing", async (_case, env) => {
    const io = setUp({ env: { ...ENV, ...env } });
    const result = await runCheck(io);

    expect(result.ok).toBe(false);
    expectNothingCompared(io);
  });

  it.each([
    ["the link file names another project", { readLinkedRefFile: () => OTHER_REF }],
    ["there is no link", { readLinkedRefFile: () => undefined }],
    ["SUPABASE_PROJECT_ID names another project", { env: { ...ENV, SUPABASE_PROJECT_ID: OTHER_REF } }],
  ])("refuses when %s", async (_case, overrides) => {
    const io = setUp(overrides);
    const result = await runCheck(io);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("not linked");
    expectNothingCompared(io);
  });

  it("fails on an API error with its status and no body", async () => {
    const fetchApi = vi.fn(async () => answer({ message: "body-secret" }, 401));
    const io = setUp({ fetchApi });
    const result = await runCheck(io);

    expect(result.lines).toEqual([
      "auth config: could not be read (HTTP 401)",
      "example.test accounts: could not be read (HTTP 401)",
    ]);
  });

  it.each([
    ["an answer that is not JSON", async () => answer("body-secret"), "SyntaxError"],
    ["a request error quoting the token", async () => Promise.reject(new TypeError(`bad "Bearer ${TOKEN}"`)), "TypeError"],
  ])("fails on %s with its type and without its text", async (_case, fetchApi, type) => {
    const io = setUp({ fetchApi });
    const result = await runCheck(io);

    expect(result.lines).toEqual([
      `auth config: could not be read (${type})`,
      `example.test accounts: could not be read (${type})`,
    ]);
  });

  it("fails on an unparseable migration list", async () => {
    const io = setUp({ listMigrations: () => "password=body-secret" });
    const result = await runCheck(io);

    expect(result.lines).toEqual(["migration list: could not be read (SyntaxError)"]);
  });

  it("passes on the reason the migration list gives itself", async () => {
    const listMigrations = () => {
      throw new ReadError("the CLI failed");
    };
    const io = setUp({ listMigrations });
    const result = await runCheck(io);

    expect(result.lines).toEqual(["migration list: could not be read (the CLI failed)"]);
  });
});

describe("listMigrations", () => {
  const run = (spawn) => listMigrations({ ref: REF, cwd: "/repository", env: { SUPABASE_PROJECT_ID: OTHER_REF }, spawn });

  it("starts the CLI with the checked ref in its environment, where an env file cannot replace it", () => {
    const spawn = vi.fn(() => ({ status: 0, stdout: MIGRATION_LIST }));
    const output = run(spawn);

    expect(output).toBe(MIGRATION_LIST);
    const [[command, cliArguments, options]] = spawn.mock.calls;
    expect(command).toBe("npx");
    // Never a CLI downloaded on the spot: it would receive the access token.
    expect(cliArguments.slice(0, 2)).toEqual(["--no", "supabase"]);
    expect(options.env.SUPABASE_PROJECT_ID).toBe(REF);
    expect(options.cwd).toBe("/repository");
  });

  // implements FR-1 of upgrade-cli-majors
  it("names the checked ref as an explicit remote target and uses no deprecated flag", () => {
    const spawn = vi.fn(() => ({ status: 0, stdout: MIGRATION_LIST }));
    run(spawn);

    const [[, cliArguments]] = spawn.mock.calls;
    expect(cliArguments).toContain(`--remote=${REF}`);
    expect(cliArguments).not.toContain("--linked");
  });

  it("names the ref, and no deprecated flag, in the hint it gives when the CLI fails", () => {
    const spawn = vi.fn(() => ({ status: 1, stdout: "" }));

    expect(() => run(spawn)).toThrow(`--remote=${REF}`);
    expect(() => run(spawn)).not.toThrow("--linked");
  });

  it("fails without the CLI's own error text, which is not even collected", () => {
    const spawn = vi.fn(() => ({ status: 1, stdout: "", stderr: "password=body-secret" }));

    expect(() => run(spawn)).toThrow(ReadError);
    expect(() => run(spawn)).not.toThrow("body-secret");
    const [[, , options]] = spawn.mock.calls;
    expect(options.stdio).toEqual(["ignore", "pipe", "ignore"]);
  });
});

describe("check-hosted-config", () => {
  it("exits non-zero without a token, naming the variable and nothing else", () => {
    const script = fileURLToPath(new URL("../check-hosted-config.mjs", import.meta.url));
    const env = { PATH: process.env.PATH };
    const result = spawnSync(process.execPath, [script], { env, encoding: "utf8" });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SUPABASE_ACCESS_TOKEN");
    expect(result.stdout).toBe("");
  });
});
