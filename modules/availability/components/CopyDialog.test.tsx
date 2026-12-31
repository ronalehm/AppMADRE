import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Schedule } from "../types/availability.types";
import { CopyDialog, type CopySource } from "./CopyDialog";

const WEEK = "2027-01-11";
const monday = { weekday: 1, start: "09:00", end: "10:00" };
const mondayLate = { weekday: 1, start: "15:00", end: "16:00" };
const tuesday = { weekday: 2, start: "09:30", end: "11:00" };
const wednesday = { weekday: 3, start: "12:00", end: "13:00" };
const thursday = { weekday: 4, start: "09:00", end: "09:30" };

afterEach(cleanup);

function setup(schedule: Schedule, source: CopySource) {
  const onCopy = vi.fn();
  const onClose = vi.fn();
  render(<CopyDialog schedule={schedule} weekStart={WEEK} source={source} onCopy={onCopy} onClose={onClose} />);
  return { onCopy, onClose };
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const isPressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
const isDisabled = () => (screen.getByRole("button", { name: "Copiar" }) as HTMLButtonElement).disabled;

describe("CopyDialog", () => {
  it("offers the other working days with their date, without Sunday", () => {
    setup([monday], { weekday: 1 });

    const days = screen.getByRole("group", { name: "Copiar a" });
    expect([...days.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
      "Martes 12 ene",
      "Miércoles 13 ene",
      "Jueves 14 ene",
      "Viernes 15 ene",
      "Sábado 16 ene",
    ]);
  });

  it("names the days without dates when there is no week", () => {
    render(<CopyDialog schedule={[monday]} source={{ weekday: 1 }} onCopy={vi.fn()} onClose={vi.fn()} />);

    const days = screen.getByRole("group", { name: "Copiar a" });
    expect([...days.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
      "Martes",
      "Miércoles",
      "Jueves",
      "Viernes",
      "Sábado",
    ]);
    expect(screen.getByText("El horario del lunes reemplaza el de los días que elijas.")).toBeTruthy();
  });

  it("does not copy until a day is chosen", () => {
    setup([monday], { weekday: 1 });

    expect(isDisabled()).toBe(true);
    press("Martes 12 ene");
    expect(isDisabled()).toBe(false);
    press("Martes 12 ene");
    expect(isDisabled()).toBe(true);
  });

  it("copies a day over the chosen days and leaves the rest", () => {
    const { onCopy, onClose } = setup([monday, mondayLate, tuesday, wednesday], { weekday: 1 });

    press("Martes 12 ene");
    press("Jueves 14 ene");
    press("Copiar");

    expect(onCopy).toHaveBeenCalledExactlyOnceWith([
      monday,
      mondayLate,
      { ...monday, weekday: 2 },
      { ...mondayLate, weekday: 2 },
      wednesday,
      { ...monday, weekday: 4 },
      { ...mondayLate, weekday: 4 },
    ]);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("names the chosen days whose schedule is replaced", () => {
    setup([monday, tuesday, wednesday], { weekday: 1 });
    expect(screen.queryByText(/Se reemplazará/)).toBeNull();

    press("Jueves 14 ene");
    expect(screen.queryByText(/Se reemplazará/)).toBeNull();

    press("Miércoles 13 ene");
    press("Martes 12 ene");
    expect(screen.getByText("Se reemplazará el horario del martes y miércoles.")).toBeTruthy();
  });

  it("marks Monday to Saturday except the source day (AC-81)", () => {
    setup([wednesday], { weekday: 3 });

    press("Lunes a sábado");

    for (const day of ["Lunes 11 ene", "Martes 12 ene", "Jueves 14 ene", "Viernes 15 ene", "Sábado 16 ene"]) {
      expect(isPressed(day)).toBe("true");
    }
    expect(screen.queryByRole("button", { name: "Domingo 17 ene" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Miércoles 13 ene" })).toBeNull();
  });

  it("adds a block to every chosen day without removing theirs", () => {
    const { onCopy, onClose } = setup([monday, mondayLate, wednesday], { block: monday });

    press("Miércoles 13 ene");
    expect(screen.queryByText(/Se reemplazará/)).toBeNull();
    press("Copiar");

    expect(onCopy).toHaveBeenCalledExactlyOnceWith([
      monday,
      mondayLate,
      { ...monday, weekday: 3 },
      wednesday,
    ]);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("copies to no day when one overlaps, and names those days", () => {
    const { onCopy, onClose } = setup([monday, tuesday, thursday], { block: monday });

    press("Martes 12 ene");
    press("Miércoles 13 ene");
    press("Jueves 14 ene");
    press("Copiar");

    expect(screen.getByRole("alert").textContent).toBe("No se copió: se superpone el martes y jueves.");
    expect(onCopy).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    press("Martes 12 ene");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("clears the overlap message when the shortcut changes the days", () => {
    setup([monday, tuesday], { block: monday });

    press("Martes 12 ene");
    press("Copiar");
    press("Lunes a sábado");

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says what will happen to a block and to a day", () => {
    setup([monday], { block: monday });
    expect(screen.getByRole("dialog", { name: "Copiar bloque" })).toBeTruthy();
    expect(screen.getByText("Se agrega el bloque del lunes 11 ene, de 09:00 a 10:00, sin quitar los que haya.")).toBeTruthy();
    cleanup();

    setup([monday], { weekday: 1 });
    expect(screen.getByRole("dialog", { name: "Copiar día" })).toBeTruthy();
    expect(screen.getByText("El horario del lunes 11 ene reemplaza el de los días que elijas.")).toBeTruthy();
  });

  it.each(["Cancelar", "Escape"])("closes without copying with %s", (way) => {
    const { onCopy, onClose } = setup([monday], { weekday: 1 });

    press("Martes 12 ene");
    if (way === "Escape") fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    else press(way);

    expect(onClose).toHaveBeenCalledOnce();
    expect(onCopy).not.toHaveBeenCalled();
  });
});
