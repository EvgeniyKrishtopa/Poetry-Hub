import { TriangleAlert } from "lucide-react";

import { Button } from "../Button/Button";

import type { ErrorScreenProps } from "./ErrorScreen.types";

const ERROR_ICON_SIZE = 48;

// implements NFR-1, NFR-3 of add-route-states: design-token utilities only.
// Fixed copy only: an error's message and digest are internal detail.
export function ErrorScreen({ isPending, onRetry }: ErrorScreenProps) {
  return (
    <main aria-busy={isPending} className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-6 py-16">
      <TriangleAlert aria-hidden="true" className="text-muted" size={ERROR_ICON_SIZE} strokeWidth={1.5} />
      <h1 className="text-4xl font-bold tracking-tight">Что-то пошло не так</h1>
      <p className="text-muted">При загрузке страницы произошла непредвиденная ошибка. Попробуйте ещё раз.</p>
      <Button className="self-start" disabled={isPending} onClick={onRetry}>
        Повторить
      </Button>
    </main>
  );
}
