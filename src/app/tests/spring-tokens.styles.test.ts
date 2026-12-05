// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(new URL("../globals.css", import.meta.url), "utf8");

const CURVE_STEPS = 24;
const STEP_SECONDS = 1 / 4000;
const REST_DISTANCE = 0.001;
const REST_SPEED = 0.02;
/** The curves are written with three decimals. */
const CURVE_DIGITS = 2;

interface SpringCurve {
  readonly seconds: number;
  readonly points: readonly number[];
}

interface SpringStart {
  readonly stiffness: number;
  readonly damping: number;
  /** Where the spring is pulled to; it starts at 0. */
  readonly target: number;
  readonly startSpeed: number;
  readonly isSettled: (offset: number, speed: number) => boolean;
  readonly steps: number;
}

interface SampledSpring {
  readonly seconds: number;
  /** Every simulated position, one per time step. */
  readonly trace: readonly number[];
  /** The positions at equal steps of the settle time, the last one included. */
  readonly samples: readonly number[];
}

/** Runs a spring until it settles, rounds that time up to hundredths and samples it in equal steps. */
function sampleSpring({ stiffness, damping, target, startSpeed, isSettled, steps }: SpringStart): SampledSpring {
  let position = 0;
  let speed = startSpeed;
  const trace = [position];
  function advance() {
    speed += (-stiffness * (position - target) - damping * speed) * STEP_SECONDS;
    position += speed * STEP_SECONDS;
    trace.push(position);
  }
  while (!isSettled(position - target, speed)) advance();
  const settledSeconds = (trace.length - 1) * STEP_SECONDS;
  const seconds = Math.ceil(settledSeconds * 100) / 100;
  const sampleCount = Math.round(seconds / STEP_SECONDS);
  while (trace.length <= sampleCount) advance();
  const samples = Array.from({ length: steps + 1 }, (_, step) => {
    const index = Math.round((step * sampleCount) / steps);
    return trace[index];
  });
  return { seconds, trace, samples };
}

/** A unit spring released from rest: how long it takes to settle, and where it is at equal steps of that time. */
function springCurve(stiffness: number, damping: number): SpringCurve {
  function isSettled(offset: number, speed: number): boolean {
    return Math.abs(offset) < REST_DISTANCE && Math.abs(speed) < REST_SPEED;
  }
  const spring = { stiffness, damping, target: 1, startSpeed: 0, isSettled, steps: CURVE_STEPS };
  const { seconds, samples } = sampleSpring(spring);
  // The written curve ends exactly on its target.
  const points = samples.with(CURVE_STEPS, 1);
  return { seconds, points };
}

const SHAKE = { stiffness: 700, damping: 10, startSpeed: 420 };
const SHAKE_STEPS = 48;
/** The shake is over once the spring would swing no farther than this, in px. */
const SHAKE_REST_PX = 0.5;

interface ShakeCurve extends SpringCurve {
  /** The farthest swing in px, which the curve's points are shares of. */
  readonly reach: number;
}

/** A spring pushed from its resting place: how long it swings, how far, and where it is at equal steps. */
function shakeCurve(): ShakeCurve {
  function isSettled(offset: number, speed: number): boolean {
    const swing = Math.hypot(offset, speed / Math.sqrt(SHAKE.stiffness));
    return swing < SHAKE_REST_PX;
  }
  const { seconds, trace, samples } = sampleSpring({ ...SHAKE, target: 0, isSettled, steps: SHAKE_STEPS });
  const distances = trace.map(Math.abs);
  const reach = Math.max(...distances);
  const shares = samples.map((position) => position / reach);
  // The written curve ends exactly where it began.
  const points = shares.with(SHAKE_STEPS, 0);
  return { seconds, points, reach };
}

function declaredCurve(name: string): SpringCurve {
  const curve = stylesheet.match(new RegExp(`--spring-${name}: linear\\(([^)]+)\\);`));
  const time = stylesheet.match(new RegExp(`--spring-${name}-time: ([\\d.]+)s;`));
  if (!curve || !time) throw new Error(`globals.css: no spring token ${name}`);
  return { seconds: Number(time[1]), points: curve[1].split(",").map(Number) };
}

function expectSameCurve(declared: SpringCurve, expected: SpringCurve): void {
  expect(declared.seconds).toBeCloseTo(expected.seconds, CURVE_DIGITS);
  expect(declared.points).toHaveLength(expected.points.length);
  declared.points.forEach((point, step) => expect(point).toBeCloseTo(expected.points[step], CURVE_DIGITS));
}

// implements FR-5 of responsive-header-and-layout-polish
describe("spring tokens", () => {
  it.each([
    { name: "panel", stiffness: 240, damping: 22 },
    { name: "item", stiffness: 260, damping: 22 },
    { name: "bars", stiffness: 380, damping: 24 },
    { name: "lift", stiffness: 420, damping: 26 },
  ])("writes the $name spring as the curve of stiffness $stiffness, damping $damping", (spring) => {
    const expected = springCurve(spring.stiffness, spring.damping);

    const declared = declaredCurve(spring.name);

    expectSameCurve(declared, expected);
  });

  // implements FR-1 of responsive-header-and-layout-polish
  it("writes the field shake as a pushed spring's curve and its farthest swing", () => {
    const expected = shakeCurve();

    const declared = declaredCurve("shake");
    const reach = stylesheet.match(/--spring-shake-reach: ([\d.]+)px;/);

    expectSameCurve(declared, expected);
    expect(Number(reach?.[1])).toBeCloseTo(expected.reach, 1);
  });
});
