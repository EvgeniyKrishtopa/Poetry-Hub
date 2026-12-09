import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "../Button/Button";
import { STACKED_ROW_CLASS } from "../Button/button-class-name";
import { ButtonLink } from "../ButtonLink/ButtonLink";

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

/** The declarations of the `:hover` rule for `selector`, wherever in the stylesheet it sits. */
function hoverRule(selector: string): string {
  const css = readFileSync(BUTTON_CSS_PATH, "utf8");
  const rule = new RegExp(`\\${selector}:hover\\s*{([^}]*)}`);
  const match = css.match(rule);
  if (!match) throw new Error(`Button.module.css: no hover rule for ${selector}`);
  return match[1];
}

/** The text of a top-level `@media` block, from its header to the closing brace at the start of a line. */
function mediaBlock(css: string, header: string): string {
  const start = css.indexOf(header);
  if (start === -1) throw new Error(`Button.module.css: no ${header}`);
  return css.slice(start, css.indexOf("\n}\n", start));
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

  // implements FR-8 of vintage-design-upgrade (interaction-styling): the pair the contrast test checks
  it("draws primary as the accent-foreground text on the foreground fill, shifting toward copper on hover", () => {
    render(<Button>Save</Button>);

    const restingRules = ruleBody(".primary");
    expect(restingRules).toContain("background: var(--color-foreground)");
    expect(restingRules).toContain("color: var(--color-accent-foreground)");
    expect(hoverRule(".primary")).toMatch(
      /color-mix\(in srgb, var\(--color-foreground\) \d+%, var\(--color-accent\)\)/,
    );
  });

  // implements FR-8 of vintage-design-upgrade (interaction-styling): the share the contrast test computes
  it("rests danger as red text on a 12% red tint and fills it solid red on hover", () => {
    expect(ruleBody(".danger")).toContain("background: color-mix(in srgb, var(--color-danger) 12%, transparent)");
    expect(ruleBody(".danger")).toContain("color: var(--color-danger)");
    expect(hoverRule(".danger")).toContain("background: color-mix(in srgb, var(--color-danger) 85%, black)");
    expect(hoverRule(".danger")).toContain("color: var(--color-on-danger)");
  });

  // implements FR-8 of vintage-design-upgrade (interaction-styling)
  it.each([".ghost", ".outline", ".onImage"])("fades a tint in on hover for the transparent variant %s", (selector) => {
    expect(ruleBody(selector)).toContain("background: transparent");
    expect(hoverRule(selector)).toMatch(/background: color-mix\(in srgb, var\(--color-[\w-]+\) \d+%, transparent\)/);
  });

  // implements FR-8 of vintage-design-upgrade (interaction-styling): the border is a shadow, so the height is unchanged
  it("draws the outline variant's border as an inset shadow from tokens", () => {
    render(<Button variant="outline">Edit</Button>);

    expect(screen.getByRole("button", { name: "Edit" })).toHaveClass("button", "outline");
    expect(ruleBody(".outline")).toMatch(/box-shadow:\s*inset 0 0 0 1px color-mix\(in srgb, var\(--color-accent\)/);
    expect(ruleBody(".outline")).not.toMatch(/\bborder:/);
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws the copper variant as a gradient with an arrow badge hidden from assistive technology", () => {
    render(<Button variant="copper">Publish</Button>);

    expect(screen.getByRole("button", { name: "Publish" })).toHaveClass("button", "copper");

    const copperRules = ruleBody(".copper");
    expect(copperRules).toContain("linear-gradient(");
    expect(copperRules).toContain("var(--color-copper-light)");
    expect(copperRules).toContain("color: var(--color-on-copper)");
    expect(ruleBody(".copper::after")).toContain('content: "→" / ""');
    expect(hoverRule(".copper")).toContain("filter: brightness(");
    expect(readFileSync(BUTTON_CSS_PATH, "utf8")).toMatch(
      /\.copper:not\(:disabled\):hover::after\s*{[^}]*rotate: -45deg;/,
    );
  });

  // implements FR-8 and NFR-3 of vintage-design-upgrade (interaction-styling): hover moves only on hover devices
  it("lifts every enabled button on hover only where hover exists, and never under reduced motion", () => {
    const css = readFileSync(BUTTON_CSS_PATH, "utf8");
    const hoverBlock = mediaBlock(css, "@media (hover: hover)");
    const motionBlock = mediaBlock(css, "@media (prefers-reduced-motion: reduce)");

    expect(hoverBlock).toMatch(/\.button:not\(:disabled\):hover\s*{[^}]*translate: 0 -1px;/);
    expect(ruleBody(".button")).toContain("translate 250ms");
    expect(motionBlock).toMatch(
      /\.button:not\(:disabled\):hover,\s*\.button:not\(:disabled\):active\s*{[^}]*translate: none;[^}]*scale: none;/,
    );
    expect(motionBlock).toMatch(/\.copper:not\(:disabled\):hover::after\s*{[^}]*rotate: none;/);
    expect(motionBlock).toMatch(/transition-property: background-color, color, box-shadow, filter;/);
  });

  // implements FR-8 and FR-9 of vintage-design-upgrade (interaction-styling): `:enabled` would skip a link
  it("selects links for the rise, press and arrow turn, and skips a disabled button", () => {
    render(
      <>
        <ButtonLink href="/authors">Read</ButtonLink>
        <Button disabled>Off</Button>
        <Button>On</Button>
      </>,
    );
    const riseSelector = ".button:not(:disabled)";

    expect(screen.getByRole("link", { name: "Read" }).matches(riseSelector)).toBe(true);
    expect(screen.getByRole("button", { name: "On" }).matches(riseSelector)).toBe(true);
    expect(screen.getByRole("button", { name: "Off" }).matches(riseSelector)).toBe(false);
    expect(readFileSync(BUTTON_CSS_PATH, "utf8")).not.toContain(":enabled");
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
