import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { requireSession } from "@/features/auth";
import { ADMIN_VERIFY_PATH } from "@/shared/config/account-paths";
import { isEmailDeliveryEnabled } from "@/shared/lib/email";
import { SessionUnavailableAlert } from "@/shared/ui";

import { readAdminAccess } from "../../dal/admin-access";
import { ADMIN_LIST_COPY } from "../../model/admin-messages";
import { readListQuery } from "../../model/list-query";
import { AdminListSkeleton } from "../../components/AdminListSkeleton/AdminListSkeleton";
import { AdminUserList } from "../../components/AdminUserList/AdminUserList";
import { ViolationDndArea } from "../../components/ViolationDndArea/ViolationDndArea";

import type { UserModerationPageContentProps } from "./UserModerationPageContent.types";

/**
 * The `/admin` gate, then the page: signed out goes to `/login`, an unreadable session or admin check shows the
 * outage state, a non-admin gets the not-found screen (design D9, FR-2). The title and the review-list area appear
 * only after the gate, so a non-admin never sees them.
 */
export async function UserModerationPageContent({ query }: UserModerationPageContentProps) {
  const session = await requireSession();
  const access = await readAdminAccess(session);
  if (access === "unavailable") return <SessionUnavailableAlert />;
  if (access === "not-admin") notFound();
  if (access === "needs-second-factor") redirect(ADMIN_VERIFY_PATH);

  const rawQuery = await query;
  const listQuery = readListQuery(rawQuery);
  const canSendEmail = isEmailDeliveryEnabled();
  return (
    <>
      <h1 className="text-page-title font-bold tracking-tight">{ADMIN_LIST_COPY.title}</h1>
      <ViolationDndArea isEmailDeliveryEnabled={canSendEmail}>
        <Suspense fallback={<AdminListSkeleton />}>
          <AdminUserList query={listQuery} />
        </Suspense>
      </ViolationDndArea>
    </>
  );
}
