import "server-only";

import { EMAIL_DELIVERY_ON_VALUE, EMAIL_ENV } from "./email.constants";

/**
 * Whether the site can send email: password sign-in, its letters and the moderation letters all depend on it. Off unless
 * the variable is exactly `true`, so an environment that does not set it stays off.
 */
export function isEmailDeliveryEnabled(): boolean {
  return process.env[EMAIL_ENV.deliveryEnabled] === EMAIL_DELIVERY_ON_VALUE;
}
