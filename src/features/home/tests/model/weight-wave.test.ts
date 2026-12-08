import { describe, expect, it } from "vitest";

import {
  WAVE_MAX_FRAME_SECONDS,
  WAVE_PEAK_WEIGHT,
  WAVE_REST_WEIGHT,
  WAVE_SWEEP_SECONDS,
} from "../../model/home.constants";
import { advanceWeightWave, readLetterWeights, startWeightWave } from "../../model/weight-wave";
import type { WeightWave } from "../../model/weight-wave.types";

const FRAME_SECONDS = 1 / 60;
const LETTERS = 12;
const WIDTHS = Array.from({ length: LETTERS }, () => 20);
/** Far longer than a wave can take, so a wave that never ends fails the test instead of hanging it. */
const FRAME_LIMIT = 600;
const SETTLE_SECONDS = 2;

/** Every frame's weights, until the wave is over. */
function runWave(widths: readonly number[]) {
  const frames: Array<readonly number[]> = [];
  let wave: WeightWave = startWeightWave(widths);
  while (!wave.isOver && frames.length < FRAME_LIMIT) {
    wave = advanceWeightWave(wave, FRAME_SECONDS);
    const weights = readLetterWeights(wave);
    frames.push(weights);
  }
  return { wave, frames };
}

/** The frame at which each letter is heaviest. */
function peakFrames(frames: ReadonlyArray<readonly number[]>) {
  return frames[0].map((_, letter) => {
    const weights = frames.map((frame) => frame[letter]);
    const heaviest = Math.max(...weights);
    return { frame: weights.indexOf(heaviest), weight: heaviest };
  });
}

// implements FR-11 of responsive-header-and-layout-polish
describe("weight wave", () => {
  it("starts with every letter at the resting weight", () => {
    const wave = startWeightWave(WIDTHS);

    expect(readLetterWeights(wave)).toEqual(WIDTHS.map(() => WAVE_REST_WEIGHT));
    expect(wave.isOver).toBe(false);
  });

  it("places each letter at the middle of its share of the text's own length", () => {
    const wave = startWeightWave([10, 30]);

    expect(wave.positions).toEqual([0.125, 0.625]);
  });

  it("places letters of no measured width at the start instead of dividing by zero", () => {
    const wave = startWeightWave([0, 0]);

    expect(wave.positions).toEqual([0, 0]);
  });

  it("makes the letters heaviest one after another, in reading order", () => {
    const { frames } = runWave(WIDTHS);

    const order = peakFrames(frames).map(({ frame }) => frame);

    expect(order).toEqual([...order].sort((first, second) => first - second));
    expect(new Set(order).size).toBe(LETTERS);
  });

  it("takes every letter well above its resting weight and never past the peak or under the rest", () => {
    const { frames } = runWave(WIDTHS);

    for (const { weight } of peakFrames(frames)) expect(weight).toBeGreaterThan(750);
    const all = frames.flat();
    expect(Math.max(...all)).toBeLessThanOrEqual(WAVE_PEAK_WEIGHT);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(WAVE_REST_WEIGHT);
  });

  it("ends soon after the sweep, with every letter back at the resting weight", () => {
    const { wave, frames } = runWave(WIDTHS);

    expect(wave.isOver).toBe(true);
    expect(wave.seconds).toBeGreaterThanOrEqual(WAVE_SWEEP_SECONDS);
    expect(wave.seconds).toBeLessThan(WAVE_SWEEP_SECONDS + SETTLE_SECONDS);
    expect(frames.at(-1)).toEqual(WIDTHS.map(() => WAVE_REST_WEIGHT));
  });

  it("counts a long gap between frames as one short one, so the wave does not jump", () => {
    const start = startWeightWave(WIDTHS);

    const wave = advanceWeightWave(start, 60);

    expect(wave.seconds).toBeCloseTo(WAVE_MAX_FRAME_SECONDS);
    expect(wave.isOver).toBe(false);
  });

  it("ends at once over a text with no letters, after its sweep", () => {
    const { wave } = runWave([]);

    expect(wave.isOver).toBe(true);
  });
});
