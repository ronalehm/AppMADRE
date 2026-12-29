import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import type { Appointment, Balance } from "../types/reception.types";
import { TodoList } from "./TodoList";

vi.mock("server-only", () => ({}));

afterEach(cleanup);

const PEOPLE = { patients: SAMPLE_PATIENTS, clients: SAMPLE_CLIENTS };

function appointment(overrides: Partial<Appointment> & { id: string }): Appointment {
  return {
    day: "today",
    time: "09:00",
    patientId: "patient-1",
    service: "Terapia individual",
    psychologist: "Psic. Elena Ejemplo",
    confirmed: false,
    ...overrides,
  };
}

function balance(overrides: Partial<Balance> & { id: string }): Balance {
  return { patientId: "patient-1", service: "Evaluación", amount: 80, ...overrides };
}

const section = (name: string) => screen.getByRole("region", { name });
const times = (container: HTMLElement) =>
  within(container)
    .getAllByText(/^\d{2}:\d{2}$/)
    .map((node) => node.textContent);

describe("TodoList", () => {
  it("shows the phone as the client's data, never as the patient's", () => {
    render(<TodoList {...PEOPLE} appointments={[appointment({ id: "a" })]} balances={[]} />);

    const item = within(section("Por llamar")).getByRole("listitem");
    expect(within(item).getByText("Paciente: Álvaro Ejemplo")).toBeTruthy();
    expect(within(item).getByText("Cliente: Rosa Ejemplo · 000 000 001")).toBeTruthy();
  });

  it("lists only unconfirmed appointments with all their data and a tel link to the client", () => {
    render(
      <TodoList {...PEOPLE}
        appointments={[
          appointment({ id: "a" }),
          appointment({ id: "b", time: "10:00", patientId: "patient-5", confirmed: true }),
        ]}
        balances={[]}
      />,
    );

    const calls = section("Por llamar");
    expect(within(calls).getAllByRole("listitem")).toHaveLength(1);
    expect(within(calls).queryByText("10:00")).toBeNull();
    expect(within(calls).getByText("Terapia individual · Psic. Elena Ejemplo")).toBeTruthy();
    const link = within(calls).getByRole("link", { name: "Llamar a Rosa Ejemplo" });
    expect(link.getAttribute("href")).toBe("tel:000000001");
    expect(link.textContent).toBe("Llamar");
    expect(link.className).toContain("h-11");
  });

  it("groups by day, today first, ordered by time", () => {
    render(
      <TodoList {...PEOPLE}
        appointments={[
          appointment({ id: "a", day: "tomorrow", time: "08:30" }),
          appointment({ id: "b", time: "15:00" }),
          appointment({ id: "c", time: "09:00" }),
        ]}
        balances={[]}
      />,
    );

    const calls = section("Por llamar");
    expect(within(calls).getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Hoy",
      "Mañana",
    ]);
    expect(times(calls)).toEqual(["09:00", "15:00", "08:30"]);
  });

  it("shows client, patient, service and amount for balances, without actions", () => {
    render(<TodoList {...PEOPLE} appointments={[]} balances={[balance({ id: "a", amount: 70.5 })]} />);

    const item = within(section("Por cobrar")).getByRole("listitem");
    expect(within(item).getByText("Cliente: Rosa Ejemplo")).toBeTruthy();
    expect(within(item).getByText("Paciente: Álvaro Ejemplo")).toBeTruthy();
    expect(within(item).getByText("Evaluación")).toBeTruthy();
    expect(within(item).getByText("S/ 70.50")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("region", { name: "Por llamar" })).toBeNull();
  });

  it("keeps 3 elements visible per list and the rest under a closed 'Ver N más'", () => {
    render(
      <TodoList {...PEOPLE}
        appointments={["09:00", "10:00", "11:00", "12:00", "13:00"].map((time) =>
          appointment({ id: time, time }),
        )}
        balances={["a", "b", "c", "d"].map((id) => balance({ id }))}
      />,
    );

    for (const [name, label, hidden] of [
      ["Por llamar", "Ver 2 más", 2],
      ["Por cobrar", "Ver 1 más", 1],
    ] as const) {
      const region = section(name);
      const summary = within(region).getByText(label);
      const details = summary.closest("details")!;
      expect(summary.tagName).toBe("SUMMARY");
      expect(summary.className).toContain("min-h-11");
      expect(details.open).toBe(false);
      expect(within(details).getAllByRole("listitem", { hidden: true })).toHaveLength(hidden);
      expect(within(region).getAllByRole("listitem", { hidden: true })).toHaveLength(3 + hidden);
    }
  });

  const dayGroup = (label: string) =>
    within(section("Por llamar")).getByRole("heading", { level: 4, name: label }).parentElement!;
  const ofDay = (day: Appointment["day"], count: number) =>
    Array.from({ length: count }, (_, index) =>
      appointment({ id: `${day}-${index}`, day, time: `${String(9 + index).padStart(2, "0")}:00` }),
    );

  it("limits calls to 3 per day, each day with its own 'Ver N más'", () => {
    render(<TodoList {...PEOPLE} appointments={[...ofDay("today", 4), ...ofDay("tomorrow", 4)]} balances={[]} />);

    for (const label of ["Hoy", "Mañana"]) {
      const group = dayGroup(label);
      const details = within(group).getByText("Ver 1 más").closest("details")!;
      expect(details.open).toBe(false);
      expect(within(details).getAllByRole("listitem", { hidden: true })).toHaveLength(1);
      expect(within(group).getAllByRole("listitem", { hidden: true })).toHaveLength(4);
    }
  });

  it("does not offer 'Ver N más' on a day with 3 calls or fewer", () => {
    render(<TodoList {...PEOPLE} appointments={[...ofDay("today", 3), ...ofDay("tomorrow", 4)]} balances={[]} />);

    expect(within(dayGroup("Hoy")).queryByText(/^Ver \d+ más$/)).toBeNull();
    expect(within(dayGroup("Hoy")).getAllByRole("listitem")).toHaveLength(3);
    expect(within(dayGroup("Mañana")).getByText("Ver 1 más")).toBeTruthy();
  });

  it("omits the label of a day without unconfirmed appointments", () => {
    render(
      <TodoList {...PEOPLE}
        appointments={[
          appointment({ id: "a", confirmed: true }),
          appointment({ id: "b", day: "tomorrow" }),
        ]}
        balances={[]}
      />,
    );

    const headings = within(section("Por llamar")).getAllByRole("heading", { level: 4 });
    expect(headings.map((h) => h.textContent)).toEqual(["Mañana"]);
  });

  it("does not render 'Ver N más' with 3 elements", () => {
    render(<TodoList {...PEOPLE} appointments={[]} balances={["a", "b", "c"].map((id) => balance({ id }))} />);

    expect(screen.queryByText(/^Ver \d+ más$/)).toBeNull();
  });

  it("says 'Todo al día' when nothing is pending", () => {
    render(<TodoList {...PEOPLE} appointments={[appointment({ id: "a", confirmed: true })]} balances={[]} />);

    expect(screen.getByRole("heading", { level: 2, name: "Por hacer" })).toBeTruthy();
    expect(screen.getByText("Todo al día")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Por llamar" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Por cobrar" })).toBeNull();
  });
});
