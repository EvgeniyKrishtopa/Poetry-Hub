import { Suspense } from "react";

import { HeroAuthorActionView } from "../HeroAuthorActionView/HeroAuthorActionView";

import { HeroAuthorActionContent } from "./HeroAuthorActionContent";

/** The home hero's session-dependent button, in its own Suspense boundary. */
export function HeroAuthorAction() {
  return (
    <Suspense fallback={<HeroAuthorActionView action={null} />}>
      <HeroAuthorActionContent />
    </Suspense>
  );
}
