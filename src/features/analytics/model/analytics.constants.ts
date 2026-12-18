/** The path the proxy skips. */
const ANALYTICS_BASE_PATH = "/_vercel/insights";

/**
 * Where the reports go. Named here because the platform otherwise passes a random path per build, which the proxy does
 * not skip. The script address is left to the package: it has a dot, and setting it would replace the debug script
 * that logs in development.
 */
export const ANALYTICS_ENDPOINTS = {
  viewEndpoint: `${ANALYTICS_BASE_PATH}/view`,
  eventEndpoint: `${ANALYTICS_BASE_PATH}/event`,
} as const;
