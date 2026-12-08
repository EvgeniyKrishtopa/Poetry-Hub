import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "../Button/Button";
import { STACKED_ROW_CLASS } from "../Button/button-class-name";

// jsdom applies no CSS Modules styles, so the variant's rules are read from the stylesheet itself. Built
// with `join`, not `new URL("….css", import.meta.url)`, which Vite rewrites into a served asset URL.
const BUTTON_CSS_PATH = join(dirname(fileURLToPath(import.meta.url)), "../Button/Button.module.css");
const COLOUR_LITERAL = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/;

/** The declarations of the first rule for `selector`. */
function ruleBody(selector: string): string {
  const css = readFileSync(BUTTON_CSS_PATH, "utf8");
  const rule = new RegExp(`\\${selector}\\s*{([^}]*)}`);
  const match = css.match(rule);
  if (!match) throw new Error(`Button.module.css: no rule for ${selector}`);
  return match[1];
}

describe("Button", () => {
  it("defaults to a primary, non-submitting button", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });

    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("button", "primary");
  });

  it("applies the variant and merges a custom className", () => {
    render(
      <Button variant="ghost" className="w-full">
        Cancel
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("ghost", "w-full");
  });

  // implements NFR-6 of delete-poem: the danger fill and its text come from tokens
  it("styles the danger variant from the danger and on-danger tokens only", () => {
    render(<Button variant="danger">Delete</Button>);

    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("button", "danger");

    const css = readFileSync(BUTTON_CSS_PATH, "utf8");
    const dangerRules = [...css.matchAll(/\.danger(?::hover)?\s*{([^}]*)}/g)].map((m) => m[1]).join("\n");
    expect(dangerRules).toContain("var(--color-danger)");
    expect(dangerRules).toContain("var(--color-on-danger)");
    expect(dangerRules).not.toMatch(COLOUR_LITERAL);
  });

  // implements NFR-4 of home-page-sections; FR-8 of responsive-header-and-layout-polish
  it("draws the lg size from the fluid button token with its padding in em", () => {
    render(<Button size="lg">Read</Button>);

    expect(screen.getByRole("button", { name: "Read" })).toHaveClass("button", "primary", "lg");

    const largeRules = ruleBody(".lg");
    expect(largeRules).toContain("--button-pad-x: 1.25em");
    expect(largeRules).toContain("--button-pad-y: 0.75em");
    expect(largeRules).toContain("font-size: var(--text-button-lg)");
  });

  // implements FR-5 and FR-8 of responsive-header-and-layout-polish
  it("is as wide as its one-line label, at least 40 px tall, with 14 px type", () => {
    const baseRules = ruleBody(".button");

    expect(baseRules).toContain("width: fit-content");
    expect(baseRules).toContain("white-space: nowrap");
    expect(baseRules).toContain("min-height: 2.5rem");
    expect(baseRules).toContain("font-size: 0.875rem");
    expect(baseRules).toContain("padding: var(--button-pad-y) var(--button-pad-x)");
  });

  // implements FR-6 of responsive-header-and-layout-polish
  it.each([
    ["start", "edgeStart", "margin-inline-start"],
    ["end", "edgeEnd", "margin-inline-end"],
  ] as const)("pulls a button at the %s edge out by its own side padding", (edge, className, property) => {
    render(
      <Button variant="ghost" edge={edge}>
        Edit
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Edit" })).toHaveClass(className);
    expect(ruleBody(`.${className}`)).toContain(`${property}: calc(-1 * var(--button-pad-x))`);
  });

  // implements FR-6 of responsive-header-and-layout-polish
  it("stacks an action row and pulls its borderless buttons out only below 50em", () => {
    render(
      <Button variant="ghost" edge="stacked">
        Open
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Open" })).toHaveClass("edgeStacked");
    expect(STACKED_ROW_CLASS).toBe("stackedRow");

    const css = readFileSync(BUTTON_CSS_PATH, "utf8");
    const [wide, narrow] = css.split("@media (width < 50em)");
    expect(wide).not.toMatch(/\.(stackedRow|edgeStacked)\b/);
    expect(narrow).toMatch(/\.stackedRow\s*{[^}]*flex-direction: column;[^}]*align-items: flex-start;/);
    expect(narrow).toMatch(/\.edgeStacked\s*{[^}]*margin-inline-start: calc\(-1 \* var\(--button-pad-x\)\);/);
  });

  // implements NFR-4 of home-page-sections: no leftover size class on the default button
  it("adds no size class to the default size", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" }).className).not.toContain("lg");
  });

  // implements NFR-4 of home-page-sections: a white outline from tokens only
  it("styles the onImage variant as a transparent fill with an on-hero outline from tokens only", () => {
    render(<Button variant="onImage">Join</Button>);

    expect(screen.getByRole("button", { name: "Join" })).toHaveClass("button", "onImage");

    const css = readFileSync(BUTTON_CSS_PATH, "utf8");
    const onImageRules = [...css.matchAll(/\.onImage(?::hover)?\s*{([^}]*)}/g)].map((m) => m[1]).join("\n");
    expect(onImageRules).toContain("transparent");
    expect(onImageRules).toContain("var(--color-on-hero)");
    expect(onImageRules).not.toMatch(COLOUR_LITERAL);
  });
});
