"use client";

import { CONTENT_LANG } from "@/shared/config/constants";
import { Alert, Button, ConnectionNotice } from "@/shared/ui";

import { useAddToHome } from "../../hooks/use-add-to-home";
import { ADD_TO_HOME_COPY } from "../../model/admin-messages";
import { describeAddToHomeResult } from "../../model/home-entry-notices";

import type { AddToHomeButtonProps } from "./AddToHomeButton.types";

/** Pulls the button out by its side padding (16 px) when its wrapper is the first one in a row. */
const FIRST_IN_ROW_CLASS = "first:[&>button]:-ml-4";

/** The button and its result line, shared by the poem and the author page (FR-8); offline it is disabled. */
export function AddToHomeButton({ id, kind }: AddToHomeButtonProps) {
  const { isPending, result, add, connectionStatus, isOnline } = useAddToHome(kind, id);
  const notice = result === null ? null : describeAddToHomeResult(result, kind);
  // On the author page it starts its own line. On the poem page it ends a row of moderation buttons: below 50em that
  // row is a column, where `stacked` pulls it; from 50em up only its position does, since it is alone in the row on
  // the admin's own poem.
  const edge = kind === "author" ? "start" : "stacked";
  const rowClass = kind === "poem" ? FIRST_IN_ROW_CLASS : "";

  return (
    <div lang={CONTENT_LANG} className={`flex flex-col items-start gap-3 ${rowClass}`}>
      <ConnectionNotice status={connectionStatus} />
      {notice !== null && <Alert tone={notice.tone}>{notice.text}</Alert>}
      <Button variant="ghost" edge={edge} disabled={isPending || !isOnline} aria-busy={isPending} onClick={add}>
        {ADD_TO_HOME_COPY.button}
      </Button>
    </div>
  );
}
