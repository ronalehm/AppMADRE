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
const onClose = vi.fn();

const editor = (props: Partial<BlockEditorProps> = {}) => (
  <BlockEditor
    schedule={SCHEDULE}
    block={monday}
    weekStart="2027-01-11"
    onChange={onChange}
    onRemove={onRemove}
    onClose={onClose}
    {...props}
  />
);

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const apply = () => fireEvent.click(button("Listo"));
const message = () => screen.queryByRole("alert")?.textContent;
afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("BlockEditor (AC-09)", () => {
  it("offers only «Inicio», «Fin», «Quitar» and «Listo»", () => {
    render(editor());

    const dialog = screen.getByRole("dialog", { name: "Editar horario" });
    expect([...dialog.querySelectorAll("label")].map((label) => label.textContent)).toEqual(["Inicio", "Fin"]);
    expect([...dialog.querySelectorAll("input[type=time]")]).toEqual([field("Inicio"), field("Fin")]);
    expect(screen.getAllByRole("button").map((element) => element.textContent)).toEqual(["Quitar", "Listo"]);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(field("Inicio").value).toBe("09:00");
    expect(field("Fin").value).toBe("10:00");
    expect(message()).toBeUndefined();
  });

  it("applies exact minutes, on the same day, once and only on «Listo»", () => {
    render(editor());

    type("Inicio", "09:10");
    type("Fin", "09:50");
    expect(onChange).not.toHaveBeenCalled();
    apply();

    const edited = { weekday: 1, start: "09:10", end: "09:50" };
    expect(onChange).toHaveBeenCalledExactlyOnceWith([edited, later, tuesday], edited);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("only closes on «Listo» when nothing changed", () => {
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

  it("names the day of the block it overlaps on, and applies once corrected", () => {
    const next = { weekday: 2, start: "11:00", end: "12:00" };
    render(editor({ schedule: [tuesday, next], block: tuesday }));

    type("Fin", "11:30");
    apply();
    expect(message()).toBe("Ese horario se superpone con otro del martes 12 ene.");
    type("Fin", "11:00");
    expect(message()).toBeUndefined();
    apply();

    const edited = { weekday: 2, start: "09:30", end: "11:00" };
    expect(onChange).toHaveBeenCalledExactlyOnceWith([edited, next], edited);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(field("Inicio"), { key: "Escape" })],
    ["a press outside", () => fireEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!)],
  ])("discards what was typed on %s", async (_, close) => {
    render(editor());
    type("Fin", "10:30");
    close();

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("«Quitar» removes the block, whatever was typed", () => {
    render(editor());
    type("Fin", "");
    fireEvent.click(button("Quitar"));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith([later, tuesday]);
    expect(onChange).not.toHaveBeenCalled();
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
