// Its own file: once any root has rendered in a jsdom document, React attaches no listeners to a later root that
// takes the whole document, as `GlobalError` does.
import { captureException } from "@sentry/nextjs";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import GlobalError from "../global-error";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "font-sans" }),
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

it("shows the digest as a reference", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  render(<GlobalError error={Object.assign(new Error("boom"), { digest: DIGEST })} />, { container: document });

  expect(screen.getByText(`Код ошибки: ${DIGEST}`)).toBeInTheDocument();
});
