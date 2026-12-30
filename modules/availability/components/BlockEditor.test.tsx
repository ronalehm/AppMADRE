import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Interval, Schedule } from "../types/availability.types";
import { BlockEditor, type BlockEditorProps } from "./BlockEditor";

const monday = { weekday: 1, start: "09:00", end: "10:00" };
const later = { weekday: 1, start: "11:00", end: "12:00" };
const tuesday = { weekday: 2, start: "09:30", end: "10:30" };
const SCHEDULE: Schedule = [monday, later, tuesday];

const ORDER = "La hora de fin debe ser posterior a la de inicio.";
const INCOMPLETE = "Completa la hora de inicio y de fin.";
const OVERLAP = "Ese horario se superpone con otro del lunes 11 ene.";

const onChange = vi.fn();
const onRemove = vi.fn();
const onCopy = vi.fn();
const onClose = vi.fn();

// Behaves like the view: what the editor applies comes back as its props.
function Harness({ initial = monday, ...props }: Partial<BlockEditorProps> & { initial?: Interval }) {
  const [state, setState] = useState({ schedule: SCHEDULE, block: initial });
  return (
    <BlockEditor
      {...state}
      weekStart="2027-01-11"
      onChange={(schedule, block) => {
        onChange(schedule, block);
        setState({ schedule, block });
      }}
      onRemove={onRemove}
      onCopy={onCopy}
      onClose={onClose}
      {...props}
    />
  );
}

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name });
const message = () => screen.queryByRole("alert")?.textContent;
const chooseDay = (name: string) => {
  fireEvent.click(screen.getByRole("combobox", { name: "Día" }));
  const option = screen.getByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
};

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("BlockEditor", () => {
  it("shows the day and the hours of the selected block", () => {
    render(<Harness />);

    expect(screen.getByRole("region", { name: "Editar bloque" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Día" }).textContent).toContain("lunes 11 ene");
    expect(field("Inicio").value).toBe("09:00");
    expect(field("Fin").value).toBe("10:00");
    expect(message()).toBeUndefined();
  });

  it("AC-33: applies exact minutes to the start and to the end", () => {
    render(<Harness />);

    type("Inicio", "09:10");
    type("Fin", "09:50");

    const edited = { weekday: 1, start: "09:10", end: "09:50" };
    expect(onChange).toHaveBeenLastCalledWith([edited, later, tuesday], edited);
    expect(field("Fin").value).toBe("09:50");
  });

  it("AC-33: moves the block to another day", () => {
    render(<Harness />);

    chooseDay("miércoles 13 ene");

    const moved = { ...monday, weekday: 3 };
    expect(onChange).toHaveBeenCalledWith([later, tuesday, moved], moved);
    expect(screen.getByRole("combobox", { name: "Día" }).textContent).toContain("miércoles 13 ene");
  });

  it("AC-33: does not move onto an occupied time and names that day", () => {
    render(<Harness />);

    chooseDay("martes 12 ene");

    expect(message()).toBe("Ese horario se superpone con otro del martes 12 ene.");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Día" }).textContent).toContain("lunes 11 ene");
  });

  it.each([
    ["Fin", "", INCOMPLETE],
    ["Inicio", "", INCOMPLETE],
    ["Fin", "09:00", ORDER],
    ["Fin", "08:00", ORDER],
    ["Fin", "11:30", OVERLAP],
  ])("AC-33: does not apply %s = «%s»", (name, value, expected) => {
    render(<Harness />);

    type(name, value);

    expect(message()).toBe(expected);
    expect(field(name).value).toBe(value);
    expect(field(name).getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies both hours once the second one makes them valid", () => {
    render(<Harness />);

    type("Inicio", "10:00");
    expect(message()).toBe(ORDER);
    type("Fin", "10:45");

    const edited = { weekday: 1, start: "10:00", end: "10:45" };
    expect(onChange).toHaveBeenCalledExactlyOnceWith([edited, later, tuesday], edited);
    expect(message()).toBeUndefined();
  });

  it("clears the message without a change when the value returns", () => {
    render(<Harness />);

    type("Fin", "");
    type("Fin", "10:00");

    expect(message()).toBeUndefined();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("starts over when another block is selected", () => {
    const view = (block: Interval) => (
      <BlockEditor
        schedule={SCHEDULE}
        block={block}
        weekStart="2027-01-11"
        onChange={onChange}
        onRemove={onRemove}
        onCopy={onCopy}
        onClose={onClose}
      />
    );
    const { rerender } = render(view(monday));
    type("Fin", "");

    rerender(view(later));

    expect(field("Inicio").value).toBe("11:00");
    expect(field("Fin").value).toBe("12:00");
    expect(message()).toBeUndefined();
  });

  it("AC-33: «Quitar» removes the block", () => {
    render(<Harness />);

    fireEvent.click(button("Quitar"));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith([later, tuesday]);
  });

  it("asks to copy and to close", () => {
    render(<Harness />);

    fireEvent.click(button("Copiar a…"));
    fireEvent.click(button("Cerrar"));

    expect(onCopy).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("AC-34: closes with Escape", () => {
    render(<Harness />);

    fireEvent.keyDown(field("Inicio"), { key: "Escape" });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("AC-34: Escape on the open day list only closes the list", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("combobox", { name: "Día" }));

    fireEvent.keyDown(screen.getByRole("option", { name: "martes 12 ene" }), { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
  });

  it("AC-34: lets the view focus the start field", () => {
    const startRef = createRef<HTMLInputElement>();
    render(<Harness startRef={startRef} />);

    startRef.current?.focus();

    expect(document.activeElement).toBe(field("Inicio"));
  });

  it("does not submit the surrounding form", () => {
    const submit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <Harness />
      </form>,
    );

    // jsdom has no implicit submission: what stops it in a browser is the prevented default.
    expect(fireEvent.keyDown(field("Inicio"), { key: "Enter" })).toBe(false);
    fireEvent.click(button("Quitar"));
    fireEvent.click(button("Copiar a…"));
    fireEvent.click(button("Cerrar"));

    expect(submit).not.toHaveBeenCalled();
  });
});
