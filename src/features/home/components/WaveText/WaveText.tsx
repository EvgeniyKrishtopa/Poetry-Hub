"use client";

import { Fragment } from "react";

import { useWeightWave } from "./use-weight-wave";
import styles from "./WaveText.module.css";
import type { WaveTextProps } from "./WaveText.types";

/**
 * A section's `h2` that runs one weight wave when it comes into view. At rest, on the server and without
 * JavaScript it is the plain text. While the wave runs the letters are separate boxes, hidden from assistive
 * technology, and the heading is named by its text.
 */
export function WaveText({ className, text }: WaveTextProps) {
  const { headingRef, held } = useWeightWave(text);
  const isWaving = held !== null;

  return (
    <h2 ref={headingRef} className={className} aria-label={isWaving ? text : undefined}>
      {isWaving ? (
        <span aria-hidden="true">
          {held.map((part, partIndex) =>
            part.kind === "space" ? (
              <Fragment key={partIndex}>{part.text}</Fragment>
            ) : (
              <span key={partIndex} className={styles.word}>
                {part.letters.map((letter, letterIndex) => (
                  <span key={letterIndex} data-letter className={styles.letter} style={{ width: letter.width }}>
                    {letter.glyph}
                  </span>
                ))}
              </span>
            ),
          )}
        </span>
      ) : (
        text
      )}
    </h2>
  );
}
