// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { createSupabasePublicClient } from "@/shared/lib/supabase/public";

import { listPublicCollections } from "../../dal/public-collections";

import { createFakePublicClient, okResponse, type FakePublicClient } from "./fake-public-client";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));
vi.mock("@/shared/lib/supabase/public", () => ({ createSupabasePublicClient: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

let supabase: FakePublicClient;

beforeEach(() => {
  supabase = createFakePublicClient();
  vi.mocked(createSupabasePublicClient).mockReturnValue(supabase.client);
});

afterEach(() => {
  vi.clearAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: a row that fails its schema
describe.each([["the public collections read", () => listPublicCollections(AUTHOR_ID)]])("%s", (_name, read) => {
  it("sends an invalid row once", async () => {
    supabase.queueQuery("collections", okResponse([{ id: "not-a-uuid" }]));

    await read();

    expect(reportServerFailure).toHaveBeenCalledOnce();
  });
});
