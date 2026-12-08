import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { TextField } from "../TextField/TextField";
import styles from "../TextField/TextField.module.css";

function ControlledField() {
  const [value, setValue] = useState("Анна");
  return (
    <>
      <TextField label="Имя" value={value} onChange={(event) => setValue(event.target.value)} />
      <output>{value}</output>
    </>
  );
}

describe("TextField", () => {
  it("associates the label with the input", () => {
    render(<TextField label="Email" name="email" type="email" />);

    expect(screen.getByLabelText("Email")).toHaveAttribute("name", "email");
  });

  // implements FR-8 of responsive-header-and-layout-polish
  it("keeps its type at 16 px inside smaller text, such as the footer's contact dialog", () => {
    render(<TextField label="Email" />);

    expect(screen.getByLabelText("Email")).toHaveClass("text-base");
  });

  it("sets no error wiring without an error", () => {
    render(<TextField label="Email" />);
    const input = screen.getByLabelText("Email");

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("renders the error and wires it to the input", () => {
    render(<TextField label="Email" error="Enter a valid email." />);
    const input = screen.getByLabelText("Email");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email.");
    expect(screen.getByText("Enter a valid email.")).toBeInTheDocument();
  });

  it("places the label and input in the caller's grid columns with the columns layout", () => {
    const { container } = render(<TextField label="Имя" layout="columns" error="Обязательное поле." />);

    expect(container.firstElementChild).toHaveClass("contents");
    expect(screen.getByText("Имя")).toHaveClass("min-[600px]:col-start-1");
    expect(screen.getByLabelText("Имя")).toHaveClass("min-[600px]:col-start-2");
    expect(screen.getByText("Обязательное поле.")).toHaveClass("min-[600px]:col-start-2");
  });

  // implements FR-1 of responsive-header-and-layout-polish: jsdom keeps the module's class names, not its motion
  it.each(["email", "password"])("gives an invalid %s input and its label the moving classes", (type) => {
    render(<TextField label="Поле" type={type} error="Обязательное поле." />);
    const input = screen.getByLabelText("Поле");

    expect(input).toHaveClass(styles.control);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Поле")).toHaveClass(styles.label);
    expect(screen.getByText("Обязательное поле.")).not.toHaveClass(styles.control);
  });

  it("moves a field of another type that asks for it", () => {
    render(<TextField label="Имя" type="text" moves />);

    expect(screen.getByLabelText("Имя")).toHaveClass(styles.control);
    expect(screen.getByLabelText("Имя")).not.toHaveAttribute("moves");
    expect(screen.getByText("Имя")).toHaveClass(styles.label);
  });

  it.each([
    { name: "a text field", props: { type: "text" } },
    { name: "a read-only field that asks for it", props: { moves: true, readOnly: true } },
    { name: "a field of no stated type", props: {} },
    { name: "a read-only email field", props: { type: "email", readOnly: true } },
  ])("moves nothing on $name", ({ props }) => {
    render(<TextField label="Поле" error="Обязательное поле." {...props} />);

    expect(screen.getByLabelText("Поле")).not.toHaveClass(styles.control);
    expect(screen.getByText("Поле")).not.toHaveClass(styles.label);
  });

  it("works as a controlled input", () => {
    render(<ControlledField />);
    const input = screen.getByLabelText("Имя");
    expect(input).toHaveValue("Анна");

    fireEvent.change(input, { target: { value: "Мария" } });

    expect(input).toHaveValue("Мария");
    expect(screen.getByRole("status")).toHaveTextContent("Мария");
  });
});
