"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import type { CloseOnPathChangeProps } from "./CloseOnPathChange.types";

/** Renders nothing; reports every change of pathname. Apart from the menu, so only it needs a Suspense boundary. */
export function CloseOnPathChange({ onPathChange }: CloseOnPathChangeProps): null {
  const pathname = usePathname();
  // Compared by value, so a new callback identity alone reports nothing.
  const reportedRef = useRef(pathname);

  useEffect(() => {
    if (reportedRef.current === pathname) return;
    reportedRef.current = pathname;
    onPathChange();
  }, [pathname, onPathChange]);

  return null;
}
