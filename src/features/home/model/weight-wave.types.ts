export interface SpringShape {
  readonly stiffness: number;
  readonly damping: number;
}

export interface SpringState {
  readonly value: number;
  /** Change of `value` per second. */
  readonly speed: number;
}

/** One running wave over a text's letters, in reading order. */
export interface WeightWave {
  /** Seconds since the wave started. */
  readonly seconds: number;
  /** The swell's centre, in shares of the text's length. */
  readonly centre: SpringState;
  /** Each letter's middle, in shares of the text's length. */
  readonly positions: readonly number[];
  /** Each letter's font weight. */
  readonly letters: readonly SpringState[];
  /** The target has crossed the text and every letter rests again. */
  readonly isOver: boolean;
}
