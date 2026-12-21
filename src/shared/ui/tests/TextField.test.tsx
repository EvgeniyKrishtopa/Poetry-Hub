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

  // implements FR-3 of long-title-overflow
  it("shows the counter and describes the input with it", () => {
    render(<TextField label="Название" counter={{ length: 60, maxLength: 60 }} />);
    const input = screen.getByLabelText("Название");

    expect(input).toHaveAccessibleDescription("60 / 60");
    expect(screen.getByText("60 / 60")).toHaveClass("text-muted");
    expect(input).not.toHaveAttribute("maxlength");
  });

  it("shows the counter over the limit in the error colour", () => {
    render(<TextField label="Название" counter={{ length: 70, maxLength: 60 }} />);

    expect(screen.getByText("70 / 60")).toHaveClass("text-danger");
  });

  it("puts the error and the counter in one row, error first, and describes the input with both", () => {
    render(<TextField label="Название" error="Обязательное поле." counter={{ length: 0, maxLength: 60 }} />);
    const error = screen.getByText("Обязательное поле.");
    const counter = screen.getByText("0 / 60");

    expect(error.nextElementSibling).toBe(counter);
    expect(error.parentElement).toHaveClass("flex");
    expect(counter).toHaveClass("ml-auto");
    expect(screen.getByLabelText("Название")).toHaveAccessibleDescription("Обязательное поле. 0 / 60");
  });

  it("places the counter's row in the second grid column with the columns layout", () => {
    render(<TextField label="Имя" layout="columns" counter={{ length: 4, maxLength: 60 }} />);

    expect(screen.getByText("4 / 60").parentElement).toHaveClass("min-[600px]:col-start-2");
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
