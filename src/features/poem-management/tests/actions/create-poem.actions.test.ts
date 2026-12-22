// @vitest-environment node
import { updateTag } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionState } from "@/features/auth";
import { getOwnPublicAuthor } from "@/features/authors";
import { listPoemGenres } from "@/features/poems";
import { IMAGE_MAX_BYTES } from "@/shared/lib/image-file/image-file.constants";
import { reencodeImage } from "@/shared/lib/image-file/reencode-image";

import { createPoemAction } from "../../actions/create-poem.actions";
import { checkCanCreatePoem, createOwnPoem } from "../../dal/poem-writes";
import { CREATE_POEM_FAILURE_MESSAGES, POEM_FIELD_ERRORS } from "../../model/poem-management-messages";
import { NO_GENRE } from "../../model/poem-management.constants";

vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/features/auth", () => ({ getSessionState: vi.fn() }));
vi.mock("@/features/authors", () => ({ getOwnPublicAuthor: vi.fn() }));
vi.mock("@/features/poems", () => ({
  listPoemGenres: vi.fn(),
}));
vi.mock("../../dal/poem-writes", () => ({ checkCanCreatePoem: vi.fn(), createOwnPoem: vi.fn() }));
// The re-encode itself is tested on real images in shared/lib/image-file; here only what the action does with it.
vi.mock("@/shared/lib/image-file/reencode-image", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/image-file/reencode-image")>()),
  reencodeImage: vi.fn(),
}));

const USER_ID = "2b3c4d5e-6f70-4a1b-9c2d-3e4f5a6b7c8d";
const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const POEM_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
const GENRE_ID = "lyric";
const TITLE = "Первый снег";
const TEXT = "строка один\nстрока два";

const PNG_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const GIF_BYTES = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0];
const CLEAN_BYTES = Buffer.from("re-encoded");
const CLEAN_SIZE = { width: 800, height: 1200 };

function file(bytes: readonly number[] | Uint8Array, name: string, type: string): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

/** A PNG of the given size: its signature, then zero bytes. */
function pngOfSize(size: number): File {
  const bytes = new Uint8Array(size);
  bytes.set(PNG_BYTES);
  return file(bytes, "big.png", "image/png");
}

const VALID = { title: `  ${TITLE}  `, text: TEXT, genreId: GENRE_ID };

/** Nothing past the given step ran: no write, no tag expiry. */
function expectNothingWritten(): void {
  expect(createOwnPoem).not.toHaveBeenCalled();
  expect(updateTag).not.toHaveBeenCalled();
}

