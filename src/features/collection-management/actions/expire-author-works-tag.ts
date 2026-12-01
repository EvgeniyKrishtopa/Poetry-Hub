import "server-only";

import { updateTag } from "next/cache";

import { authorWorksTag } from "@/shared/config/cache-tags";
import { reportServerFailure } from "@/shared/lib/error-reporting";

/**
 * Expires the author's public works tag after a write that already happened; a failure is only logged, never turned
 * into a failed write (public-collections D4). The feature's own copy of poem-management's helper: the two features
 * don't import each other. Callable only while a Server Action runs (`updateTag`'s own rule).
 */
export function expireAuthorWorksTag(authorId: string): void {
  try {
    updateTag(authorWorksTag(authorId));
  } catch (error) {
    reportServerFailure(
      `[collection-management] expire author works tag failed: ${error instanceof Error ? error.name : typeof error}`,
    );
  }
}
