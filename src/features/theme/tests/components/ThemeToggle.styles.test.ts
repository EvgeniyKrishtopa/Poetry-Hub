// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const stylesheet = readFileSync("src/features/theme/components/ThemeToggle/ThemeToggle.module.css", "utf8");
const darkDevice = stylesheet.slice(stylesheet.indexOf("@media (prefers-color-scheme: dark)"));

// implements FR-8 of ui-polish-and-theme-switcher: the row itself is checked in a browser
describe("theme toggle styles", () => {
  it("is a 40px square", () => {
    expect(stylesheet).toMatch(/\.toggle\s*{[^}]*width:\s*2\.5rem;[^}]*height:\s*2\.5rem/);
  });

  it("shows the moon on a light page", () => {
    expect(stylesheet).toMatch(/\n\.sun\s*{\s*display:\s*none/);
  });

  it("shows the sun on a dark device with no chosen light theme", () => {
    expect(darkDevice).toMatch(/:global\(:root:not\(\[data-theme="light"\]\)\) \.moon\s*{\s*display:\s*none/);
    expect(darkDevice).toMatch(/:global\(:root:not\(\[data-theme="light"\]\)\) \.sun\s*{\s*display:\s*block/);
  });

  it("shows the sun on the chosen dark theme, whatever the device", () => {
    expect(stylesheet).toMatch(/\n:global\(:root\[data-theme="dark"\]\) \.moon\s*{\s*display:\s*none/);
    expect(stylesheet).toMatch(/\n:global\(:root\[data-theme="dark"\]\) \.sun\s*{\s*display:\s*block/);
  });
});
