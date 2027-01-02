"use client";

import { useEffect, useId, useRef, useState } from "react";

import { CONNECTION_STATUS } from "@/shared/lib/network/network.constants";
import { Alert, Button, ConnectionNotice, Dialog } from "@/shared/ui";

import { ADMIN_HOME_PAGE_COPY, REPLACE_HOME_ENTRY_COPY } from "../../model/admin-messages";
import { homeFailureText } from "../../model/home-entry-notices";
import { CHOICE_CARD_CLASS } from "../GroundChoiceDialog/choice-card-class";
import { NOT_SHOWN_PILL_CLASS } from "../HomeEntryRow/not-shown-pill-class";

import type { ReplaceHomeEntryDialogProps } from "./ReplaceHomeEntryDialog.types";

/** The choice of which entry of a full home list gives up its place; nothing is picked at first. */
export function ReplaceHomeEntryDialog({
  dialogRef,
  kind,
  entries,
  isPending,
  connectionStatus,
  failure,
  onConfirm,
  onClose,
}: ReplaceHomeEntryDialogProps) {
  const groupName = useId();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const failureRef = useRef<HTMLDivElement>(null);
  const isOnline = connectionStatus === CONNECTION_STATUS.online;

  // The button that had focus is disabled while the call runs, so the reason it failed takes focus.
  useEffect(() => {
    if (failure !== null) failureRef.current?.focus();
  }, [failure]);

  function createChangeHandler(id: string) {
    return function handleChange() {
      setPickedId(id);
    };
  }

  // Closing by any means starts the next opening with nothing picked.
  function handleClose() {
    setPickedId(null);
    onClose();
  }

  function handleConfirm() {
    if (pickedId !== null) onConfirm(pickedId);
  }

  return (
    <Dialog
      ref={dialogRef}
      title={REPLACE_HOME_ENTRY_COPY.title[kind]}
      description={REPLACE_HOME_ENTRY_COPY.description[kind]}
      closeLabel={REPLACE_HOME_ENTRY_COPY.close}
      closable={!isPending}
      onClose={handleClose}
    >
      <fieldset disabled={isPending} className="flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="sr-only">{REPLACE_HOME_ENTRY_COPY.groupLabel[kind]}</legend>
        {entries.map((entry) => {
          const labelId = `${groupName}-${entry.id}-label`;
          const detailsId = `${groupName}-${entry.id}-details`;
          // An author who erased both names has an empty label, and a poem of theirs has no author name.
          const label = entry.label === "" ? REPLACE_HOME_ENTRY_COPY.noName : entry.label;
          const poemAuthor = entry.authorName ?? REPLACE_HOME_ENTRY_COPY.noName;
          return (
            <label key={entry.id} className={CHOICE_CARD_CLASS}>
              <input
                type="radio"
                name={groupName}
                value={entry.id}
                checked={pickedId === entry.id}
                onChange={createChangeHandler(entry.id)}
                aria-labelledby={labelId}
                aria-describedby={detailsId}
                className="mt-0.5 size-4 accent-accent"
              />
              <span className="min-w-0 wrap-anywhere">
                <span id={labelId} className="block text-sm font-medium">
                  {label}
                </span>
                <span id={detailsId} className="flex flex-col items-start gap-1">
                  {entry.kind === "poem" && <span className="text-sm text-muted">{poemAuthor}</span>}
                  {/* Keeps the name and the mark apart in the radio's description. */}{" "}
                  {!entry.shown && <span className={NOT_SHOWN_PILL_CLASS}>{ADMIN_HOME_PAGE_COPY.notShown}</span>}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <ConnectionNotice status={connectionStatus} />
      {failure !== null && (
        // Focusable by script only.
        <div ref={failureRef} tabIndex={-1}>
          <Alert tone="danger">{homeFailureText(failure)}</Alert>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={isPending} onClick={() => dialogRef.current?.close()}>
          {REPLACE_HOME_ENTRY_COPY.cancel}
        </Button>
        <Button disabled={pickedId === null || isPending || !isOnline} aria-busy={isPending} onClick={handleConfirm}>
          {REPLACE_HOME_ENTRY_COPY.confirm}
        </Button>
      </div>
    </Dialog>
  );
}
