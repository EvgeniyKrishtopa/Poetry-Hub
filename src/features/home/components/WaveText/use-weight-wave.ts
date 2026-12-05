import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { WAVE_VISIBLE_SHARE } from "../../model/home.constants";
import { splitHeadingText } from "../../model/split-heading-text";
import { advanceWeightWave, readLetterWeights, startWeightWave } from "../../model/weight-wave";

import { measureHeadingParts } from "./measure-heading-parts";
import type { HeldPart } from "./WaveText.types";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MS_PER_SECOND = 1000;

/**
 * Runs a heading's one weight wave. `held` is `null` while the heading is at rest, and the measured letters
 * while the wave runs; the caller renders them with `data-letter` on each.
 */
export function useWeightWave(text: string) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A ref, so it survives Next hiding the page and showing it again on Back or Forward.
  const hasWaved = useRef(false);
  const [held, setHeld] = useState<readonly HeldPart[] | null>(null);

  useEffect(() => {
    const heading = headingRef.current;
    if (heading === null || hasWaved.current) return;
    if (typeof IntersectionObserver === "undefined") return;
    let isCancelled = false;

    async function startWave(target: HTMLHeadingElement) {
      const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
      if (reducedMotion.matches) return;
      // Widths measured in the fallback face would not fit the letters once the heading's own face arrives.
      await document.fonts.ready;
      const textNode = target.firstChild;
      if (isCancelled || !(textNode instanceof Text)) return;

      const parts = splitHeadingText(textNode.data);
      const measured = measureHeadingParts(textNode, parts);
      hasWaved.current = true;
      setHeld(measured);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isInView = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= WAVE_VISIBLE_SHARE,
        );
        if (!isInView) return;
        observer.disconnect();
        void startWave(heading);
      },
      { threshold: WAVE_VISIBLE_SHARE },
    );
    observer.observe(heading);

    return () => {
      isCancelled = true;
      observer.disconnect();
    };
  }, [text]);

  // A layout effect: its cleanup puts the heading at rest before Next hides the page, so no half-drawn wave shows.
  useLayoutEffect(() => {
    const heading = headingRef.current;
    if (heading === null || held === null) return;
    const letters = heading.querySelectorAll<HTMLElement>("[data-letter]");
    const widths = held.flatMap((part) => (part.kind === "word" ? part.letters.map(({ width }) => width) : []));
    const viewportWidth = window.innerWidth;
    let wave = startWeightWave(widths);
    let previousTime: number | undefined;
    let frame = requestAnimationFrame(drawFrame);

    function drawFrame(time: number) {
      const elapsed = previousTime === undefined ? 0 : (time - previousTime) / MS_PER_SECOND;
      previousTime = time;
      wave = advanceWeightWave(wave, elapsed);
      if (wave.isOver) {
        setHeld(null);
        return;
      }
      const weights = readLetterWeights(wave);
      letters.forEach((letter, index) => {
        letter.style.fontWeight = String(weights[index]);
      });
      frame = requestAnimationFrame(drawFrame);
    }

    // The held widths belong to one viewport width. Only the width counts: a phone's toolbar changes the height.
    function stopOnNewWidth() {
      if (window.innerWidth !== viewportWidth) setHeld(null);
    }
    window.addEventListener("resize", stopOnNewWidth);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", stopOnNewWidth);
      setHeld(null);
    };
  }, [held]);

  return { headingRef, held };
}
