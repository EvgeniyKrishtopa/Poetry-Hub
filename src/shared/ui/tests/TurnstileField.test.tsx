import { act, render, screen, waitFor } from "@testing-library/react";
import { Activity, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_ATTRIBUTE } from "@/shared/config/theme";

import { TURNSTILE_LOAD_TIMEOUT_MS } from "../TurnstileField/turnstile-field.constants";
import { TurnstileField } from "../TurnstileField/TurnstileField";
import type { TurnstileFieldHandle } from "../TurnstileField/TurnstileField.types";
import { TURNSTILE_GROUP_LABEL, TURNSTILE_UNAVAILABLE_MESSAGE } from "../ui-messages";

import { FAKE_SITE_KEY, installFakeTurnstile } from "./fake-turnstile";

// By attribute: a hidden element has no accessible name to query by.
const block = () => document.querySelector("[data-turnstile]");
/** The element the widget is rendered into; the library gives it the widget's size. */
const widget = () => block()?.firstElementChild;

async function passLoadTimeout() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(TURNSTILE_LOAD_TIMEOUT_MS);
  });
}

// implements FR-5, FR-6, NFR-6 of pre-deploy-security-hardening
describe("TurnstileField", () => {
  const turnstile = installFakeTurnstile({ autoPass: false });

  async function renderWidget() {
    const onTokenChange = vi.fn<(token: string | null) => void>();
    const ref = createRef<TurnstileFieldHandle>();
    const view = render(<TurnstileField ref={ref} onTokenChange={onTokenChange} />);
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    return { onTokenChange, ref, view };
  }

  it("renders one widget with the site key, in Russian and without Cloudflare's hidden input", async () => {
    await renderWidget();

    expect(turnstile.render).toHaveBeenCalledOnce();
    expect(turnstile.options()).toMatchObject({ sitekey: FAKE_SITE_KEY, language: "ru", "response-field": false });
    expect(screen.getByRole("group", { name: TURNSTILE_GROUP_LABEL })).toBe(block());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reports a token, and drops it when it expires or times out", async () => {
    const { onTokenChange } = await renderWidget();

    act(() => turnstile.options().callback("fresh"));
    expect(onTokenChange).toHaveBeenLastCalledWith("fresh");

    act(() => turnstile.options()["expired-callback"]());
    expect(onTokenChange).toHaveBeenLastCalledWith(null);

    act(() => turnstile.options().callback("next"));
    act(() => turnstile.options()["timeout-callback"]());
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
  });

  it("drops the token and asks Cloudflare for a new one on reset", async () => {
    const { onTokenChange, ref } = await renderWidget();

    act(() => ref.current?.reset());

    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    expect(turnstile.reset).toHaveBeenCalledWith("0");
  });

  it("shows the notice in place of the block when the widget fails, and brings the block back on a later success", async () => {
    const { onTokenChange } = await renderWidget();

    let handled: unknown;
    act(() => {
      handled = turnstile.options()["error-callback"]();
    });

    expect(handled).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
    expect(block()).not.toBeVisible();
    expect(onTokenChange).toHaveBeenLastCalledWith(null);

    act(() => turnstile.options().callback("retried"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(block()).toBeVisible();
  });

  it("shows the notice for a browser Turnstile does not support", async () => {
    await renderWidget();

    act(() => turnstile.options()["unsupported-callback"]());

    expect(screen.getByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
  });

  it("shows the block again when a failed page is hidden and revealed", async () => {
    const onTokenChange = vi.fn<(token: string | null) => void>();
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <TurnstileField onTokenChange={onTokenChange} />
      </Activity>
    );
    const view = render(page("visible"));
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    act(() => {
      turnstile.options()["error-callback"]();
    });

    view.rerender(page("hidden"));
    view.rerender(page("visible"));

    await waitFor(() => expect(turnstile.render).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(block()).not.toHaveAttribute("hidden");
  });

  it("removes the widget and its token on unmount", async () => {
    const { onTokenChange, view } = await renderWidget();

    view.unmount();

    expect(turnstile.remove).toHaveBeenCalledWith("0");
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
  });

  it.each([
    ["no site key", () => vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "")],
    [
      "a render that throws",
      () =>
        turnstile.render.mockImplementation(() => {
          throw new Error("bad key");
        }),
    ],
  ])("shows the notice with %s", async (_case, arrange) => {
    arrange();

    render(<TurnstileField onTokenChange={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
  });

  it("shows the notice when no widget has appeared in time", async () => {
    turnstile.render.mockImplementation(() => undefined);
    vi.useFakeTimers();
    try {
      render(<TurnstileField onTokenChange={vi.fn()} />);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      await passLoadTimeout();

      expect(screen.getByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps a widget that appeared in time after the load timeout has passed", async () => {
    vi.useFakeTimers();
    try {
      const onTokenChange = vi.fn<(token: string | null) => void>();
      render(<TurnstileField onTokenChange={onTokenChange} />);
      // Lets the library render the widget and report it.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(turnstile.render).toHaveBeenCalled();
      act(() => turnstile.options().callback("fresh"));

      await passLoadTimeout();

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(block()).toBeVisible();
      expect(onTokenChange).toHaveBeenLastCalledWith("fresh");
    } finally {
      vi.useRealTimers();
    }
  });

  it("carries the notice in the server-rendered page for a browser without JavaScript", () => {
    const html = renderToStaticMarkup(<TurnstileField onTokenChange={() => {}} />);

    const [, noscript] = html.split("<noscript>");
    expect(noscript).toContain(TURNSTILE_UNAVAILABLE_MESSAGE);
    expect(noscript).toContain('role="alert"');
  });
});

// implements FR-12 of ui-polish-and-theme-switcher
describe("TurnstileField size and place", () => {
  const turnstile = installFakeTurnstile({ autoPass: false });
  const COLUMN_WIDTH_PX = { wide: 300, narrow: 280, unmeasured: 0 };

  function stubColumnWidth(width: number) {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["a column of 300 px", COLUMN_WIDTH_PX.wide, "normal", { width: "300px", height: "65px" }],
    ["a column under 300 px", COLUMN_WIDTH_PX.narrow, "compact", { width: "150px", height: "140px" }],
    ["a block that is not laid out", COLUMN_WIDTH_PX.unmeasured, "normal", { width: "300px", height: "65px" }],
  ])("renders %s as the %s widget, centred", async (_case, width, expectedSize, expectedBox) => {
    stubColumnWidth(width);

    render(<TurnstileField onTokenChange={vi.fn()} />);

    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    expect(turnstile.options().size).toBe(expectedSize);
    await waitFor(() => expect(widget()).toHaveStyle(expectedBox));
    expect(widget()).toHaveClass("mx-auto");
  });

  it("measures again when a hidden page is revealed, so a column that has grown gets the normal widget", async () => {
    let columnWidth = COLUMN_WIDTH_PX.narrow;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => columnWidth);
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <TurnstileField onTokenChange={vi.fn()} />
      </Activity>
    );
    const view = render(page("visible"));
    await waitFor(() => expect(turnstile.render).toHaveBeenCalledOnce());
    expect(turnstile.options().size).toBe("compact");

    view.rerender(page("hidden"));
    columnWidth = COLUMN_WIDTH_PX.wide;
    view.rerender(page("visible"));

    await waitFor(() => expect(turnstile.render).toHaveBeenCalledTimes(2));
    expect(turnstile.options().size).toBe("normal");
  });
});

// implements FR-8 of ui-polish-and-theme-switcher
describe("TurnstileField theme", () => {
  const turnstile = installFakeTurnstile({ autoPass: false });

  afterEach(() => {
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it.each([
    [null, "auto"],
    ["dark", "dark"],
    ["light", "light"],
  ])("renders the widget for a chosen theme of %s as %s", async (chosen, expected) => {
    if (chosen !== null) document.documentElement.setAttribute(THEME_ATTRIBUTE, chosen);

    render(<TurnstileField onTokenChange={vi.fn()} />);

    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    expect(turnstile.options().theme).toBe(expected);
  });
});
