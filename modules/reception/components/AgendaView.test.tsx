import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_APPOINTMENTS, SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import type { Appointment } from "../types/reception.types";
import { AgendaView } from "./AgendaView";

vi.mock("server-only", () => ({}));

afterEach(cleanup);

const PEOPLE = { patients: SAMPLE_PATIENTS, clients: SAMPLE_CLIENTS };

const ELENA = "Psic. Elena Ejemplo";
const RAUL = "Psic. Raúl Prueba";

function appointment(overrides: Partial<Appointment> & { id: string }): Appointment {
  return {
    day: "today",
    time: "09:00",
    patientId: "patient-1",
    service: "Terapia individual",
    psychologist: ELENA,
    confirmed: false,
    ...overrides,
  };
}

const APPOINTMENTS = [
  appointment({ id: "a", time: "15:00" }),
  appointment({ id: "b", time: "09:00", psychologist: RAUL, confirmed: true }),
  appointment({ id: "c", day: "tomorrow", time: "12:00", psychologist: RAUL }),
  appointment({ id: "d", day: "tomorrow", time: "08:30" }),
  appointment({ id: "e", day: "tomorrow", time: "16:00" }),
];

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
const times = () => screen.queryAllByText(/^\d{2}:\d{2}$/).map((node) => node.textContent);
const day = (name: string) => screen.getByRole("button", { name });
const filter = () => screen.getByRole("combobox", { name: "Psicólogo" });
const chosen = () => filter().querySelector('[data-slot="select-value"]')?.textContent;
const status = () => screen.getByRole("status").textContent;

async function openFilter() {
  fireEvent.click(filter());
  await flush();
}

async function choose(name: string) {
  await openFilter();
  const option = screen.getByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
  await flush();
}

describe("AgendaView", () => {
  it("AC-02: starts on Hoy with every appointment of today, confirmed or not, ordered by time", () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    expect(day("Hoy").getAttribute("aria-pressed")).toBe("true");
    expect(day("Mañana").getAttribute("aria-pressed")).toBe("false");
    expect(times()).toEqual(["09:00", "15:00"]);
  });

  it("AC-03: switches to Mañana and keeps it marked when pressed again", () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    for (let press = 0; press < 2; press += 1) {
      fireEvent.click(day("Mañana"));
      expect(day("Mañana").getAttribute("aria-pressed")).toBe("true");
      expect(day("Hoy").getAttribute("aria-pressed")).toBe("false");
      expect(times()).toEqual(["08:30", "12:00", "16:00"]);
    }
  });

  it("marks the chosen day with an icon, not only with color", () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    expect(day("Hoy").querySelector("svg")).not.toBeNull();
    expect(day("Mañana").querySelector("svg")).toBeNull();
  });

  it("gives the day selector and the filter a name and a 44px height", () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    expect(screen.getByRole("group", { name: "Día" })).toBeTruthy();
    expect(day("Hoy").className).toContain("h-11");
    expect(day("Mañana").className).toContain("h-11");
    expect(filter().className).toContain("data-[size=default]:h-11");
  });

  it("AC-04: shows time, patient, service, psychologist, client and a tel link", () => {
    render(<AgendaView {...PEOPLE} appointments={[appointment({ id: "a" })]} />);

    const item = within(screen.getByRole("listitem"));
    expect(item.getByText("09:00")).toBeTruthy();
    expect(item.getByText("Paciente: Álvaro Ejemplo")).toBeTruthy();
    expect(item.getByText(`Terapia individual · ${ELENA}`)).toBeTruthy();
    expect(item.getByText("Cliente: Rosa Ejemplo · 000 000 001")).toBeTruthy();
    expect(item.getByRole("link", { name: "Llamar a Rosa Ejemplo" }).getAttribute("href")).toBe(
      "tel:000000001",
    );
  });

  it("AC-05: shows no documents, amounts, states or actions", () => {
    const { container } = render(<AgendaView {...PEOPLE} appointments={SAMPLE_APPOINTMENTS} />);

    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Hoy",
      "Mañana",
    ]);
    expect(container.textContent).not.toMatch(
      /diagn|DNI|\bCE\b|S\/|confirm|asist|agendar|reprogramar|cancelar|cobrar/i,
    );
  });

  it("AC-06: lists Todos and each psychologist once", async () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    expect(chosen()).toBe("Todos");
    await openFilter();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Todos",
      ELENA,
      RAUL,
    ]);
  });

  it("AC-06: keeps the psychologist filter across days and Todos restores all", async () => {
    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);

    await choose(RAUL);
    expect(chosen()).toBe(RAUL);
    expect(times()).toEqual(["09:00"]);

    fireEvent.click(day("Mañana"));
    expect(chosen()).toBe(RAUL);
    expect(times()).toEqual(["12:00"]);

    await choose("Todos");
    expect(times()).toEqual(["08:30", "12:00", "16:00"]);
  });

  it("AC-07: says how many appointments are shown", () => {
    render(<AgendaView {...PEOPLE} appointments={[appointment({ id: "a" })]} />);
    expect(status()).toBe("1 cita");
    cleanup();

    render(<AgendaView {...PEOPLE} appointments={APPOINTMENTS} />);
    expect(status()).toBe("2 citas");
  });

  it("AC-07: says 'No hay citas' for a day without appointments", () => {
    render(<AgendaView {...PEOPLE} appointments={[appointment({ id: "a" })]} />);
    fireEvent.click(day("Mañana"));

    expect(status()).toBe("No hay citas");
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("AC-07: says 'No hay citas' for a filter without appointments that day", async () => {
    render(
      <AgendaView {...PEOPLE}
        appointments={[
          appointment({ id: "a" }),
          appointment({ id: "b", day: "tomorrow", psychologist: RAUL }),
        ]}
      />,
    );
    await choose(RAUL);

    expect(status()).toBe("No hay citas");
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("does not show nor count an appointment without a known patient", async () => {
    render(
      <AgendaView {...PEOPLE}
        appointments={[
          appointment({ id: "a" }),
          appointment({ id: "b", patientId: "patient-unknown", psychologist: RAUL }),
        ]}
      />,
    );

    expect(status()).toBe("1 cita");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await openFilter();
    expect(screen.queryByRole("option", { name: RAUL })).toBeNull();
  });

  it("AC-08: shows more than 3 appointments without opening anything", () => {
    const { container } = render(
      <AgendaView {...PEOPLE}
        appointments={["09:00", "10:00", "11:00", "12:00", "13:00"].map((time) =>
          appointment({ id: time, time }),
        )}
      />,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(status()).toBe("5 citas");
    expect(container.querySelector("details")).toBeNull();
  });
});
