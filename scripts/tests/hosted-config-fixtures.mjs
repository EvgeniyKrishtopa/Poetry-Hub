export const SITE_ORIGIN = "https://poetry-hub.test";

/** The auth config of a project set up as expected, with one of the secrets the real answer carries. */
export const CORRECT_CONFIG = {
  hook_before_user_created_enabled: true,
  hook_before_user_created_uri: "pg-functions://postgres/public/reject_banned_signup",
  security_captcha_enabled: true,
  security_captcha_provider: "turnstile",
  security_captcha_secret: "captcha-secret-value",
  mfa_totp_enroll_enabled: true,
  mfa_totp_verify_enabled: true,
  password_min_length: 12,
  password_required_characters:
    "abcdefghijklmnopqrstuvwxyz:ABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789:!@#$%^&*()_+-=[]{};'\\\\:\"|<>?,./`~",
  security_update_password_require_reauthentication: true,
  external_email_enabled: false,
  external_google_enabled: true,
  disable_signup: false,
  site_url: SITE_ORIGIN,
  uri_allow_list: `${SITE_ORIGIN}/auth/callback?from=sign-in,${SITE_ORIGIN}/auth/callback?from=sign-up`,
};
