"use client"; // Error boundaries must be Client Components.

import { captureException } from "@sentry/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

import { ErrorScreen } from "@/shared/ui";

import type { RootErrorProps } from "./error.types";

// The only Client Components among the route-state screens are this one and `global-error.tsx`.
export default function RootError({ error, reset }: RootErrorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Full detail goes to the console, never to the screen. The tracker does nothing while it is not started.
  useEffect(() => {
    console.error(error);
    // A digest marks an error thrown on the server, which `onRequestError` has already reported.
    if (!error.digest) captureException(error);
  }, [error]);

  // Not retry(): it re-fetches only the boundary's children, so the @breadcrumbs slot (a sibling)
  // could keep the failed request's trail. refresh() re-requests page and trail in one payload, and
  // the transition keeps the button disabled until that payload has rendered (design D11).
  function retryRoute() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return <ErrorScreen digest={error.digest} isPending={isPending} onRetry={retryRoute} />;
}
