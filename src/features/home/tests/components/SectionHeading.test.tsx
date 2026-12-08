import { act, render, screen } from "@testing-library/react";
import { Activity } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomeHero } from "../../components/HomeHero/HomeHero";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { WAVE_REST_WEIGHT, WAVE_VISIBLE_SHARE } from "../../model/home.constants";

vi.mock("@/features/authors", () => ({ AUTHORS_PATH: "/authors" }));

const TITLE = "Авторы проекта";
const LETTER_WIDTH = 20;
const FRAME_MS = 1000 / 60;
/** Far longer than a wave can take. */
const FRAME_LIMIT = 600;
const VIEWPORT_WIDTH = 1024;
const NEW_VIEWPORT_WIDTH = 390;

let observers: FakeObserver[] = [];
let frames: Map<number, FrameRequestCallback> = new Map();
let nextFrame = 0;
let frameTime = 0;
let isMotionReduced = false;
let fontsReady: Promise<void> = Promise.resolve();

class FakeObserver {
  isConnected = false;
  target: Element | null = null;

  constructor(
    private readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    observers.push(this);
  }

  observe(target: Element) {
    this.target = target;
    this.isConnected = true;
  }

  disconnect() {
    this.isConnected = false;
  }

  report(intersectionRatio: number) {
    const entry = { target: this.target, isIntersecting: intersectionRatio > 0, intersectionRatio };
    this.callback([entry as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

/** Reports every observed heading as visible by this share, and lets the fonts promise settle. */
async function comeIntoView(share = 1) {
  await act(async () => {
    for (const observer of observers.filter((candidate) => candidate.isConnected)) observer.report(share);
  });
}

function drawFrame() {
  const pending = [...frames.values()];
  frames = new Map();
  frameTime += FRAME_MS;
  act(() => {
    for (const draw of pending) draw(frameTime);
  });
}

function letters(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("[data-letter]")];
}

function resizeTo(width: number) {
  vi.stubGlobal("innerWidth", width);
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

beforeEach(() => {
  observers = [];
  frames = new Map();
  frameTime = 0;
  isMotionReduced = false;
  fontsReady = Promise.resolve();
  vi.stubGlobal("innerWidth", VIEWPORT_WIDTH);
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isMotionReduced && query === "(prefers-reduced-motion: reduce)",
  }));
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
    nextFrame += 1;
    frames.set(nextFrame, draw);
    return nextFrame;
  });
  vi.stubGlobal("cancelAnimationFrame", (frame: number) => frames.delete(frame));
  Object.defineProperty(document, "fonts", { configurable: true, get: () => ({ ready: fontsReady }) });
  // Every character of a measured range is as wide as the next.
  Range.prototype.getBoundingClientRect = function (this: Range) {
    return { width: this.toString().length * LETTER_WIDTH } as DOMRect;
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
});

