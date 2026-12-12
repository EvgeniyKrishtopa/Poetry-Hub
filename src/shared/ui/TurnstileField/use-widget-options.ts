import type { TurnstileProps } from "@marsidev/react-turnstile";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { readDocumentTheme } from "@/shared/config/theme";

import { NORMAL_WIDGET_WIDTH_PX, WIDGET_LANGUAGE } from "./turnstile-field.constants";

type WidgetOptions = NonNullable<TurnstileProps["options"]>;

/** A width of 0 means the block is not laid out yet; the normal size stays. */
function readWidgetOptions(container: HTMLElement): WidgetOptions {
  const room = container.clientWidth;
  const notLaidOut = room === 0;
  const size = notLaidOut || room >= NORMAL_WIDGET_WIDTH_PX ? "normal" : "compact";
  const chosenTheme = readDocumentTheme();
  return { size, theme: chosenTheme ?? "auto", language: WIDGET_LANGUAGE, responseField: false };
}

/**
 * The size and theme come from the page, so they are read once the block is in it: `options` is `null` until then,
 * and again after a page kept by Activity is hidden. A widget already on screen keeps both.
 */
export function useWidgetOptions(onRemove: () => void) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [options, setOptions] = useState<WidgetOptions | null>(null);
  const reportRemoval = useEffectEvent(onRemove);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    setOptions(readWidgetOptions(container));

    return () => {
      setOptions(null);
      reportRemoval();
    };
  }, []);

  return { containerRef, options };
}
