import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createPortal } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useHeaderMenu } from "@/shared/lib/header-menu/header-menu-context";

import { HeaderMenu } from "../../components/HeaderMenu/HeaderMenu";

const navigation = vi.hoisted(() => ({ pathname: "/authors" }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

/** Stands in for a control another feature puts in the menu, as the sign-out button does. */
function MenuControl() {
  const { closeMenu } = useHeaderMenu();
  return (
    <button type="button" onClick={closeMenu}>
      Done
    </button>
  );
}

function menu() {
  return (
    <HeaderMenu wordmark={<a href="#home">Wordmark</a>}>
      <a href="#authors">
        <span>Authors</span>
      </a>
      <button type="button">Plain button</button>
      <MenuControl />
    </HeaderMenu>
  );
}

function menuButton() {
  return screen.getByRole("button", { name: "Меню" });
}

async function renderOpenMenu() {
  const user = userEvent.setup();
  const view = render(
    <>
      {menu()}
      <p>Page content</p>
      <dialog open>
        <button type="button">In dialog</button>
      </dialog>
    </>,
  );
  await user.click(menuButton());
  expect(menuButton()).toHaveAttribute("aria-expanded", "true");
  return { user, ...view };
}

function expectClosed() {
  expect(menuButton()).toHaveAttribute("aria-expanded", "false");
}

function expectOpen() {
  expect(menuButton()).toHaveAttribute("aria-expanded", "true");
}

describe("HeaderMenu", () => {
  afterEach(() => {
    navigation.pathname = "/authors";
  });

  // implements FR-2, NFR-1 of responsive-header-and-layout-polish
  it("starts closed, with one nav that the button controls and the items as its direct children", () => {
    const { container } = render(menu());

    const navs = container.querySelectorAll("nav");
    expect(navs).toHaveLength(1);
    const [nav] = navs;
    expectClosed();
    expect(menuButton()).toHaveAttribute("aria-controls", nav.id);
    expect(nav).toHaveAttribute("data-open", "false");
    expect(screen.getByRole("link", { name: "Authors" }).parentElement).toBe(nav);
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("opens on the button and closes on a second press", async () => {
    const { user, container } = await renderOpenMenu();
    expect(container.querySelector("nav")).toHaveAttribute("data-open", "true");

    await user.click(menuButton());

    expectClosed();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes on Escape from the header and focuses «Меню»", async () => {
    const { user } = await renderOpenMenu();
    screen.getByRole("link", { name: "Authors" }).focus();

    await user.keyboard("{Escape}");

    expectClosed();
    expect(menuButton()).toHaveFocus();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes on Escape while focus is on no element", async () => {
    await renderOpenMenu();

    fireEvent.keyDown(document.body, { key: "Escape" });

    expectClosed();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("stays open on Escape elsewhere, in a dialog, and on other keys", async () => {
    await renderOpenMenu();

    fireEvent.keyDown(screen.getByText("Page content"), { key: "Escape" });
    fireEvent.keyDown(screen.getByRole("button", { name: "In dialog" }), { key: "Escape" });
    fireEvent.keyDown(menuButton(), { key: "a" });

    expectOpen();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes on a press on page content", async () => {
    const { user } = await renderOpenMenu();

    await user.click(screen.getByText("Page content"));

    expectClosed();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("stays open on a press inside the header or inside an open dialog", async () => {
    const { user } = await renderOpenMenu();

    await user.click(screen.getByRole("button", { name: "Plain button" }));
    await user.click(screen.getByRole("button", { name: "In dialog" }));

    expectOpen();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes on a followed link, also when the link cancelled the click itself", async () => {
    await renderOpenMenu();
    const link = screen.getByRole("link", { name: "Authors" });
    // As `next/link` does before navigating on the client.
    link.addEventListener("click", (event) => event.preventDefault());

    fireEvent.click(screen.getByText("Authors"));

    expectClosed();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
    "stays open on a click that opens the link elsewhere: %o",
    async (init) => {
      await renderOpenMenu();
      const link = screen.getByRole("link", { name: "Authors" });
      link.addEventListener("click", (event) => event.preventDefault());

      fireEvent.click(link, init);

      expectOpen();
    },
  );

  // implements FR-4 of responsive-header-and-layout-polish
  it("stays open when a capture listener stops the click, as the leave guard does", async () => {
    await renderOpenMenu();
    function block(event: Event) {
      event.preventDefault();
      event.stopPropagation();
    }
    document.addEventListener("click", block, { capture: true });

    fireEvent.click(screen.getByRole("link", { name: "Authors" }));

    document.removeEventListener("click", block, { capture: true });
    expectOpen();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes when the pathname changes by any other way", async () => {
    const { rerender } = await renderOpenMenu();

    navigation.pathname = "/";
    rerender(menu());

    expectClosed();
  });

  // implements FR-3 of responsive-header-and-layout-polish: a successful sign-out closes the menu through this callback
  it("closes and focuses «Меню» when a control inside asks it to", async () => {
    await renderOpenMenu();

    act(() => screen.getByRole("button", { name: "Done" }).click());

    expectClosed();
    expect(menuButton()).toHaveFocus();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("offers an element under the header row, outside the nav, whose message survives closing the menu", async () => {
    function Failure() {
      const { errorSlot } = useHeaderMenu();
      return errorSlot === null ? null : createPortal(<p role="alert">Failed</p>, errorSlot);
    }
    const user = userEvent.setup();
    const { container } = render(
      <HeaderMenu wordmark={<a href="#home">Wordmark</a>}>
        <Failure />
      </HeaderMenu>,
    );

    await user.click(menuButton());
    await user.click(menuButton());

    expectClosed();
    const alert = screen.getByRole("alert");
    const row = menuButton().parentElement;
    expect(screen.getByRole("banner")).toContainElement(alert);
    expect(container.querySelector("nav")).not.toContainElement(alert);
    expect(row).not.toContainElement(alert);
    expect(row?.nextElementSibling).toContainElement(alert);
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("leaves focus alone on Escape while the menu is closed", () => {
    render(menu());

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(menuButton()).not.toHaveFocus();
  });

  // implements FR-5 of responsive-header-and-layout-polish: only a menu in use may animate
  it("is marked as moving from the opening until its own closing transition ends", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(menu());
    const nav = container.querySelector("nav") as HTMLElement;
    function endTransition(target: Element, propertyName: string) {
      const event = new Event("transitionend", { bubbles: true });
      fireEvent(target, Object.assign(event, { propertyName }));
    }
    navigation.pathname = "/";
    rerender(menu());
    expect(nav).toHaveAttribute("data-moving", "false");

    await user.click(menuButton());
    endTransition(nav, "visibility");
    expect(nav).toHaveAttribute("data-moving", "true");

    await user.click(menuButton());
    endTransition(screen.getByRole("link", { name: "Authors" }), "visibility");
    endTransition(nav, "opacity");
    expect(nav).toHaveAttribute("data-moving", "true");
    endTransition(nav, "visibility");

    expect(nav).toHaveAttribute("data-moving", "false");
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("closes on the wordmark, also on the page it leads to", async () => {
    const { user } = await renderOpenMenu();

    await user.click(screen.getByRole("link", { name: "Wordmark" }));

    expectClosed();
  });
});
