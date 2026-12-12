import { getSessionState } from "@/features/auth";
import { SESSION_STATE } from "@/shared/config/constants";

import { getOwnPublicAuthor } from "../../dal/own-public-author";
import { HeroAuthorActionView } from "../HeroAuthorActionView/HeroAuthorActionView";

/** Reads the session, then the own profile of a signed-in reader, outside any cache scope. */
export async function HeroAuthorActionContent() {
  const { state } = await getSessionState();
  if (state === SESSION_STATE.signedOut) return <HeroAuthorActionView action="join" />;
  if (state === SESSION_STATE.unknown) return <HeroAuthorActionView action={null} />;

  // A failed read is not an error here: the reader is offered the author profile, which the page can show.
  const own = await getOwnPublicAuthor();
  const isPublicAuthor = own.ok && own.status === "public";
  return <HeroAuthorActionView action={isPublicAuthor ? "addPoem" : "becomeAuthor"} />;
}
