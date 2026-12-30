import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ save: vi.fn(), replace: vi.fn() }));

vi.mock("../actions/availability.actions", () => ({ saveScheduleAction: mocks.save }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

import { AvailabilityView } from "./AvailabilityView";

const ANA = { id: "ana", name: "Ana Ruiz" };
const LUIS = { id: "luis", name: "Luis Paz" };
const monday = { weekday: 1, start: "09:00", end: "10:00" };

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const press = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await flush();
};
const add = (day: string) => press(`Agregar intervalo el ${day}`);
const save = () => press("Guardar horario");

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset().mockResolvedValue({ ok: true });
});

describe("AvailabilityView", () => {
  it("AC-01: shows the own week without a selector", () => {
    render(<AvailabilityView professional={ANA} schedule={[monday]} />);

    expect(screen.getByRole("heading", { level: 1, name: "Mi horario" })).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(field("Inicio lunes, intervalo 1").value).toBe("09:00");
    expect(field("Fin lunes, intervalo 1").value).toBe("10:00");
  });

  it("AC-01: adds, saves and then expects what was saved, sorted", async () => {
    render(<AvailabilityView professional={ANA} schedule={[monday]} />);

    await add("lunes");
    type("Inicio lunes, intervalo 2", "07:00");
    type("Fin lunes, intervalo 2", "08:00");
    await save();

    const early = { weekday: 1, start: "07:00", end: "08:00" };
    expect(mocks.save).toHaveBeenLastCalledWith({
      professionalId: "ana",
      intervals: [monday, early],
      expected: [monday],
    });
    expect(screen.getByRole("status").textContent).toBe("Horario guardado.");
    expect(field("Inicio lunes, intervalo 1").value).toBe("07:00");

    await save();
    expect(mocks.save).toHaveBeenLastCalledWith({
      professionalId: "ana",
      intervals: [early, monday],
      expected: [early, monday],
    });
  });

  it("removes an interval", async () => {
    render(<AvailabilityView professional={ANA} schedule={[monday]} />);

    await press("Quitar intervalo 1 del lunes");
    expect(screen.queryByLabelText("Inicio lunes, intervalo 1")).toBeNull();
    await save();

    expect(mocks.save).toHaveBeenCalledWith({ professionalId: "ana", intervals: [], expected: [monday] });
  });

  it.each(["Hay horarios que se superponen.", "El horario cambió mientras tanto. Recarga la página."])(
    "AC-06, AC-07: shows «%s» and keeps what was typed",
    async (error) => {
      mocks.save.mockResolvedValue({ ok: false, error });
      render(<AvailabilityView professional={ANA} schedule={[monday]} />);

      type("Fin lunes, intervalo 1", "11:00");
      await save();

      expect(screen.getByRole("alert").textContent).toBe(error);
      expect(field("Fin lunes, intervalo 1").value).toBe("11:00");
    },
  );

  it("shows the generic message when the call itself fails", async () => {
    mocks.save.mockRejectedValue(new Error("network"));
    render(<AvailabilityView professional={ANA} schedule={[monday]} />);

    await save();

    expect(screen.getByRole("alert").textContent).toBe("No se pudo completar la acción. Inténtalo de nuevo.");
  });

  it("AC-02: asks to choose a professional before editing", () => {
    render(<AvailabilityView professionals={[ANA, LUIS]} professional={null} schedule={[]} />);

    expect(screen.getByRole("heading", { level: 1, name: "Disponibilidad" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Profesional" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guardar horario" })).toBeNull();
  });

  it("says when there is no professional to choose", () => {
    render(<AvailabilityView professionals={[]} professional={null} schedule={[]} />);

    expect(screen.getByText("No hay profesionales registrados.")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("AC-02: navigates to the chosen professional", async () => {
    render(<AvailabilityView professionals={[ANA, LUIS]} professional={ANA} schedule={[]} />);

    fireEvent.click(screen.getByRole("combobox", { name: "Profesional" }));
    await flush();
    const option = screen.getByRole("option", { name: "Luis Paz" });
    fireEvent.pointerDown(option, { pointerType: "mouse" });
    fireEvent.click(option);
    await flush();

    expect(mocks.replace).toHaveBeenCalledWith("/dashboard/availability?professional=luis");
  });

  it("AC-02: starts over when the professional changes and saves for that one", async () => {
    const view = render(<AvailabilityView professionals={[ANA, LUIS]} professional={ANA} schedule={[monday]} />);
    type("Fin lunes, intervalo 1", "12:00");

    view.rerender(<AvailabilityView professionals={[ANA, LUIS]} professional={LUIS} schedule={[]} />);
    expect(screen.queryByLabelText("Fin lunes, intervalo 1")).toBeNull();
    await save();

    expect(mocks.save).toHaveBeenCalledWith({ professionalId: "luis", intervals: [], expected: [] });
  });
});
