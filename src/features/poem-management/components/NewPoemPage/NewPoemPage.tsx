import { Suspense } from "react";

import { CONTENT_LANG } from "@/shared/config/constants";

import { POEM_MANAGEMENT_COPY } from "../../model/poem-management-messages";
import { NewPoemContent } from "../NewPoemContent/NewPoemContent";
import { PoemFormSkeleton } from "../PoemFormSkeleton/PoemFormSkeleton";

/** `/account/poems/new`: heading in the static shell, the form in a Suspense boundary (FR-3, design D11). */
export function NewPoemPage() {
  return (
    <div lang={CONTENT_LANG} className="flex flex-col gap-block">
      <h1 className="text-page-title font-bold tracking-tight">{POEM_MANAGEMENT_COPY.addHeading}</h1>
      <Suspense fallback={<PoemFormSkeleton />}>
        <NewPoemContent />
      </Suspense>
    </div>
  );
}
