import { getSessionState } from "@/features/auth";
import { SESSION_STATE } from "@/shared/config/constants";

import { readAdminAccess } from "../../dal/admin-access";
import { listHomeEntries } from "../../dal/home-rpc";
import { AddToHomeButton } from "../AddToHomeButton/AddToHomeButton";

import type { AddToHomeControlProps } from "./AddToHomeControl.types";

/**
 * The session is read first and the database is asked only of a signed-in reader, so a guest costs no RPC. The check is
 * `readAdminAccess`, the per-request answer the page gate shares, and never `may_moderate_author`: that one hides an
 * admin's own content, and this control must show there too (FR-8). An unreadable session or answer shows nothing.
 *
 * Only an admin pays for the read of the home list. A list that can't be read counts as "not chosen": the button shows,
 * and the database still refuses a second entry. The button component is rendered for a chosen entry too, because it
 * holds the message of the press that chose it.
 */
export async function AddToHomeControlContent({ id, kind }: AddToHomeControlProps) {
  const session = await getSessionState();
  if (session.state === SESSION_STATE.signedOut) return null;

  const access = await readAdminAccess(session);
  if (access !== "admin") return null;

  const homeList = await listHomeEntries();
  if (!homeList.ok) return <AddToHomeButton id={id} kind={kind} isChosen={false} />;

  const entries = kind === "poem" ? homeList.poems : homeList.authors;
  const isChosen = entries.some((entry) => entry.id === id);
  return <AddToHomeButton id={id} kind={kind} isChosen={isChosen} />;
}
