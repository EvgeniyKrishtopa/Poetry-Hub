/** The signed-in reader's account area; every page under it needs a session (FR-19). */
export const ACCOUNT_PATH = "/account";

export const SIGN_IN_PATH = "/login";

export const SIGN_UP_PATH = "/signup";

/**
 * The new-password page a recovery link opens (password-recovery design D4). It lives here, not in `features/auth`,
 * because `breadcrumbs` needs it for the page's trail without importing `auth`.
 */
export const RESET_PASSWORD_PATH = "/reset-password";

/** The pages with nothing to offer a signed-in reader, so the proxy sends that reader home. */
const GUEST_ONLY_PATHS: readonly string[] = [SIGN_IN_PATH, SIGN_UP_PATH];

/** The search parameter on `/login` and `/signup` that names which failure notice to show. */
export const AUTH_ERROR_PARAM = "error";

/**
 * The `error` value on `/login` that offers a new recovery letter (password-recovery design D1). Here, not in
 * `features/auth`, because the proxy lets a signed-in reader through to it and `shared/` cannot import a feature.
 */
export const RECOVERY_FAILED_ERROR = "recovery-failed";

/** The exact path, with or without a trailing slash; never a longer path that starts the same way. */
function isSamePage(pathname: string, path: string): boolean {
  return pathname === path || pathname === `${path}/`;
}

export function isSignInPath(pathname: string): boolean {
  return isSamePage(pathname, SIGN_IN_PATH);
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some((path) => isSamePage(pathname, path));
}

/** Whether the proxy gates this path: the account page and anything under it, never `/accounts`. */
export function isAccountPath(pathname: string): boolean {
  return pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`);
}

/** The author's poem management area (add-poem-creation design D9); `isAccountPath` already gates it. */
export const POEM_MANAGEMENT_PATH = "/account/poems";

/** The add form; here because `authors` links to it from the home hero and never imports `poem-management`. */
export const NEW_POEM_PATH = `${POEM_MANAGEMENT_PATH}/new`;

/**
 * The admin page (admin-moderation design D9, D14). It lives here, not in `features/admin`, because
 * `breadcrumbs` needs it for the page's trail and only `src/app/` may import `admin`.
 */
export const ADMIN_PATH = "/admin";

/** Where an admin enters or sets up the second factor; here for the same reason as `ADMIN_PATH`. */
export const ADMIN_VERIFY_PATH = `${ADMIN_PATH}/verify`;

/** The review list under the admin page (admin-violations-feedback design D7); here for the same reason as `ADMIN_PATH`. */
export const ADMIN_VIOLATIONS_PATH = `${ADMIN_PATH}/violations`;

/** The home-page choice under the admin page (home-page-sections FR-9); here for the same reason as `ADMIN_PATH`. */
export const ADMIN_HOME_PATH = `${ADMIN_PATH}/home`;
