import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PoemGenre } from "@/features/poems";
import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";
import { validateImageFile } from "@/shared/lib/image-file/validate-image-file";
import { type ConnectionStatus, useConnectionStatus } from "@/shared/lib/network/use-connection-status";

import { createPoemAction } from "../../actions/create-poem.actions";
import { NewPoemForm } from "../../components/NewPoemForm/NewPoemForm";
import { useCreatedPoemNotice } from "../../model/created-poem-notice-ui.store";
import type { CreatePoemResult } from "../../model/poem-management.types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../actions/create-poem.actions", () => ({ createPoemAction: vi.fn() }));
vi.mock("@/shared/lib/network/use-connection-status", () => ({ useConnectionStatus: vi.fn() }));
vi.mock("@/shared/lib/error-reporting/report-rejected-call", { spy: true });
// The real check by default; a test overrides one call to control its result.
vi.mock("@/shared/lib/image-file/validate-image-file", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/shared/lib/image-file/validate-image-file")>();
  return { validateImageFile: vi.fn(original.validateImageFile) };
});

type ActionResponse = Awaited<ReturnType<typeof createPoemAction>>;

const POEM_ID = "30000000-0000-4000-8000-000000000021";
const PREVIEW_URL = "blob:http://localhost:3000/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";
const GENRES: readonly PoemGenre[] = [
  { id: "lyric", name: "Лирика" },
  { id: "sonnet", name: "Сонет" },
];
const TITLE = "Первый снег";
const TEXT = "строка один\nстрока два";
const UNKNOWN_TEXT = "Что-то пошло не так. Попробуйте ещё раз.";
const OFFLINE_TEXT = "Нет подключения к интернету. Сохранение станет доступно, когда связь восстановится.";
const SLOW_TEXT = "Медленное подключение к интернету. Сохранение станет доступно, когда связь улучшится.";

const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const GIF_HEADER = [...new TextEncoder().encode("GIF89a"), 0, 0, 0, 0, 0, 0];
// The spec's oversized illustration (deploy-preparation FR-1): half a megabyte over the 4 MB limit.
const OVERSIZED_ILLUSTRATION_BYTES = 4.5 * 1024 * 1024;
const TOO_LARGE_MESSAGE = "Файл должен быть не больше 4 МБ.";

function pngFile(): File {
  return new File([new Uint8Array(PNG_HEADER)], "snow.png", { type: "image/png" });
}

/** A PNG over the size limit: its signature, then zero bytes. */
function oversizedPngFile(): File {
  const bytes = new Uint8Array(OVERSIZED_ILLUSTRATION_BYTES);
  bytes.set(PNG_HEADER);
  return new File([bytes], "big.png", { type: "image/png" });
}

function respond(result: CreatePoemResult): ActionResponse {
  return { data: result } as ActionResponse;
}

/** A promise the test settles by hand, to observe the form while the action is pending. */
function deferred<T>(): {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: Error) => void;
} {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: Error) => void = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

const titleInput = () => screen.getByLabelText("Название произведения");
const textArea = () => screen.getByLabelText("Текст произведения");
const genreSelect = () => screen.getByRole("combobox", { name: "Выберите жанр" });
const illustrationInput = () => screen.getByLabelText("Иллюстрация (необязательно)");
const submitButton = () => screen.getByRole("button", { name: /^Добав/ });

function renderForm(): UserEvent {
  const user = userEvent.setup();
  render(<NewPoemForm genres={GENRES} />);
  return user;
}

async function fillValid(user: UserEvent, genreId = "lyric") {
  await user.click(titleInput());
  await user.paste(TITLE);
  fireEvent.change(textArea(), { target: { value: TEXT } });
  await user.selectOptions(genreSelect(), genreId);
}

/** The element a field's `aria-describedby` names first. */
function describedBy(element: HTMLElement): HTMLElement | null {
  const [id] = (element.getAttribute("aria-describedby") ?? "").split(" ");
  return id === "" ? null : document.getElementById(id);
}

function setConnection(status: ConnectionStatus) {
  vi.mocked(useConnectionStatus).mockReturnValue(status);
}

beforeEach(() => {
  setConnection("online");
  // jsdom has no object URLs.
  URL.createObjectURL = vi.fn(() => PREVIEW_URL);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.resetAllMocks();
  useCreatedPoemNotice.getState().clearPoemNotice();
});

