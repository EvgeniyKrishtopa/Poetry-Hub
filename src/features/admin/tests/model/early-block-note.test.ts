import { describe, expect, it } from "vitest";

import { EARLY_BLOCK_COPY } from "../../model/admin-messages";
import { earlyBlockNoteOf, earlyBlockNoteText, hasWarningStep } from "../../model/early-block-note";
import { formatAdminDateTime } from "../../model/format-admin-date";

const WARNED_AT = "2026-11-17T15:40:00.000Z";
const DEADLINE = "2026-11-18T15:40:00.000Z";

describe("hasWarningStep", () => {
  // implements FR-9 of email-delivery-flag
  it.each([
    ["harmful-content", true, true],
    ["harmful-content", false, false],
    ["malicious-activity", true, false],
  ] as const)("for %s with email delivery %s is %s", (ground, isEmailDeliveryEnabled, expected) => {
    expect(hasWarningStep(ground, isEmailDeliveryEnabled)).toBe(expected);
  });
});

describe("earlyBlockNoteOf", () => {
  // implements FR-8 of admin-violations-feedback
  it("says no warning was sent for a harmful-content case still waiting", () => {
    expect(earlyBlockNoteOf("harmful-content", "waiting", null, true)).toEqual({ kind: "not-warned" });
  });

  // implements FR-11 of email-delivery-flag
  it("has no note for an unwarned case when no warning can be sent", () => {
    expect(earlyBlockNoteOf("harmful-content", "waiting", null, false)).toBeNull();
  });

  // implements FR-8 of admin-violations-feedback, FR-11 of email-delivery-flag
  it.each([true, false])("carries the deadline while the period runs, with email delivery %s", (isEnabled) => {
    expect(earlyBlockNoteOf("harmful-content", "warned", WARNED_AT, isEnabled)).toEqual({
      kind: "deadline-open",
      deadlineIso: DEADLINE,
    });
  });

  // implements FR-8 of admin-violations-feedback
  it("has no note once the deadline passed", () => {
    expect(earlyBlockNoteOf("harmful-content", "deadline-passed", WARNED_AT, true)).toBeNull();
  });

  // implements FR-8 of admin-violations-feedback
  it.each(["waiting", "warned", "deadline-passed"] as const)(
    "has no note for malicious activity, which has no warning step (%s)",
    (status) => {
      const warnedAt = status === "waiting" ? null : WARNED_AT;

      expect(earlyBlockNoteOf("malicious-activity", status, warnedAt, true)).toBeNull();
    },
  );
});

describe("earlyBlockNoteText", () => {
  // implements FR-8 of admin-violations-feedback
  it("is the no-warning line for an unwarned case", () => {
    expect(earlyBlockNoteText({ kind: "not-warned" })).toBe(EARLY_BLOCK_COPY.notWarned);
  });

  // implements FR-8 of admin-violations-feedback
  it("names the deadline in UTC for a case whose period is running", () => {
    const text = earlyBlockNoteText({ kind: "deadline-open", deadlineIso: DEADLINE });

    expect(text).toBe(EARLY_BLOCK_COPY.deadlineOpen(formatAdminDateTime(DEADLINE)));
    expect(text).toContain("UTC");
  });
});
