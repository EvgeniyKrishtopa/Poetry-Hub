import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TURNSTILE_LOAD_TIMEOUT_MS } from "../TurnstileField/turnstile-field.constants";
import { TurnstileField } from "../TurnstileField/TurnstileField";
import { TURNSTILE_UNAVAILABLE_MESSAGE } from "../ui-messages";

import { FAKE_SITE_KEY } from "./fake-turnstile";

// A file of its own: the library remembers a loaded script for as long as its module lives.
// implements FR-5, NFR-6 of pre-deploy-security-hardening
describe("TurnstileField without Cloudflare's script", () => {
  const scripts = () => document.head.querySelectorAll<HTMLScriptElement>('script[src*="turnstile"]');

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", FAKE_SITE_KEY);
  });

  afterEach(() => {
    for (const script of scripts()) script.remove();
    vi.unstubAllEnvs();
  });

  it("shows the notice when the script is blocked, and asks again only on the next mount", async () => {
    const first = render(<TurnstileField onTokenChange={vi.fn()} />);
    await waitFor(() => expect(scripts()).toHaveLength(1));
    act(() => {
      scripts()[0]?.dispatchEvent(new Event("error"));
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
    // Not asked again by the same widget: that would repeat for as long as the script stays blocked.
    expect(scripts()).toHaveLength(0);
    first.unmount();

    render(<TurnstileField onTokenChange={vi.fn()} />);
    await waitFor(() => expect(scripts()).toHaveLength(1));
  });

  it("shows the notice when the script neither loads nor errors in time", async () => {
    vi.useFakeTimers();
    try {
      render(<TurnstileField onTokenChange={vi.fn()} />);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(TURNSTILE_LOAD_TIMEOUT_MS);
      });

      expect(screen.getByRole("alert")).toHaveTextContent(TURNSTILE_UNAVAILABLE_MESSAGE);
      expect(scripts()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  // Last in the file: once the script has arrived, the library keeps it as loaded.
  it("loads the script once for two widgets and renders both when it arrives after a failure", async () => {
    render(
      <>
        <TurnstileField onTokenChange={vi.fn()} />
        <TurnstileField onTokenChange={vi.fn()} />
      </>,
    );

    await waitFor(() => expect(scripts()).toHaveLength(1));

    // Cloudflare defines its API, then calls the callback named in the script's address.
    const renderWidget = vi.fn(() => "0");
    Object.assign(window, { turnstile: { render: renderWidget, reset: vi.fn(), remove: vi.fn() } });
    const callbackName = new URL(scripts()[0]?.src ?? "").searchParams.get("onload") ?? "";
    const onLoad: unknown = Reflect.get(window, callbackName);
    act(() => {
      if (typeof onLoad === "function") onLoad();
    });

    await waitFor(() => expect(renderWidget).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // Unmounted while `window.turnstile` still exists: the widgets are removed through it.
    cleanup();
    Reflect.deleteProperty(window, "turnstile");
  });
});
