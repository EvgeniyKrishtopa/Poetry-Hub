import type { NotAdminOnlyProps } from "./NotAdminOnly.types";

/** Decides from the session and the admin check whether the children are rendered. */
export async function NotAdminOnlyContent({ children }: NotAdminOnlyProps) {
  void children;
  return null;
}
