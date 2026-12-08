import { TriangleAlert } from "lucide-react";

import { Button } from "../Button/Button";
import { ERROR_SCREEN_MESSAGES, RETRY_LABEL } from "../ui-messages";

import type { ErrorScreenProps } from "./ErrorScreen.types";

const ERROR_ICON_SIZE = 48;

// implements NFR-1, NFR-3 of add-route-states: design-token utilities only.
// Fixed copy only: an error's message and digest are internal detail.
export function ErrorScreen({ isPending, onRetry }: ErrorScreenProps) {
  return (
    <main aria-busy={isPending} className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-4 px-page-x py-page-y">
      <TriangleAlert aria-hidden="true" className="text-muted" size={ERROR_ICON_SIZE} strokeWidth={1.5} />
      <h1 className="text-page-title font-bold tracking-tight">{ERROR_SCREEN_MESSAGES.title}</h1>
      <p className="text-muted">{ERROR_SCREEN_MESSAGES.description}</p>
      <Button className="self-start" disabled={isPending} onClick={onRetry}>
        {RETRY_LABEL}
      </Button>
    </main>
  );
}
