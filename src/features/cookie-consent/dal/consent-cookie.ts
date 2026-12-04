import "server-only";

import type { ConsentRecord } from "../model/consent-record";

/** The only module that reads or writes the consent cookie. */
export async function readConsent(): Promise<ConsentRecord | null> {
  throw new Error("not implemented");
}

export async function writeConsent(record: ConsentRecord): Promise<void> {
  void record;
  throw new Error("not implemented");
}

export async function removeConsent(): Promise<void> {
  throw new Error("not implemented");
}
