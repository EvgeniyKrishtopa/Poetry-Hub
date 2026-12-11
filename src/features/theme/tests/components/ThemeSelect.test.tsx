import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_ATTRIBUTE } from "@/shared/config/theme";

import { ThemeSelect } from "../../components/ThemeSelect/ThemeSelect";
import { THEME_STORAGE_KEY } from "../../model/theme.constants";
import { useThemeStore } from "../../model/theme-ui.store";

const initialState = useThemeStore.getState();
const control = () => screen.getByRole("combobox", { name: "Тема оформления" });
const appliedTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

// implements FR-8, FR-9 and NFR-5 of ui-polish-and-theme-switcher
describe("ThemeSelect", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useThemeStore.setState(initialState, true);
    localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it("offers the three choices under its name, the device's selected by default", () => {
    render(<ThemeSelect />);

    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Как на устройстве", "Светлая", "Тёмная"]);
    expect(control()).toHaveDisplayValue("Как на устройстве");
  });

  it("applies and remembers a chosen theme", async () => {
    const user = userEvent.setup();
    render(<ThemeSelect />);

    await user.selectOptions(control(), "Тёмная");

    expect(control()).toHaveDisplayValue("Тёмная");
    expect(appliedTheme()).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("removes the override and the stored value on «Как на устройстве»", async () => {
    const user = userEvent.setup();
    render(<ThemeSelect />);
    await user.selectOptions(control(), "Светлая");

    await user.selectOptions(control(), "Как на устройстве");

    expect(appliedTheme()).toBeNull();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("shows the choice the head script applied, taken from the document", () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, "dark");

    render(<ThemeSelect />);

    expect(control()).toHaveDisplayValue("Тёмная");
  });

  it("shows «Как на устройстве» in the server-rendered page, whatever is chosen", () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, "dark");

    const html = renderToStaticMarkup(<ThemeSelect />);

    expect(html).toContain('<option value="system" selected="">');
  });

  it("still applies the choice when the browser refuses storage", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("refused");
    });
    const user = userEvent.setup();
    render(<ThemeSelect />);

    await user.selectOptions(control(), "Тёмная");

    expect(appliedTheme()).toBe("dark");
    expect(control()).toHaveDisplayValue("Тёмная");
  });

  it("goes back to the device when the browser refuses to remove the stored value", async () => {
    const user = userEvent.setup();
    render(<ThemeSelect />);
    await user.selectOptions(control(), "Тёмная");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("refused");
    });

    await user.selectOptions(control(), "Как на устройстве");

    expect(appliedTheme()).toBeNull();
    expect(control()).toHaveDisplayValue("Как на устройстве");
  });
});