describe("NewPoemForm", () => {
  // implements FR-3 of add-poem-creation
  it("shows the fields in order with their labels, and the genre options «—», the genres, «Без жанра»", () => {
    renderForm();

    const controls = [titleInput(), textArea(), genreSelect(), illustrationInput(), submitButton()];
    for (const [index, control] of controls.slice(1).entries()) {
      expect(controls[index].compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(within(genreSelect()).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "—",
      "Лирика",
      "Сонет",
      "Без жанра",
    ]);
    expect(genreSelect()).toHaveDisplayValue("—");
    expect(screen.getByText("Выбрать иллюстрацию")).toBeInTheDocument();
    expect(submitButton()).toHaveTextContent("Добавить произведение");
  });

  // implements FR-3 of add-poem-creation
  it("offers exactly the poem toolbar, in order", () => {
    renderForm();

    const toolbar = screen.getByRole("button", { name: "Жирный" }).parentElement as HTMLElement;
    expect(within(toolbar).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Жирный",
      "Курсив",
      "Эпиграф",
      "Разделитель частей",
      "Отступ",
    ]);
  });

  // implements FR-3 of add-poem-creation
  it("previews a valid PNG with «Убрать иллюстрацию», and removing it clears the file and the preview", async () => {
    const user = renderForm();

    await user.upload(illustrationInput(), pngFile());
    const preview = await screen.findByRole("presentation");
    expect(preview).toHaveAttribute("src", PREVIEW_URL);
    // implements FR-7 of ui-polish-and-theme-switcher: the whole picture, never cropped
    expect(preview).toHaveClass("self-start", "w-auto", "max-w-full", "h-auto", "max-h-[80vh]", "object-contain");
    expect(preview).not.toHaveClass("object-cover");
    expect(screen.getByText("snow.png")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Убрать иллюстрацию" }));

    expect(screen.queryByRole("presentation")).toBeNull();
    expect(screen.queryByText("snow.png")).toBeNull();
    expect(screen.queryByRole("button", { name: "Убрать иллюстрацию" })).toBeNull();
    expect((illustrationInput() as HTMLInputElement).files).toHaveLength(0);
  });

  // implements FR-4 of add-poem-creation
  it("rejects a GIF named .png on pick, sends nothing while its error shows, and clears the error on «Убрать иллюстрацию»", async () => {
    const user = renderForm();
    await fillValid(user);

    await user.upload(illustrationInput(), new File([new Uint8Array(GIF_HEADER)], "fake.png", { type: "image/png" }));
    const error = await screen.findByText("Допустимы только изображения PNG или JPEG.");
    expect(screen.queryByRole("presentation")).toBeNull();
    expect(describedBy(illustrationInput())).toBe(error);

    await user.click(submitButton());
    expect(createPoemAction).not.toHaveBeenCalled();
    expect(illustrationInput()).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Убрать иллюстрацию" }));
    expect(screen.queryByText("Допустимы только изображения PNG или JPEG.")).toBeNull();
  });

  // implements FR-1 of deploy-preparation
  it("rejects a 4.5 MiB PNG on pick, sends nothing while its error shows, and clears the error on a valid pick", async () => {
    const user = renderForm();
    await fillValid(user);

    await user.upload(illustrationInput(), oversizedPngFile());
    const error = await screen.findByText(TOO_LARGE_MESSAGE);
    expect(screen.queryByRole("presentation")).toBeNull();
    expect(describedBy(illustrationInput())).toBe(error);
    expect(screen.getByRole("button", { name: "Убрать иллюстрацию" })).toBeInTheDocument();

    await user.click(submitButton());
    expect(createPoemAction).not.toHaveBeenCalled();

    await user.upload(illustrationInput(), pngFile());
    await screen.findByRole("presentation");
    expect(screen.queryByText(TOO_LARGE_MESSAGE)).toBeNull();
  });

  // implements FR-4, NFR-7 of add-poem-creation
  it("checks the chosen file again before sending, and sends nothing when it no longer passes", async () => {
    const user = renderForm();
    await fillValid(user);
    await user.upload(illustrationInput(), pngFile());
    await screen.findByRole("presentation");
    // The file changed on disk after the pick.
    vi.mocked(validateImageFile).mockResolvedValueOnce({ ok: false, error: "too-large" });

    await user.click(submitButton());

    const error = await screen.findByText(TOO_LARGE_MESSAGE);
    expect(describedBy(illustrationInput())).toBe(error);
    await waitFor(() => expect(illustrationInput()).toHaveFocus());
    expect(createPoemAction).not.toHaveBeenCalled();
  });

  // implements FR-4, NFR-7 of add-poem-creation
  it("shows «Обязательное поле.» under the title, text, and genre on an empty submit, sends nothing, and focuses the title", async () => {
    const user = renderForm();

    await user.click(submitButton());

    expect(createPoemAction).not.toHaveBeenCalled();
    for (const control of [titleInput(), textArea(), genreSelect()]) {
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(describedBy(control)).toHaveTextContent("Обязательное поле.");
    }
    expect(screen.getAllByText("Обязательное поле.")).toHaveLength(3);
    expect(titleInput()).toHaveFocus();
  });

  // implements FR-4 of add-poem-creation, FR-1 of long-title-overflow
  it("keeps all 61 characters of a long title and shows «Не более 60 символов.» under it", async () => {
    const user = renderForm();
    await fillValid(user);
    const longTitle = "а".repeat(61);
    await user.clear(titleInput());
    await user.paste(longTitle);

    await user.click(submitButton());

    expect(titleInput()).toHaveValue(longTitle);
    expect(describedBy(titleInput())).toHaveTextContent("Не более 60 символов.");
    expect(createPoemAction).not.toHaveBeenCalled();
  });

  // implements FR-3 of long-title-overflow
  it("counts the title trimmed, keeps a longer paste whole, and counts it in the error colour", async () => {
    const user = renderForm();
    await user.click(titleInput());
    await user.paste(` ${"а".repeat(45)} `);

    expect(screen.getByText("45 / 60")).toHaveClass("text-muted");

    const longTitle = "а".repeat(70);
    await user.clear(titleInput());
    await user.paste(longTitle);

    expect(titleInput()).toHaveValue(longTitle);
    expect(screen.getByText("70 / 60")).toHaveClass("text-danger");
  });

  // implements FR-4 of add-poem-creation
  it("counts the text the way the server does and flags it over 10000 in the danger colour", async () => {
    const user = renderForm();
    await fillValid(user);
    // Leading empty lines and trailing spaces don't count; `\r\n` counts once.
    fireEvent.change(textArea(), { target: { value: `\r\n${"а".repeat(9990)}${"\r\nб".repeat(5)}   ` } });
    expect(screen.getByText("10000 / 10000")).toHaveClass("text-muted");

    fireEvent.change(textArea(), { target: { value: "а".repeat(10001) } });
    expect(screen.getByText("10001 / 10000")).toHaveClass("text-danger");

    await user.click(submitButton());
    expect(screen.getByText("Не более 10000 символов.")).toBeInTheDocument();
    expect(textArea()).toHaveFocus();
    expect(createPoemAction).not.toHaveBeenCalled();
  });

  // implements NFR-7 of add-poem-creation
  it("switches an open «Просмотр» back to «Редактор» to focus an invalid text", async () => {
    const user = renderForm();
    await user.click(titleInput());
    await user.paste(TITLE);
    await user.selectOptions(genreSelect(), "lyric");
    await user.click(screen.getByRole("tab", { name: "Просмотр" }));

    await user.click(submitButton());

    expect(screen.getByRole("tab", { name: "Редактор" })).toHaveAttribute("aria-selected", "true");
    expect(textArea()).toBeVisible();
    expect(textArea()).toHaveFocus();
  });

  // implements FR-5 of add-poem-creation
  it("sends the drafts with the illustration, then stores the new id, clears the drafts, and opens the owner's poem page", async () => {
    vi.mocked(createPoemAction).mockResolvedValue(respond({ status: "created", poemId: POEM_ID }));
    const user = renderForm();
    await fillValid(user);
    const file = pngFile();
    await user.upload(illustrationInput(), file);
    await screen.findByRole("presentation");

    await user.click(submitButton());

    expect(createPoemAction).toHaveBeenCalledExactlyOnceWith({ title: TITLE, text: TEXT, genreId: "lyric", illustration: file });
    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(`/account/poems/${POEM_ID}`));
    expect(useCreatedPoemNotice.getState().notice).toEqual({ poemId: POEM_ID, kind: "created" });
    expect(titleInput()).toHaveValue("");
    expect(textArea()).toHaveValue("");
    expect(genreSelect()).toHaveDisplayValue("—");
    expect(screen.queryByRole("presentation")).toBeNull();
  });

  // implements FR-5 of add-poem-creation
  it("sends «Без жанра» without an illustration", async () => {
    vi.mocked(createPoemAction).mockResolvedValue(respond({ status: "created", poemId: POEM_ID }));
    const user = renderForm();
    await fillValid(user, ":none");

    await user.click(submitButton());

    expect(createPoemAction).toHaveBeenCalledExactlyOnceWith({ title: TITLE, text: TEXT, genreId: ":none", illustration: undefined });
  });

  // implements FR-5 of add-poem-creation
  it("sends once on a double click and reads «Добавление…» with the whole form disabled while sending", async () => {
    const answer = deferred<ActionResponse>();
    vi.mocked(createPoemAction).mockReturnValue(answer.promise);
    const user = renderForm();
    await fillValid(user);

    await user.dblClick(submitButton());

    expect(createPoemAction).toHaveBeenCalledTimes(1);
    expect(submitButton()).toHaveTextContent("Добавление…");
    expect(submitButton()).toBeDisabled();
    expect(titleInput()).toBeDisabled();
    expect(genreSelect()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Жирный" })).toBeDisabled();
    expect(submitButton().closest("fieldset")).toHaveClass("disabled:opacity-50");

    await act(async () => answer.resolve(respond({ status: "failed", failure: "unavailable" })));
    expect(submitButton()).toHaveTextContent("Добавить произведение");
    expect(submitButton()).toBeEnabled();
  });

  // implements FR-5, FR-6, NFR-7 of add-poem-creation
  it.each([
    ["unavailable", "Сохранение сейчас недоступно. Попробуйте позже."],
    ["unauthenticated", "Сессия истекла. Войдите снова."],
    ["too-many-poems", "Слишком много новых произведений. Попробуйте позже."],
    // implements FR-14 of admin-moderation
    ["restricted", "Ваш аккаунт заблокирован: изменения недоступны."],
  ] as const)("shows the %s failure above the submit button, keeps the drafts, and focuses the alert", async (failure, message) => {
    vi.mocked(createPoemAction).mockResolvedValue(respond({ status: "failed", failure }));
    const user = renderForm();
    await fillValid(user);

    await user.click(submitButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(message);
    expect(alert.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Focus moves once the transition ends and the fieldset is enabled again.
    await waitFor(() => expect(alert.parentElement).toHaveFocus());
    expect(titleInput()).toHaveValue(TITLE);
    expect(textArea()).toHaveValue(TEXT);
    expect(genreSelect()).toHaveDisplayValue("Лирика");
    expect(push).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-poem-creation
  it("shows the generic failure when the action returns no data, or the call itself fails", async () => {
    vi.mocked(createPoemAction).mockResolvedValueOnce({ serverError: "x" } as ActionResponse);
    const user = renderForm();
    await fillValid(user);

    await user.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Что-то пошло не так. Попробуйте ещё раз.");
    await waitFor(() => expect(submitButton()).toBeEnabled());

    vi.mocked(createPoemAction).mockRejectedValueOnce(new Error("network"));
    await user.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Что-то пошло не так. Попробуйте ещё раз.");
    expect(createPoemAction).toHaveBeenCalledTimes(2);
  });

  // implements FR-4, NFR-7 of add-poem-creation
  it("drops a genre the server reports as removed, resets the dropdown to «—», keeps the other drafts, and focuses it", async () => {
    vi.mocked(createPoemAction).mockResolvedValue(
      respond({ status: "invalid", fieldErrors: { genreId: "Этот жанр больше недоступен. Выберите другой." } }),
    );
    const user = renderForm();
    await fillValid(user, "sonnet");

    await user.click(submitButton());

    await waitFor(() => expect(genreSelect()).toHaveFocus());
    expect(describedBy(genreSelect())).toHaveTextContent("Этот жанр больше недоступен. Выберите другой.");
    expect(within(genreSelect()).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "—",
      "Лирика",
      "Без жанра",
    ]);
    expect(genreSelect()).toHaveDisplayValue("—");
    expect(titleInput()).toHaveValue(TITLE);
    expect(textArea()).toHaveValue(TEXT);
  });

  // implements FR-5 of add-poem-creation
  it("keeps errors while editing and hides them when the next submit starts", async () => {
    const answer = deferred<ActionResponse>();
    vi.mocked(createPoemAction).mockResolvedValueOnce(respond({ status: "failed", failure: "unavailable" }));
    const user = renderForm();
    await fillValid(user);
    await user.click(submitButton());
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await waitFor(() => expect(titleInput()).toBeEnabled());

    await user.type(titleInput(), "!");
    expect(screen.getByRole("alert")).toBeInTheDocument();

    vi.mocked(createPoemAction).mockReturnValueOnce(answer.promise);
    await user.click(submitButton());
    expect(screen.queryByRole("alert")).toBeNull();

    await act(async () => answer.resolve(respond({ status: "created", poemId: POEM_ID })));
  });
});

describe("NewPoemForm: connection", () => {
  // implements FR-11 of edit-poem
  it.each([
    ["offline", OFFLINE_TEXT],
    ["slow", SLOW_TEXT],
  ] as const)("while %s, shows the notice above the form and disables only the add button, until the connection is normal", async (status, text) => {
    setConnection(status);
    const user = userEvent.setup();
    const { rerender } = render(<NewPoemForm genres={GENRES} />);
    await fillValid(user);

    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent(text);
    expect(notice.compareDocumentPosition(titleInput()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(submitButton()).toBeDisabled();
    expect(titleInput()).toHaveValue(TITLE);
    await user.type(titleInput(), "!");
    expect(titleInput()).toHaveValue(`${TITLE}!`);
    await user.click(submitButton());
    fireEvent.submit(titleInput().closest("form") as HTMLFormElement);
    expect(createPoemAction).not.toHaveBeenCalled();

    setConnection("online");
    rerender(<NewPoemForm genres={GENRES} />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(submitButton()).toBeEnabled();
  });

  // implements FR-11 of edit-poem
  it("shows no alert for a call rejected after the connection dropped, and the unknown alert while online", async () => {
    const lost = deferred<ActionResponse>();
    vi.mocked(createPoemAction).mockReturnValueOnce(lost.promise).mockRejectedValueOnce(new Error("network"));
    const user = userEvent.setup();
    const { rerender } = render(<NewPoemForm genres={GENRES} />);
    await fillValid(user);
    await user.click(submitButton());

    setConnection("offline");
    rerender(<NewPoemForm genres={GENRES} />);
    await act(async () => lost.reject(new Error("network")));

    expect(screen.getByRole("status")).toHaveTextContent(OFFLINE_TEXT);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(titleInput()).toHaveValue(TITLE);
    expect(push).not.toHaveBeenCalled();

    setConnection("online");
    rerender(<NewPoemForm genres={GENRES} />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    await waitFor(() => expect(submitButton()).toBeEnabled());

    await user.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(UNKNOWN_TEXT);
  });

  // implements FR-11 of edit-poem: CR-07, only offline hides the alert; a slow connection is still a connection
  it("shows the unknown alert for a call rejected after the connection turned slow", async () => {
    const lost = deferred<ActionResponse>();
    vi.mocked(createPoemAction).mockReturnValueOnce(lost.promise);
    const user = userEvent.setup();
    const { rerender } = render(<NewPoemForm genres={GENRES} />);
    await fillValid(user);
    await user.click(submitButton());

    setConnection("slow");
    rerender(<NewPoemForm genres={GENRES} />);
    await act(async () => lost.reject(new Error("network")));

    expect(screen.getByRole("status")).toHaveTextContent(SLOW_TEXT);
    expect(await screen.findByRole("alert")).toHaveTextContent(UNKNOWN_TEXT);
  });

  // implements NFR-10 of edit-poem: CR-05, a rejected create call is logged by its error type, never the poem
  it("logs a rejected call by its error type only", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(createPoemAction).mockRejectedValue(new TypeError(`Failed to fetch ${TITLE}`));
    const user = renderForm();
    await fillValid(user);

    await user.click(submitButton());

    await screen.findByRole("alert");
    expect(log).toHaveBeenCalledExactlyOnceWith("[poem-management] create call rejected: TypeError");
    // implements FR-19 of pre-deploy-security-hardening
    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith(
      "[poem-management] create call rejected",
      expect.any(TypeError),
    );
  });
});
