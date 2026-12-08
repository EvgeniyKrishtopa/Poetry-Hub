import {
  WAVE_BELL_WIDTH,
  WAVE_CENTRE_SPRING,
  WAVE_LETTER_SPRING,
  WAVE_MAX_FRAME_SECONDS,
  WAVE_PEAK_WEIGHT,
  WAVE_REST_DISTANCE,
  WAVE_REST_SPEED,
  WAVE_REST_WEIGHT,
  WAVE_STEP_SECONDS,
  WAVE_SWEEP_FROM,
  WAVE_SWEEP_SECONDS,
  WAVE_SWEEP_TO,
} from "./home.constants";
import type { SpringShape, SpringState, WeightWave } from "./weight-wave.types";

/** A wave at its start over letters of these resting widths, in reading order. */
export function startWeightWave(widths: readonly number[]): WeightWave {
  const length = widths.reduce((sum, width) => sum + width, 0);
  let before = 0;
  const positions = widths.map((width) => {
    const middle = before + width / 2;
    before += width;
    return length > 0 ? middle / length : 0;
  });
  const letters = widths.map(() => ({ value: WAVE_REST_WEIGHT, speed: 0 }));

  return { seconds: 0, centre: { value: WAVE_SWEEP_FROM, speed: 0 }, positions, letters, isOver: false };
}

/** The wave after one frame of `seconds`. */
export function advanceWeightWave(wave: WeightWave, seconds: number): WeightWave {
  let next = wave;
  let remaining = Math.min(seconds, WAVE_MAX_FRAME_SECONDS);
  while (remaining > 0 && !next.isOver) {
    const step = Math.min(remaining, WAVE_STEP_SECONDS);
    next = stepWave(next, step);
    remaining -= step;
  }
  return next;
}

/** The weights to draw: a spring may swing past an end, the drawn weight stays between rest and peak. */
export function readLetterWeights(wave: WeightWave): readonly number[] {
  return wave.letters.map(({ value }) => {
    const weight = Math.round(value);
    const atLeastRest = Math.max(weight, WAVE_REST_WEIGHT);
    return Math.min(atLeastRest, WAVE_PEAK_WEIGHT);
  });
}

function stepWave(wave: WeightWave, step: number): WeightWave {
  const seconds = wave.seconds + step;
  const isSweeping = seconds < WAVE_SWEEP_SECONDS;
  const target = sweepTarget(seconds);
  const centre = stepSpring(wave.centre, target, WAVE_CENTRE_SPRING, step);
  const letters = wave.letters.map((letter, index) => {
    const aim = isSweeping ? swellWeight(wave.positions[index] - centre.value) : WAVE_REST_WEIGHT;
    return stepSpring(letter, aim, WAVE_LETTER_SPRING, step);
  });
  const isOver = !isSweeping && letters.every(isAtRest);

  return { seconds, centre, positions: wave.positions, letters, isOver };
}

/** Where the swell's centre is pulled at this moment: across the text on a cosine ease. */
function sweepTarget(seconds: number): number {
  const progress = Math.min(seconds / WAVE_SWEEP_SECONDS, 1);
  const eased = (1 - Math.cos(Math.PI * progress)) / 2;
  return WAVE_SWEEP_FROM + (WAVE_SWEEP_TO - WAVE_SWEEP_FROM) * eased;
}

/** The weight a letter aims at, `distance` away from the swell's centre. */
function swellWeight(distance: number): number {
  const widths = distance / WAVE_BELL_WIDTH;
  const falloff = Math.exp(-(widths * widths));
  return WAVE_REST_WEIGHT + (WAVE_PEAK_WEIGHT - WAVE_REST_WEIGHT) * falloff;
}

function stepSpring(spring: SpringState, target: number, shape: SpringShape, step: number): SpringState {
  const pull = shape.stiffness * (target - spring.value) - shape.damping * spring.speed;
  const speed = spring.speed + pull * step;
  return { value: spring.value + speed * step, speed };
}

function isAtRest({ value, speed }: SpringState): boolean {
  const distance = Math.abs(value - WAVE_REST_WEIGHT);
  return distance < WAVE_REST_DISTANCE && Math.abs(speed) < WAVE_REST_SPEED;
}
