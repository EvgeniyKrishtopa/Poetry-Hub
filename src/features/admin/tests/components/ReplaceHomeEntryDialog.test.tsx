import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { stubModalDialog } from "@/shared/ui/tests/stub-modal-dialog";
import { CONNECTION_NOTICE_MESSAGES } from "@/shared/ui/ui-messages";

import { ReplaceHomeEntryDialog } from "../../components/ReplaceHomeEntryDialog/ReplaceHomeEntryDialog";
import type { ReplaceHomeEntryDialogProps } from "../../components/ReplaceHomeEntryDialog/ReplaceHomeEntryDialog.types";
import { ADD_TO_HOME_COPY, ADMIN_HOME_PAGE_COPY, REPLACE_HOME_ENTRY_COPY } from "../../model/admin-messages";
import { chosenAuthors, chosenPoems } from "../support/home-entries";

stubModalDialog();
afterEach(() => vi.clearAllMocks());

const onConfirm = vi.fn();
const onClose = vi.fn();

type Overrides = Partial<Omit<ReplaceHomeEntryDialogProps, "dialogRef">>;

function Host(overrides: Overrides) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button onClick={() => ref.current?.showModal()}>open</button>
      <ReplaceHomeEntryDialog
        dialogRef={ref}
        kind="poem"
        entries={chosenPoems}
        isPending={false}
        connectionStatus="online"
        failure={null}
        onConfirm={onConfirm}
        onClose={onClose}
        {...overrides}
      />
    </>
  );
}

async function renderOpen(overrides: Overrides = {}) {
  const view = render(<Host {...overrides} />);
  await userEvent.click(screen.getByRole("button", { name: "open" }));
  return {
    dialog: screen.getByRole("dialog"),
    update: (next: Overrides) => view.rerender(<Host {...overrides} {...next} />),
  };
}

const radio = (name: string) => screen.getByRole("radio", { name });
const confirmButton = () => screen.getByRole("button", { name: REPLACE_HOME_ENTRY_COPY.confirm });

describe("ReplaceHomeEntryDialog", () => {
  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["poem", chosenPoems],
    ["author", chosenAuthors],
  ] as const)("names the choice for a %s and lists the chosen entries in their order", async (kind, entries) => {
    const { dialog } = await renderOpen({ kind, entries });

    expect(dialog).toHaveAccessibleName(REPLACE_HOME_ENTRY_COPY.title[kind]);
    expect(within(dialog).getByText(REPLACE_HOME_ENTRY_COPY.description[kind])).toBeInTheDocument();
    const group = within(dialog).getByRole("group", { name: REPLACE_HOME_ENTRY_COPY.groupLabel[kind] });
    const options = within(group).getAllByRole("radio");
    expect(options).toHaveLength(entries.length);
    options.forEach((option, index) => expect(option).toHaveAccessibleName(entries[index].label));
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("describes a poem by its author, and an author by nothing", async () => {
    const { update } = await renderOpen();
    expect(radio("Осенний сад")).toHaveAccessibleDescription("Ольга Северина");

    update({ kind: "author", entries: chosenAuthors });

    expect(radio("Ольга Северина")).toHaveAccessibleDescription("");
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("has nothing picked at first, and can't replace until an entry is", async () => {
    await renderOpen();
    for (const option of screen.getAllByRole("radio")) expect(option).not.toBeChecked();
    expect(confirmButton()).toBeDisabled();

    await userEvent.click(radio("Ночной вокзал"));
    await userEvent.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(chosenPoems[1].id);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("marks an entry the home page does not show, which can be picked too", async () => {
    const [first, ...others] = chosenPoems;
    await renderOpen({ entries: [{ ...first, shown: false }, ...others] });

    expect(radio(first.label)).toHaveAccessibleDescription(`${first.authorName} ${ADMIN_HOME_PAGE_COPY.notShown}`);
    expect(screen.getAllByText(ADMIN_HOME_PAGE_COPY.notShown)).toHaveLength(1);

    await userEvent.click(screen.getByText(ADMIN_HOME_PAGE_COPY.notShown));
    await userEvent.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(first.id);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("names an author who has erased both names", async () => {
    await renderOpen({ kind: "author", entries: [{ ...chosenAuthors[0], label: "", shown: false }] });

    expect(radio(REPLACE_HOME_ENTRY_COPY.noName)).toHaveAccessibleDescription(ADMIN_HOME_PAGE_COPY.notShown);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("names the author of a poem the same way when they have no name", async () => {
    await renderOpen({ entries: [{ ...chosenPoems[0], authorName: null, shown: false }] });

    expect(radio("Осенний сад")).toHaveAccessibleDescription(
      `${REPLACE_HOME_ENTRY_COPY.noName} ${ADMIN_HOME_PAGE_COPY.notShown}`,
    );
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("can't be closed, changed or confirmed again while the call runs", async () => {
    const { dialog, update } = await renderOpen();
    await userEvent.click(radio("Ночной вокзал"));

    update({ isPending: true });

    for (const option of screen.getAllByRole("radio")) expect(option).toBeDisabled();
    for (const button of within(dialog).getAllByRole("button")) expect(button).toBeDisabled();
    expect(confirmButton()).toHaveAttribute("aria-busy", "true");
    expect(radio("Ночной вокзал")).toBeChecked();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each(["offline", "slow"] as const)("on a connection that is %s says why it can't replace, and can be cancelled", async (status) => {
    const { dialog, update } = await renderOpen();
    await userEvent.click(radio("Ночной вокзал"));

    update({ connectionStatus: status });

    expect(within(dialog).getByText(CONNECTION_NOTICE_MESSAGES[status])).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: REPLACE_HOME_ENTRY_COPY.cancel })).toBeEnabled();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["unavailable", ADD_TO_HOME_COPY.failed],
    ["unauthenticated", ADD_TO_HOME_COPY.unauthenticated],
    ["forbidden", ADD_TO_HOME_COPY.forbidden],
  ] as const)("shows a call that ended as %s with focus on the reason, and keeps the pick", async (failure, text) => {
    const { dialog, update } = await renderOpen();
    await userEvent.click(radio("Ночной вокзал"));
    update({ isPending: true });

    update({ isPending: false, failure });

    const alert = within(dialog).getByRole("alert");
    expect(alert).toHaveTextContent(text);
    expect(alert.parentElement).toHaveFocus();
    expect(radio("Ночной вокзал")).toBeChecked();
    expect(confirmButton()).toBeEnabled();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("writes nothing when cancelled, and starts the next opening with nothing picked", async () => {
    const { dialog } = await renderOpen();
    await userEvent.click(radio("Ночной вокзал"));

    await userEvent.click(within(dialog).getByRole("button", { name: REPLACE_HOME_ENTRY_COPY.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "open" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
    expect(radio("Ночной вокзал")).not.toBeChecked();
  });
});
