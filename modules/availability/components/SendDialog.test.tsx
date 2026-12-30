import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Schedule, WeekState } from "../types/availability.types";
import { addDays } from "../utils/weeks";
import { SendDialog } from "./SendDialog";

const WEEK = "2027-01-11";
const monday = { weekday: 1, start: "09:00", end: "10:00" };
const tuesday = { weekday: 2, start: "09:00", end: "10:00" };

const week = (index: number, over: Partial<WeekState> = {}): WeekState => ({
  weekStart: addDays(WEEK, index * 7),
  deadline: `${addDays(WEEK, index * 7 - 3)}T23:00:00.000Z`,
  status: "none",
  revision: 0,
  intervals: [],
  usual: null,
  previous: null,
  locked: false,
  ...over,
});

const weeksOf = (count: number) => Array.from({ length: count }, (_, index) => week(index));

afterEach(cleanup);

function setup(weeks: WeekState[], schedule: Schedule = [monday]) {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <SendDialog title="Enviar horario" weeks={weeks} schedule={schedule} onConfirm={onConfirm} onClose={onClose} />,
  );
  return { onConfirm, onClose };
}

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => fireEvent.click(button(name));
const describedBy = (name: string) =>
  (button(name).getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent)
    .join(" | ");
const buttonNames = () =>
  [...screen.getByRole("dialog").querySelectorAll("button")].map(
    (element) => element.getAttribute("aria-label") ?? element.textContent,
  );

describe("SendDialog", () => {
  it("AC-83: writes nothing when it opens", () => {
    const { onConfirm, onClose } = setup(weeksOf(4));

    expect(screen.getByRole("dialog", { name: "Enviar horario" })).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("AC-83: offers only this week when no other week follows", () => {
    setup(weeksOf(1));

    expect(buttonNames()).toEqual(["Solo esta semana", "Cancelar"]);
  });

  it.each([
    [2, "11 ene al 24 ene"],
    [3, "11 ene al 31 ene"],
    [4, "11 ene al 7 feb"],
  ])("AC-83: offers %i weeks, each option with its dates", (count, dates) => {
    setup(weeksOf(count));

    expect(buttonNames()).toEqual(["Solo esta semana", `${count} semanas`, "Cancelar"]);
    expect(button("Solo esta semana").textContent).toContain("11 al 17 ene");
    expect(button(`${count} semanas`).textContent).toContain(dates);
    expect(describedBy(`${count} semanas`)).toContain(dates);
  });

  it("AC-83: never offers more than 4 weeks", () => {
    const weeks = weeksOf(5);
    const { onConfirm } = setup(weeks);

    press("4 semanas");

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(weeks.slice(0, 4));
  });

  it("AC-83: names on each option the weeks it replaces", () => {
    setup([
      week(0, { status: "submitted", revision: 1, intervals: [tuesday] }),
      week(1, { status: "draft", revision: 1, intervals: [] }),
      week(2, { status: "submitted", revision: 1, intervals: [monday] }),
    ]);

    expect(describedBy("Solo esta semana")).toContain("Se reemplazará el horario de: 11 al 17 ene.");
    expect(describedBy("3 semanas")).toContain("Se reemplazará el horario de: 11 al 17 ene, 18 al 24 ene.");
    expect(screen.queryByText("Enviarás la semana sin horarios.")).toBeNull();
  });

  it("AC-83: announces no replacement when nothing stored differs", () => {
    setup([week(0), week(1, { status: "submitted", revision: 1, intervals: [monday] })]);

    expect(screen.queryByText(/Se reemplazará/)).toBeNull();
  });

  it("AC-83: warns about an empty week before the replacements", () => {
    setup([week(0, { status: "submitted", revision: 1, intervals: [monday] })], []);

    const description = describedBy("Solo esta semana");
    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
    expect(description.indexOf("sin horarios")).toBeGreaterThanOrEqual(0);
    expect(description.indexOf("sin horarios")).toBeLessThan(description.indexOf("Se reemplazará"));
  });

  it.each([
    ["Solo esta semana", 1],
    ["3 semanas", 3],
  ])("AC-83: «%s» sends exactly those weeks, once", (name, count) => {
    const weeks = weeksOf(3);
    const { onConfirm, onClose } = setup(weeks);

    press(name);
    press(name);

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(weeks.slice(0, count));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("AC-83: «Cancelar» closes without sending", () => {
    const { onConfirm, onClose } = setup(weeksOf(4));

    press("Cancelar");

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("AC-83: Escape closes without sending", () => {
    const { onConfirm, onClose } = setup(weeksOf(4));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
