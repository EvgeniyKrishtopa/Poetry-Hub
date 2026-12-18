import { getSessionState } from "@/features/auth";
import { SESSION_STATE } from "@/shared/config/constants";

import { readAdminAccess } from "../../dal/admin-access";

import type { NotAdminOnlyProps } from "./NotAdminOnly.types";

/**
 * Not the negation of the admin gate: an unreadable session or admin check renders nothing here too. The session is
 * read first, so a guest costs no RPC.
 */
export async function NotAdminOnlyContent({ children }: NotAdminOnlyProps) {
  const session = await getSessionState();
  if (session.state === SESSION_STATE.signedOut) return children;
  const access = await readAdminAccess(session);
  if (access === "not-admin") return children;

  return null;
}
