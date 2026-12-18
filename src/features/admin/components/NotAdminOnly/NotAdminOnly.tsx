import { Suspense } from "react";

import { NotAdminOnlyContent } from "./NotAdminOnlyContent";
import type { NotAdminOnlyProps } from "./NotAdminOnly.types";

/**
 * Renders its children to a guest and to a signed-in non-admin, and to no one else, in its own boundary with an empty
 * fallback, so the prerendered shell stays the same for everyone.
 */
export function NotAdminOnly(props: NotAdminOnlyProps) {
  return (
    <Suspense fallback={null}>
      <NotAdminOnlyContent {...props} />
    </Suspense>
  );
}
