import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Schedule } from "../types/availability.types";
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

const editor = (props: Partial<BlockEditorProps> = {}) => (
  <BlockEditor
    schedule={SCHEDULE}
    block={monday}
    weekStart="2027-01-11"
    onChange={onChange}
    onRemove={onRemove}
    onCopy={onCopy}
    onClose={onClose}
    {...props}
  />
);

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const apply = () => fireEvent.click(button("Aplicar"));
const message = () => screen.queryByRole("alert")?.textContent;
const chooseDay = (name: string) => {
  fireEvent.click(screen.getByRole("combobox", { name: "Día" }));
  const option = screen.getByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
};

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("BlockEditor (AC-99)", () => {
  it("shows the day and the hours of the block in a dialog", () => {
    render(editor());

    expect(screen.getByRole("dialog", { name: "Editar horario" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Día" }).textContent).toContain("lunes 11 ene");
    expect(field("Inicio").value).toBe("09:00");
    expect(field("Fin").value).toBe("10:00");
    expect(message()).toBeUndefined();
  });

  it("applies the day and exact minutes together, once, only on «Aplicar»", () => {
    render(editor());

    chooseDay("miércoles 13 ene");
    type("Inicio", "09:10");
    type("Fin", "09:50");
    expect(onChange).not.toHaveBeenCalled();
    apply();

    const edited = { weekday: 3, start: "09:10", end: "09:50" };
    expect(onChange).toHaveBeenCalledExactlyOnceWith([later, tuesday, edited], edited);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("only closes on «Aplicar» when nothing changed", () => {
    render(editor());
    apply();

    expect(onClose).toHaveBeenCalledOnce();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ["Fin", "", INCOMPLETE],
    ["Inicio", "", INCOMPLETE],
    ["Fin", "09:00", ORDER],
    ["Fin", "08:00", ORDER],
    ["Fin", "11:30", OVERLAP],
  ])("does not apply %s = «%s» and says why", (name, value, expected) => {
    render(editor());

    type(name, value);
    expect(message()).toBeUndefined();
    apply();

    expect(message()).toBe(expected);
    expect(field(name).value).toBe(value);
    expect(field(name).getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
    expect(onChange).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("names the day it would overlap on, and applies once corrected", () => {
    render(editor());

    chooseDay("martes 12 ene");
    apply();
    expect(message()).toBe("Ese horario se superpone con otro del martes 12 ene.");
    type("Fin", "09:30");
    expect(message()).toBeUndefined();
    apply();

    const edited = { weekday: 2, start: "09:00", end: "09:30" };
    expect(onChange).toHaveBeenCalledExactlyOnceWith([later, edited, tuesday], edited);
  });

  it.each([
    ["«Cancelar»", () => fireEvent.click(button("Cancelar"))],
    ["Escape", () => fireEvent.keyDown(field("Inicio"), { key: "Escape" })],
  ])("discards what was typed on %s", (_, close) => {
    render(editor());
    type("Fin", "10:30");
    close();

    expect(onClose).toHaveBeenCalledOnce();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Escape on the open day list only closes the list", () => {
    render(editor());
    fireEvent.click(screen.getByRole("combobox", { name: "Día" }));
    fireEvent.keyDown(screen.getByRole("option", { name: "martes 12 ene" }), { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
  });

  it("«Quitar» removes the block, whatever was typed", () => {
    render(editor());
    type("Fin", "");
    fireEvent.click(button("Quitar"));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith([later, tuesday]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("copies the block, unless there are fields to apply", () => {
    render(editor());

    type("Fin", "10:30");
    expect(button("Copiar a…").disabled).toBe(true);
    type("Fin", "10:00");
    fireEvent.click(button("Copiar a…"));

    expect(onCopy).toHaveBeenCalledOnce();
  });

  it("focuses «Inicio» when opened with the keyboard", async () => {
    render(editor({ focusStart: true }));
    await waitFor(() => expect(document.activeElement).toBe(field("Inicio")));
  });

  it("focuses the dialog and no field otherwise", async () => {
    render(editor());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog")));
  });

  it("keeps 16px in the hours at every width, so a phone does not zoom (AC-129)", () => {
    render(editor());
    for (const name of ["Inicio", "Fin"]) {
      expect(field(name).className).toContain("md:text-base");
      expect(field(name).className).not.toContain("md:text-sm");
    }
  });

  it("does not submit a form around it", () => {
    const submit = vi.fn();
    render(<form onSubmit={submit}>{editor()}</form>);
    type("Fin", "10:30");
    apply();

    expect(onChange).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
  });
});
