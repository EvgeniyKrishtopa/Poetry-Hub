// The comparison of the hosted Supabase project with the expected setup. Pure: it reads nothing and prints nothing.
// A problem line names a field and the expected value, never the value found: the auth config holds secrets.

const CAPTCHA_PROVIDER = "turnstile";
// The exported values copy the app and `supabase/config.toml`, which plain Node cannot import.
// `hosted-check-parity.test.ts` in the auth feature fails when a copy drifts.
export const HOOK_URI = "pg-functions://postgres/public/reject_banned_signup";
export const MIN_PASSWORD_LENGTH = 12;
// The Management API's value for "lowercase, uppercase letters, digits and symbols" (ADR 0028).
export const PASSWORD_CHARACTER_SETS =
  "abcdefghijklmnopqrstuvwxyz:ABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789:!@#$%^&*()_+-=[]{};'\\\\:\"|<>?,./`~";
// The two addresses a Google sign-in returns to.
export const REDIRECT_PATHS = ["/auth/callback?from=sign-in", "/auth/callback?from=sign-up"];
const MIGRATION_VERSION_PATTERN = /^\d+$/;

/**
 * The versions applied to the hosted database, from `supabase migration list --output-format json`.
 * Throws on any shape it does not know, so an unreadable list never passes.
 */
export function parseAppliedVersions(output) {
  const { migrations } = JSON.parse(output);
  if (!Array.isArray(migrations)) throw new Error("no migrations array");
  const versions = [];
  for (const row of migrations) {
    // A migration that is only in the repository has no remote version.
    const version = row.remote ?? "";
    if (version === "") continue;
    if (!MIGRATION_VERSION_PATTERN.test(version)) throw new Error("unknown version format");
    versions.push(version);
  }
  return versions;
}

export function compareMigrations(repoVersions, appliedVersions) {
  if (repoVersions.length === 0) return ["migrations: the repository has none to compare"];
  const missing = repoVersions.filter((version) => !appliedVersions.includes(version));
  const extra = appliedVersions.filter((version) => !repoVersions.includes(version));
  const missingLines = missing.map((version) => `migration ${version}: not applied to the hosted project`);
  const extraLines = extra.map((version) => `migration ${version}: applied to the hosted project, not in the repository`);
  return [...missingLines, ...extraLines];
}

function compareRedirectUrls(allowList, siteOrigin) {
  const expected = REDIRECT_PATHS.map((path) => `${siteOrigin}${path}`);
  const expectedText = `uri_allow_list (Redirect URLs): expected exactly ${expected.join(" and ")}`;
  if (typeof allowList !== "string") return [expectedText];
  const entries = allowList.split(",");
  const trimmed = entries.map((entry) => entry.trim());
  const found = trimmed.filter((entry) => entry !== "");
  const missing = expected.filter((url) => !found.includes(url));
  const extra = found.filter((url) => !expected.includes(url));
  if (missing.length === 0 && extra.length === 0) return [];
  return [`${expectedText}; ${missing.length} missing, ${extra.length} extra`];
}

/** `config` is the answer of `GET /v1/projects/{ref}/config/auth`. A missing field is a mismatch. */
export function compareAuthConfig(config, siteOrigin) {
  const expectedValues = [
    ["hook_before_user_created_enabled", true],
    ["hook_before_user_created_uri", HOOK_URI],
    ["security_captcha_enabled", true],
    ["security_captcha_provider", CAPTCHA_PROVIDER],
    ["mfa_totp_enroll_enabled", true],
    ["mfa_totp_verify_enabled", true],
    ["password_min_length", MIN_PASSWORD_LENGTH],
    ["password_required_characters", PASSWORD_CHARACTER_SETS],
    ["security_update_password_require_reauthentication", true],
    // A launch with Google sign-in only. `disable_signup` closes sign-up for Google too, so it stays off.
    ["external_email_enabled", false],
    ["external_google_enabled", true],
    ["disable_signup", false],
  ];
  const mismatches = expectedValues.filter(([field, expected]) => config?.[field] !== expected);
  const problems = mismatches.map(([field, expected]) => `${field}: expected ${expected}`);
  const siteUrl = config?.site_url;
  const withoutSlash = typeof siteUrl === "string" ? siteUrl.replace(/\/$/, "") : siteUrl;
  if (withoutSlash !== siteOrigin) problems.push(`site_url (Site URL): expected ${siteOrigin}`);
  const redirectProblems = compareRedirectUrls(config?.uri_allow_list, siteOrigin);
  return [...problems, ...redirectProblems];
}

/** `rows` is the answer of the seeded-account query. Anything but one readable, unfiltered row is a failure. */
export function compareSeededAccounts(rows) {
  const row = Array.isArray(rows) && rows.length === 1 ? rows[0] : undefined;
  // Under row security the count would be zero whatever the table holds.
  if (row?.filtered !== false || !Number.isInteger(row.seeded)) {
    return ["example.test accounts: the count could not be read"];
  }
  if (row.seeded === 0) return [];
  return [`example.test accounts: expected none, found ${row.seeded}`];
}
