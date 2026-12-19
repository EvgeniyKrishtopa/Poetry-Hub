import { EARLY_BLOCK_COPY } from "./admin-messages";
import { deriveCaseDeadline } from "./case-status";
import { formatAdminDateTime } from "./format-admin-date";
import { CASE_STATUS, VIOLATION_GROUND } from "./violation.constants";
import type { CaseStatus, ViolationGround } from "./violation.types";

/** Why a block or a ban asks first: no warning was sent, or its deadline has not passed (design D6). */
export type EarlyBlockNote =
  { readonly kind: "not-warned" } | { readonly kind: "deadline-open"; readonly deadlineIso: string };

/** The warning is a letter, so only `harmful-content` has that step, and only while letters can be sent. */
export function hasWarningStep(ground: ViolationGround, isEmailDeliveryEnabled: boolean): boolean {
  return isEmailDeliveryEnabled && ground === VIOLATION_GROUND.harmfulContent;
}

/**
 * The note an early block or ban carries, or `null` when the restriction is not early: a `malicious-activity` case
 * has no warning step, and a `harmful-content` case whose deadline passed has had its reminder (FR-8). A missing
 * warning is worth asking about only when one can be sent; an open deadline always is. `warnedAt` is set whenever
 * the status is not `waiting`.
 */
export function earlyBlockNoteOf(
  ground: ViolationGround,
  status: CaseStatus,
  warnedAt: string | null,
  isEmailDeliveryEnabled: boolean,
): EarlyBlockNote | null {
  if (ground !== VIOLATION_GROUND.harmfulContent) return null;
  if (status === CASE_STATUS.waiting) {
    return hasWarningStep(ground, isEmailDeliveryEnabled) ? { kind: "not-warned" } : null;
  }
  if (status === CASE_STATUS.warned && warnedAt !== null) {
    return { kind: "deadline-open", deadlineIso: deriveCaseDeadline(warnedAt) };
  }
  return null;
}

/** The line under the dialog's description, the same for the block and the ban confirmation. */
export function earlyBlockNoteText(note: EarlyBlockNote): string {
  if (note.kind === "not-warned") return EARLY_BLOCK_COPY.notWarned;
  return EARLY_BLOCK_COPY.deadlineOpen(formatAdminDateTime(note.deadlineIso));
}
