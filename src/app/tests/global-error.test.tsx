// Its own file: once any root has rendered in a jsdom document, React attaches no listeners to a later root that
// takes the whole document, as `GlobalError` does.
import { captureException } from "@sentry/nextjs";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import GlobalError from "../global-error";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("next/font/google", () => ({
  Noto_Sans: () => ({ variable: "font-sans" }),
  Prata: () => ({ variable: "font-display" }),
  Geist_Mono: () => ({ variable: "font-mono" }),
}));

const SECRET_MESSAGE = "secret internal detail";
const DIGEST = "abc123";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// implements FR-12 of pre-deploy-security-hardening: the root layout's own error, with RootError's look and copy
it("reports the error, shows the root error screen without its message, and reloads on retry", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  const error = new Error(SECRET_MESSAGE);

  // It renders its own <html>, so it is rendered into the document itself.
  render(<GlobalError error={error} />, { container: document });

  expect(captureException).toHaveBeenCalledExactlyOnceWith(error);
  expect(screen.getByRole("heading", { level: 1, name: "Что-то пошло не так" })).toBeInTheDocument();
  expect(document.body.innerHTML).not.toContain(SECRET_MESSAGE);

  // The layout that failed is requested again.
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));

  expect(reload).toHaveBeenCalledTimes(1);
});

// implements FR-12 of pre-deploy-security-hardening: a server error is reported once, by the server
// implements FR-18 of pre-deploy-security-hardening: the same screen as `RootError`, with no code
it("shows no code for a server error and does not report it again", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(captureException).mockClear();

  render(<GlobalError error={Object.assign(new Error("boom"), { digest: DIGEST })} />, { container: document });

  expect(screen.getByRole("heading", { level: 1, name: "Что-то пошло не так" })).toBeInTheDocument();
  expect(screen.getByText(/непредвиденная ошибка/i)).toBeInTheDocument();
  expect(document.body.innerHTML).not.toContain(DIGEST);
  expect(screen.queryByText(/Код ошибки/)).not.toBeInTheDocument();
  expect(document.body.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  expect(captureException).not.toHaveBeenCalled();
});

// implements FR-8, FR-9 of ui-polish-and-theme-switcher: the head script does not run again on this document
it("puts the stored theme back on the document", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.setItem("theme", "dark");

  render(<GlobalError error={new Error("boom")} />, { container: document });

  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});
