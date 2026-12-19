// @vitest-environment node
// implements FR-14 of pre-deploy-security-hardening
// implements FR-8 of email-delivery-flag
import { describe, expect, it } from "vitest";

import {
  compareAuthConfig,
  compareMigrations,
  compareSeededAccounts,
  parseAppliedVersions,
} from "../hosted-config/compare.mjs";
import { CORRECT_CONFIG, SITE_ORIGIN } from "./hosted-config-fixtures.mjs";

const SIGN_IN_URL = `${SITE_ORIGIN}/auth/callback?from=sign-in`;
const SIGN_UP_URL = `${SITE_ORIGIN}/auth/callback?from=sign-up`;

describe("parseAppliedVersions", () => {
  it("returns the remote versions and skips a migration only the repository has", () => {
    const rows = [{ local: "1", remote: "1" }, { local: "2", remote: "" }, { local: "3" }, { local: "", remote: "4" }];
    const output = JSON.stringify({ migrations: rows });

    expect(parseAppliedVersions(output)).toEqual(["1", "4"]);
  });

  it.each([
    ["text that is not JSON", "Connecting to remote database..."],
    ["no migrations array", JSON.stringify({ message: "Migrations listed" })],
    ["an unknown version format", JSON.stringify({ migrations: [{ remote: "applied" }] })],
    ["a row that is not an object", JSON.stringify({ migrations: [null] })],
  ])("throws on %s", (_case, output) => {
    expect(() => parseAppliedVersions(output)).toThrow();
  });
});

describe("compareMigrations", () => {
  it("passes equal lists", () => {
    expect(compareMigrations(["1", "2"], ["2", "1"])).toEqual([]);
  });

  it("names a missing migration and an extra one", () => {
    expect(compareMigrations(["1", "2"], ["1", "3"])).toEqual([
      "migration 2: not applied to the hosted project",
      "migration 3: applied to the hosted project, not in the repository",
    ]);
  });

  it("fails when the repository list is empty", () => {
    expect(compareMigrations([], [])).toHaveLength(1);
  });
});

describe("compareAuthConfig", () => {
  it("passes the expected setup", () => {
    expect(compareAuthConfig(CORRECT_CONFIG, SITE_ORIGIN)).toEqual([]);
  });

  it("accepts a trailing slash on the Site URL and the redirect URLs in any order", () => {
    const config = { ...CORRECT_CONFIG, site_url: `${SITE_ORIGIN}/`, uri_allow_list: `${SIGN_UP_URL}, ${SIGN_IN_URL}` };

    expect(compareAuthConfig(config, SITE_ORIGIN)).toEqual([]);
  });

  it.each([
    ["hook_before_user_created_enabled", false],
    ["hook_before_user_created_uri", "pg-functions://postgres/public/another_hook"],
    ["security_captcha_enabled", false],
    ["security_captcha_provider", "hcaptcha"],
    ["mfa_totp_enroll_enabled", false],
    ["mfa_totp_verify_enabled", false],
    ["password_min_length", 8],
    ["password_required_characters", ""],
    ["security_update_password_require_reauthentication", false],
    ["site_url", "http://localhost:3000"],
    ["external_email_enabled", true],
    ["external_google_enabled", false],
    ["disable_signup", true],
  ])("names %s when it differs", (field, value) => {
    const config = { ...CORRECT_CONFIG, [field]: value };
    const problems = compareAuthConfig(config, SITE_ORIGIN);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(field);
  });

  const checkedFields = Object.keys(CORRECT_CONFIG).filter((field) => !field.endsWith("_secret"));

  it.each(checkedFields)("fails when %s is absent", (field) => {
    const config = { ...CORRECT_CONFIG };
    delete config[field];
    const problems = compareAuthConfig(config, SITE_ORIGIN);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(field);
  });

  it("counts an extra redirect URL without printing it", () => {
    const config = { ...CORRECT_CONFIG, uri_allow_list: `${SIGN_IN_URL},${SIGN_UP_URL},https://elsewhere.test/**` };
    const [problem] = compareAuthConfig(config, SITE_ORIGIN);

    expect(problem).toContain("0 missing, 1 extra");
    expect(problem).not.toContain("elsewhere.test");
  });

  it("counts a missing redirect URL", () => {
    const config = { ...CORRECT_CONFIG, uri_allow_list: SIGN_IN_URL };
    const [problem] = compareAuthConfig(config, SITE_ORIGIN);

    expect(problem).toContain("1 missing, 0 extra");
  });

  it("prints no value it found, secrets included", () => {
    const config = { ...CORRECT_CONFIG, security_captcha_provider: "found-value", site_url: "https://found.test" };
    const report = compareAuthConfig(config, SITE_ORIGIN).join("\n");

    expect(report).not.toContain("found");
    expect(report).not.toContain(CORRECT_CONFIG.security_captcha_secret);
  });
});

describe("compareSeededAccounts", () => {
  it("passes a readable count of zero", () => {
    expect(compareSeededAccounts([{ filtered: false, seeded: 0 }])).toEqual([]);
  });

  it("fails on an example.test account", () => {
    expect(compareSeededAccounts([{ filtered: false, seeded: 6 }])).toEqual([
      "example.test accounts: expected none, found 6",
    ]);
  });

  it.each([
    ["a count taken under row security", [{ filtered: true, seeded: 0 }]],
    ["no row", []],
    ["a count that is not a number", [{ filtered: false, seeded: "0" }]],
    ["an answer that is not a list", { message: "ok" }],
  ])("fails on %s", (_case, rows) => {
    expect(compareSeededAccounts(rows)).toEqual(["example.test accounts: the count could not be read"]);
  });
});