describe("createPoemAction", () => {
  beforeEach(() => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "signed-in", userId: USER_ID, aal: "aal1", amr: [] });
    vi.mocked(checkCanCreatePoem).mockResolvedValue({ ok: true, status: "allowed" });
    vi.mocked(getOwnPublicAuthor).mockResolvedValue({ ok: true, status: "public", authorId: AUTHOR_ID });
    vi.mocked(listPoemGenres).mockResolvedValue({ ok: true, genres: [{ id: GENRE_ID, name: "Лирика" }] });
    vi.mocked(createOwnPoem).mockResolvedValue({ ok: true, poemId: POEM_ID });
    vi.mocked(reencodeImage).mockResolvedValue({ ok: true, body: CLEAN_BYTES, ...CLEAN_SIZE });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  // implements FR-5, FR-12 of add-poem-creation
  // implements FR-1 of drag-and-drop-ordering: the database puts a new poem first; the RPC call and its answer are
  // unchanged.
  it("creates the trimmed poem, expires the author's poems tag once, and returns the id", async () => {
    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "created", poemId: POEM_ID });
    expect(createOwnPoem).toHaveBeenCalledExactlyOnceWith({
      authorId: AUTHOR_ID,
      title: TITLE,
      text: TEXT,
      genreId: GENRE_ID,
      illustration: null,
    });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(`author-works:${AUTHOR_ID}`);
  });

  // implements FR-5 of add-poem-creation
  it("stores «Без жанра» as no genre without reading the genre list", async () => {
    await createPoemAction({ ...VALID, genreId: NO_GENRE });

    expect(listPoemGenres).not.toHaveBeenCalled();
    expect(createOwnPoem).toHaveBeenCalledWith(expect.objectContaining({ genreId: null }));
  });

  // implements FR-5 of add-poem-creation
  // implements FR-10 of pre-deploy-security-hardening
  // implements FR-3 of web-vitals-and-search-visibility
  it("passes the re-encoded illustration with its sniffed type and size", async () => {
    const illustration = file(PNG_BYTES, "picture.jpg", "image/jpeg");

    await createPoemAction({ ...VALID, illustration });

    expect(reencodeImage).toHaveBeenCalledExactlyOnceWith(expect.any(File), "png");
    expect(createOwnPoem).toHaveBeenCalledWith(
      expect.objectContaining({ illustration: { body: CLEAN_BYTES, type: "png", ...CLEAN_SIZE } }),
    );
  });

  // implements FR-10 of pre-deploy-security-hardening
  it.each([
    ["undecodable", POEM_FIELD_ERRORS.illustrationUnsupportedType],
    ["too-many-pixels", POEM_FIELD_ERRORS.illustrationUnsupportedType],
    ["output-too-large", POEM_FIELD_ERRORS.illustrationTooLarge],
  ] as const)("stores nothing when the re-encode answers %s", async (reason, message) => {
    vi.mocked(reencodeImage).mockResolvedValue({ ok: false, reason });

    const result = await createPoemAction({ ...VALID, illustration: file(PNG_BYTES, "a.png", "image/png") });

    expect(result.data).toEqual({ status: "invalid", fieldErrors: { illustration: message } });
    expectNothingWritten();
  });

  it("treats an empty file as no illustration", async () => {
    await createPoemAction({ ...VALID, illustration: file([], "", "application/octet-stream") });

    expect(createOwnPoem).toHaveBeenCalledWith(expect.objectContaining({ illustration: null }));
  });

  // implements FR-4, FR-5 of add-poem-creation
  it("returns field errors in its own result for invalid input, with no session check or RPC call", async () => {
    const result = await createPoemAction({ title: "   ", text: "", genreId: "" });

    expect(result.validationErrors).toBeUndefined();
    expect(result.data).toEqual({
      status: "invalid",
      fieldErrors: {
        title: POEM_FIELD_ERRORS.required,
        text: POEM_FIELD_ERRORS.required,
        genreId: POEM_FIELD_ERRORS.required,
      },
    });
    expect(getSessionState).not.toHaveBeenCalled();
    expect(checkCanCreatePoem).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  // A request the form never sends: wrong types get next-safe-action's validationErrors, which the form
  // shows as the generic failure (design D7).
  it.each([
    ["a title that is not a string", { ...VALID, title: 1 }],
    ["an illustration that is not a file", { ...VALID, illustration: "picture.png" }],
  ])("rejects %s through validationErrors, before any check runs", async (_case, malformed) => {
    const result = await createPoemAction(malformed as never);

    expect(result.data).toBeUndefined();
    expect(result.validationErrors).toBeDefined();
    expect(getSessionState).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  // implements FR-5 of add-poem-creation
  it("returns unauthenticated when there is no session", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "signed-out" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unauthenticated" });
    expect(checkCanCreatePoem).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  it("returns unavailable when the session can't be checked", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "unknown" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unavailable" });
    expectNothingWritten();
  });

  // implements FR-6 of add-poem-creation
  it("stops over the limit before reading the profile, calling Contentful, or uploading", async () => {
    vi.mocked(checkCanCreatePoem).mockResolvedValue({ ok: true, status: "over-limit" });

    const result = await createPoemAction({ ...VALID, illustration: file(PNG_BYTES, "a.png", "image/png") });

    expect(result.data).toEqual({ status: "failed", failure: "too-many-poems" });
    expect(getOwnPublicAuthor).not.toHaveBeenCalled();
    expect(listPoemGenres).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  it("returns unknown when the limit check finds the profile not public", async () => {
    vi.mocked(checkCanCreatePoem).mockResolvedValue({ ok: true, status: "not-public" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unknown" });
    expectNothingWritten();
  });

  it("passes a failed limit check through", async () => {
    vi.mocked(checkCanCreatePoem).mockResolvedValue({ ok: false, failure: "unavailable" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unavailable" });
    expectNothingWritten();
  });

  // implements FR-13, FR-14 of admin-moderation
  it("returns restricted for a blocked account before any profile read or upload", async () => {
    vi.mocked(checkCanCreatePoem).mockResolvedValue({ ok: false, failure: "restricted" });

    const result = await createPoemAction({ ...VALID, illustration: file(PNG_BYTES, "a.png", "image/png") });

    expect(result.data).toEqual({ status: "failed", failure: "restricted" });
    expect(getOwnPublicAuthor).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  it("passes a failed profile read through", async () => {
    vi.mocked(getOwnPublicAuthor).mockResolvedValue({ ok: false, failure: "unauthenticated" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unauthenticated" });
    expectNothingWritten();
  });

  it("returns unknown when the profile read finds it not public", async () => {
    vi.mocked(getOwnPublicAuthor).mockResolvedValue({ ok: true, status: "not-public" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unknown" });
    expectNothingWritten();
  });

  // implements FR-4 of add-poem-creation
  it("returns the genre field error for a genre no longer in the list", async () => {
    const result = await createPoemAction({ ...VALID, genreId: "sonnet" });

    expect(result.data).toEqual({
      status: "invalid",
      fieldErrors: { genreId: POEM_FIELD_ERRORS.genreUnavailable },
    });
    expectNothingWritten();
  });

  it("returns unavailable when the genre list can't be read", async () => {
    vi.mocked(listPoemGenres).mockResolvedValue({ ok: false, reason: "unavailable" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unavailable" });
    expectNothingWritten();
  });

  // implements FR-4 of add-poem-creation
  // implements FR-1 of deploy-preparation
  it.each([
    ["a file of another type", file(GIF_BYTES, "renamed.png", "image/png"), POEM_FIELD_ERRORS.illustrationUnsupportedType],
    ["a file one byte over the limit", pngOfSize(IMAGE_MAX_BYTES + 1), POEM_FIELD_ERRORS.illustrationTooLarge],
  ])("returns the illustration field error for %s, with no upload", async (_case, illustration, message) => {
    const result = await createPoemAction({ ...VALID, illustration });

    expect(result.data).toEqual({ status: "invalid", fieldErrors: { illustration: message } });
    expectNothingWritten();
  });

  // implements FR-6 of add-poem-creation
  it("returns too-many-poems when the database's own check catches a race", async () => {
    vi.mocked(createOwnPoem).mockResolvedValue({ ok: false, failure: "too-many-poems" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "too-many-poems" });
    expect(updateTag).not.toHaveBeenCalled();
  });

  // implements FR-12 of add-poem-creation
  it("expires no tag when the write fails", async () => {
    vi.mocked(createOwnPoem).mockResolvedValue({ ok: false, failure: "unavailable" });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "failed", failure: "unavailable" });
    expect(updateTag).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-poem-creation
  it("still reports a stored poem as created when expiring the tag throws, and logs only the error class", async () => {
    vi.mocked(updateTag).mockImplementationOnce(() => {
      throw new TypeError(`tag author-works:${AUTHOR_ID}`);
    });

    const result = await createPoemAction(VALID);

    expect(result.data).toEqual({ status: "created", poemId: POEM_ID });
    expect(console.error).toHaveBeenCalledExactlyOnceWith("[poem-management] expire author works tag failed: TypeError");
  });

  // implements NFR-10 of add-poem-creation
  it("masks an unexpected throw and logs none of the poem, the user, the author, or the poem id", async () => {
    vi.mocked(listPoemGenres).mockRejectedValue(new Error(`${TITLE} ${TEXT} ${USER_ID} ${AUTHOR_ID} ${POEM_ID}`));

    const result = await createPoemAction(VALID);

    expect(result.data).toBeUndefined();
    expect(result.serverError).toBe(CREATE_POEM_FAILURE_MESSAGES.unknown);
    expect(console.error).toHaveBeenCalledWith("[poem-management] action failed: Error");
    const logged = vi.mocked(console.error).mock.calls.flat().map(String).join("\n");
    for (const secret of [TITLE, TEXT, USER_ID, AUTHOR_ID, POEM_ID]) expect(logged).not.toContain(secret);
    expectNothingWritten();
  });

  it("ignores any author id in the input", async () => {
    await createPoemAction({ ...VALID, authorId: "someone-else" } as never);

    expect(createOwnPoem).toHaveBeenCalledWith(expect.objectContaining({ authorId: AUTHOR_ID }));
  });
});
