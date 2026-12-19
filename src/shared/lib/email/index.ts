import "server-only";

export { sendEmail } from "./client";
export { isEmailDeliveryEnabled } from "./delivery";
export type { EmailFailureReason, EmailSendResult } from "./email.types";
