import Link from "next/link";

import { SIGN_IN_PATH } from "@/shared/config/account-paths";
import { SESSION_STATE } from "@/shared/config/constants";

import { AccountLink } from "../AccountLink/AccountLink";
import { HeaderAuthPlaceholder } from "../HeaderAuthPlaceholder/HeaderAuthPlaceholder";
import { SignOutButton } from "../SignOutButton/SignOutButton";

import type { AuthStatusProps } from "./AuthStatus.types";

/**
 * The header's session part. The layout reads the session on the server and passes only its state
 * (design D2, D3). When the session can't be checked, neither link is shown: the page explains the
 * outage (add-author-profiles FR-20).
 */
// implements NFR-4 of add-supabase-auth: token utilities only, no color literals
export function AuthStatus({ session, adminLink }: AuthStatusProps) {
  if (session === SESSION_STATE.unknown) return <HeaderAuthPlaceholder />;

  if (session === SESSION_STATE.signedIn) {
    return (
      // A fragment: each item is a direct child of the header's `nav`, which sizes and lays them out.
      <>
        <AccountLink />
        {adminLink}
        <SignOutButton />
      </>
    );
  }

  return (
    <Link href={SIGN_IN_PATH} className="font-medium text-foreground hover:text-accent">
      Войти
    </Link>
  );
}