describe("SectionHeading", () => {
  // implements NFR-3 of responsive-header-and-layout-polish
  it("is the plain text in the server's HTML", () => {
    const html = renderToString(<SectionHeading>{TITLE}</SectionHeading>);

    expect(html).toContain(`>${TITLE}</h2>`);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("is the plain text until half of it is in view", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);

    await comeIntoView(0.4);

    expect(letters()).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 2 }).innerHTML).toBe(TITLE);
  });

  // implements FR-11 of responsive-header-and-layout-polish: a real observer reports only at the shares it was given
  it("asks to be told when half of it comes into view", () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);

    expect(observers[0].options).toEqual({ threshold: WAVE_VISIBLE_SHARE });
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("holds each letter at its measured width and keeps the heading's name and text", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);

    await comeIntoView(0.5);

    expect(letters()).toHaveLength(TITLE.replace(" ", "").length);
    for (const letter of letters()) expect(letter.style.width).toBe(`${LETTER_WIDTH}px`);
    const heading = screen.getByRole("heading", { level: 2, name: TITLE });
    expect(heading.textContent).toBe(TITLE);
    expect(heading.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("is named by its text when a letter is stored with a separate accent", async () => {
    const decomposed = "Мой край".normalize("NFD");
    render(<SectionHeading>{decomposed}</SectionHeading>);

    await comeIntoView();

    expect(letters()).toHaveLength("Мойкрай".length);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("aria-label", decomposed);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("grows heavier from the first letter on, then is the plain text again", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);
    await comeIntoView();
    const held = letters();
    const first = held[0];
    const last = held[held.length - 1];

    let firstHeavyAt: number | undefined;
    let lastHeavyAt: number | undefined;
    for (let frame = 0; frame < FRAME_LIMIT && frames.size > 0; frame += 1) {
      drawFrame();
      if (firstHeavyAt === undefined && Number(first.style.fontWeight) > 750) firstHeavyAt = frame;
      if (lastHeavyAt === undefined && Number(last.style.fontWeight) > 750) lastHeavyAt = frame;
    }

    expect(firstHeavyAt).toBeLessThan(lastHeavyAt ?? 0);
    const heading = screen.getByRole("heading", { level: 2, name: TITLE });
    expect(heading.innerHTML).toBe(TITLE);
    expect(heading).not.toHaveAttribute("aria-label");
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("starts every letter at the resting weight", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);
    await comeIntoView();

    drawFrame();

    for (const letter of letters()) expect(letter.style.fontWeight).toBe(String(WAVE_REST_WEIGHT));
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("does not wave again after leaving and re-entering view", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);
    await comeIntoView();
    for (let frame = 0; frame < FRAME_LIMIT && frames.size > 0; frame += 1) drawFrame();

    await comeIntoView(0);
    await comeIntoView();

    expect(letters()).toHaveLength(0);
  });

  // implements FR-11 of responsive-header-and-layout-polish: Next hides a page this way and shows it on Back
  it("rests when the page is hidden mid-wave and does not replay when it is shown again", async () => {
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <SectionHeading>{TITLE}</SectionHeading>
      </Activity>
    );
    const { rerender } = render(page("visible"));
    await comeIntoView();
    drawFrame();

    await act(async () => rerender(page("hidden")));
    await act(async () => rerender(page("visible")));
    await comeIntoView();

    expect(letters()).toHaveLength(0);
    expect(frames.size).toBe(0);
    expect(screen.getByRole("heading", { level: 2 }).innerHTML).toBe(TITLE);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("still waves on a page that was hidden before the heading came into view", async () => {
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <SectionHeading>{TITLE}</SectionHeading>
      </Activity>
    );
    const { rerender } = render(page("visible"));

    await act(async () => rerender(page("hidden")));
    await act(async () => rerender(page("visible")));
    await comeIntoView();

    expect(letters().length).toBeGreaterThan(0);
  });

  // implements FR-11 of responsive-header-and-layout-polish: held widths fit one viewport width only
  it("rests when the viewport changes width mid-wave, and goes on when only its height changes", async () => {
    render(<SectionHeading>{TITLE}</SectionHeading>);
    await comeIntoView();

    resizeTo(VIEWPORT_WIDTH);
    expect(letters().length).toBeGreaterThan(0);
    resizeTo(NEW_VIEWPORT_WIDTH);

    expect(letters()).toHaveLength(0);
    expect(frames.size).toBe(0);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("waits for the fonts before it measures the letters", async () => {
    const fonts = Promise.withResolvers<void>();
    fontsReady = fonts.promise;
    render(<SectionHeading>{TITLE}</SectionHeading>);
    await comeIntoView();
    expect(letters()).toHaveLength(0);

    await act(async () => fonts.resolve());

    expect(letters().length).toBeGreaterThan(0);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("drops a wave whose page was hidden while the fonts were loading, and can still wave later", async () => {
    const fonts = Promise.withResolvers<void>();
    fontsReady = fonts.promise;
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <SectionHeading>{TITLE}</SectionHeading>
      </Activity>
    );
    const { rerender } = render(page("visible"));
    await comeIntoView();

    await act(async () => rerender(page("hidden")));
    await act(async () => fonts.resolve());
    await act(async () => rerender(page("visible")));

    expect(letters()).toHaveLength(0);
    await comeIntoView();
    expect(letters().length).toBeGreaterThan(0);
  });

  // implements NFR-3 of responsive-header-and-layout-polish
  it("does not move for a reader who asked for reduced motion", async () => {
    isMotionReduced = true;
    render(<SectionHeading>{TITLE}</SectionHeading>);

    await comeIntoView();

    expect(letters()).toHaveLength(0);
    expect(frames.size).toBe(0);
  });

  // implements NFR-3 of responsive-header-and-layout-polish
  it("stays the plain text in a browser with no intersection observer", () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    render(<SectionHeading>{TITLE}</SectionHeading>);

    expect(screen.getByRole("heading", { level: 2 }).innerHTML).toBe(TITLE);
  });

  // implements FR-11 of responsive-header-and-layout-polish
  it("leaves the hero title alone: only section headings are watched", () => {
    render(<HomeHero banner={{ title: "Banner", text: "Text.", imageSrc: "/home-hero.jpg" }} />);

    expect(observers.filter((observer) => observer.target?.tagName === "H1")).toHaveLength(0);
  });
});
