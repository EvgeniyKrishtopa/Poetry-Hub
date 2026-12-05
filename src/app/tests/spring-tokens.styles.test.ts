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

/** A unit spring released from rest: how long it takes to settle, and where it is at equal steps of that time. */
function springCurve(stiffness: number, damping: number): SpringCurve {
  let position = 0;
  let speed = 0;
  const trace = [position];
  function advance() {
    speed += (-stiffness * (position - 1) - damping * speed) * STEP_SECONDS;
    position += speed * STEP_SECONDS;
    trace.push(position);
  }
  while (Math.abs(position - 1) >= REST_DISTANCE || Math.abs(speed) >= REST_SPEED) advance();
  const settledSeconds = (trace.length - 1) * STEP_SECONDS;
  const seconds = Math.ceil(settledSeconds * 100) / 100;
  const sampleCount = Math.round(seconds / STEP_SECONDS);
  while (trace.length <= sampleCount) advance();
  const points = Array.from({ length: CURVE_STEPS + 1 }, (_, step) => {
    const index = Math.round((step * sampleCount) / CURVE_STEPS);
    return step === CURVE_STEPS ? 1 : trace[index];
  });
  return { seconds, points };
}

function declaredCurve(name: string): SpringCurve {
  const curve = stylesheet.match(new RegExp(`--spring-${name}: linear\\(([^)]+)\\);`));
  const time = stylesheet.match(new RegExp(`--spring-${name}-time: ([\\d.]+)s;`));
  if (!curve || !time) throw new Error(`globals.css: no spring token ${name}`);
  return { seconds: Number(time[1]), points: curve[1].split(",").map(Number) };
}

// implements FR-5 of responsive-header-and-layout-polish
describe("spring tokens", () => {
  it.each([
    { name: "panel", stiffness: 240, damping: 22 },
    { name: "item", stiffness: 260, damping: 22 },
    { name: "bars", stiffness: 380, damping: 24 },
  ])("writes the $name spring as the curve of stiffness $stiffness, damping $damping", (spring) => {
    const expected = springCurve(spring.stiffness, spring.damping);

    const declared = declaredCurve(spring.name);

    expect(declared.seconds).toBeCloseTo(expected.seconds, CURVE_DIGITS);
    expect(declared.points).toHaveLength(expected.points.length);
    declared.points.forEach((point, step) => expect(point).toBeCloseTo(expected.points[step], CURVE_DIGITS));
  });
});
