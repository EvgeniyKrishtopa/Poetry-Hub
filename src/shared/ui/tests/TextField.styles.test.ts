// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/shared/ui/TextField/TextField.module.css";
const REDUCED_MOTION_QUERY = "@media (prefers-reduced-motion: reduce)";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
const reducedStart = stylesheet.indexOf(REDUCED_MOTION_QUERY);
const motionStyles = stylesheet.slice(0, reducedStart);
const reducedStyles = stylesheet.slice(reducedStart);

// implements FR-1 of responsive-header-and-layout-polish: the movement itself is checked in a browser
describe("email and password field motion", () => {
  it("lifts the label 3px on the lift spring while its input has focus", () => {
    expect(motionStyles).toMatch(/\.label\s*{[^}]*transition:\s*transform var\(--spring-lift-time\) var\(--spring-lift\)/);
    expect(motionStyles).toMatch(/\.label:has\(\+ \.control:focus\)\s*{[^}]*transform:\s*translateY\(-3px\)/);
  });

  it("shakes only the input, once, when it becomes invalid", () => {
    expect(motionStyles).toMatch(
      /\.control\[aria-invalid="true"\]\s*{[^}]*animation:\s*shake var\(--spring-shake-time\) var\(--spring-shake\);/,
    );
    expect(motionStyles).toMatch(/@keyframes shake\s*{[^@]*translateX\(var\(--spring-shake-reach\)\)/);
    expect(motionStyles.match(/animation:/g)).toHaveLength(1);
    expect(motionStyles).not.toContain("infinite");
  });
});

// implements NFR-1 of responsive-header-and-layout-polish
describe("reduced motion", () => {
  it("neither lifts the label nor shakes the input", () => {
    expect(reducedStart).toBeGreaterThan(0);
    expect(reducedStyles).toMatch(/\.label:has\(\+ \.control:focus\)\s*{[^}]*transform:\s*none/);
    expect(reducedStyles).toMatch(/\.control\[aria-invalid="true"\]\s*{[^}]*animation:\s*none/);
  });
});
