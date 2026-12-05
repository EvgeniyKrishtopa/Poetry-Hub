import { Button, Dialog } from "@/shared/ui";

import { LEAVE_DIALOG_COPY } from "../../model/poem-management-messages";
import { LEAVE_DIALOG_REASON } from "../../model/poem-management.constants";

import type { LeaveBlockedDialogProps } from "./LeaveBlockedDialog.types";

// Right-aligned and wrapping at every width.
const SIGN_OUT_ACTIONS_CLASS = "flex flex-wrap justify-end gap-2";

/** The unsaved-changes dialog a blocked leave opens, in its link or sign-out form (edit-poem design D10). */
export function LeaveBlockedDialog({ ref, stayRef, reason, onStay, onLeave, onClose }: LeaveBlockedDialogProps) {
  const isSignOut = reason === LEAVE_DIALOG_REASON.signOut;
  const stayButton = (
    <Button ref={stayRef} onClick={onStay}>
      {LEAVE_DIALOG_COPY.stay}
    </Button>
  );

  return (
    <Dialog
      ref={ref}
      title={LEAVE_DIALOG_COPY.title}
      description={isSignOut ? LEAVE_DIALOG_COPY.signOutBody : LEAVE_DIALOG_COPY.linkBody}
      closeLabel={LEAVE_DIALOG_COPY.close}
      onClose={onClose}
    >
      {isSignOut ? (
        <div className={SIGN_OUT_ACTIONS_CLASS}>
          <Button variant="danger" onClick={onLeave}>
            {LEAVE_DIALOG_COPY.leave}
          </Button>
          {stayButton}
        </div>
      ) : (
        <div className="flex justify-end">{stayButton}</div>
      )}
    </Dialog>
  );
}
