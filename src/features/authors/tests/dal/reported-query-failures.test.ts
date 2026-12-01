// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { createSupabasePublicClient } from "@/shared/lib/supabase/public";

import { getPublicAuthor, listPublicAuthors } from "../../dal/public-authors";

import { createFakeSupabase, errorResponse, okResponse, type FakeSupabase } from "./fake-supabase";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));
vi.mock("@/shared/lib/supabase/public", () => ({ createSupabasePublicClient: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

let supabase: FakeSupabase;

beforeEach(() => {
  supabase = createFakeSupabase();
  vi.mocked(createSupabasePublicClient).mockReturnValue(supabase.client);
});

afterEach(() => {
  vi.clearAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: a public query's own answer, not only a throw
describe.each([
  ["the author list", () => listPublicAuthors(), [{ id: "not-a-uuid" }]],
  ["one author", () => getPublicAuthor(AUTHOR_ID), { id: "not-a-uuid" }],
])("%s", (_name, read, invalidData) => {
  it("sends a refused key once", async () => {
    supabase.queueQuery(errorResponse("PGRST301", 401));

    await read();

    expect(reportServerFailure).toHaveBeenCalledOnce();
  });

  it("sends an invalid row once", async () => {
    supabase.queueQuery(okResponse(invalidData));

    await read();

    expect(reportServerFailure).toHaveBeenCalledOnce();
  });
});
