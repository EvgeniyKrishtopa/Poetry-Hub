import { Button } from "../Button/Button";

import type { ErrorScreenProps } from "./ErrorScreen.types";

// implements NFR-1, NFR-3 of add-route-states: design-token utilities only.
// Fixed copy only: an error's message can carry internal detail.
export function ErrorScreen({ digest, isPending, onRetry }: ErrorScreenProps) {
  return (
    <main aria-busy={isPending} className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Что-то пошло не так</h1>
      <p className="text-muted">При загрузке страницы произошла непредвиденная ошибка. Попробуйте ещё раз.</p>
      {digest && <p className="font-mono text-sm text-muted">Код ошибки: {digest}</p>}
      <Button className="self-start" disabled={isPending} onClick={onRetry}>
        Повторить
      </Button>
    </main>
  );
}
