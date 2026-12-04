// @vitest-environment node
import { describe, expect, it } from "vitest";

import { buildConsentRecord, parseConsentRecord } from "../../model/consent-record";
import { CONSENT_CHOICE, CONSENT_VERSION } from "../../model/cookie-consent.constants";

const DECIDED_AT = new Date("2026-12-04T10:20:30.400Z");
const VALID_RECORD = { version: CONSENT_VERSION, analytics: true, decidedAt: DECIDED_AT.toISOString() };

function parseObject(record: object) {
  const value = JSON.stringify(record);
  return parseConsentRecord(value);
}

// implements FR-2, NFR-1 of add-cookie-consent
describe("buildConsentRecord", () => {
  it.each([
    [CONSENT_CHOICE.all, true],
    [CONSENT_CHOICE.necessary, false],
  ])("records the choice %s with exactly the three fields", (choice, analytics) => {
    const record = buildConsentRecord(choice, DECIDED_AT);

    expect(record).toStrictEqual({ ...VALID_RECORD, analytics });
  });
});

// implements FR-3 of add-cookie-consent
describe("parseConsentRecord", () => {
  it("returns a well-formed current answer", () => {
    expect(parseObject(VALID_RECORD)).toStrictEqual(VALID_RECORD);
  });

  it.each([undefined, "", "abc", "{", "null", "[]", '"text"', "{}"])("treats the value %j as no answer", (value) => {
    expect(parseConsentRecord(value)).toBeNull();
  });

  it.each([
    ["an older version", { ...VALID_RECORD, version: CONSENT_VERSION - 1 }],
    ["a newer version", { ...VALID_RECORD, version: CONSENT_VERSION + 1 }],
    ["a version that is text", { ...VALID_RECORD, version: String(CONSENT_VERSION) }],
    ["a decision that is text", { ...VALID_RECORD, analytics: "true" }],
    ["a time that is not a date", { ...VALID_RECORD, decidedAt: "x" }],
    ["a date without a time", { ...VALID_RECORD, decidedAt: "2026-12-04" }],
    ["an impossible date", { ...VALID_RECORD, decidedAt: "2026-02-30T10:00:00Z" }],
    ["a missing field", { version: CONSENT_VERSION, analytics: true }],
    ["an extra field", { ...VALID_RECORD, userId: "1" }],
  ])("treats %s as no answer", (_case, record) => {
    expect(parseObject(record)).toBeNull();
  });
});
