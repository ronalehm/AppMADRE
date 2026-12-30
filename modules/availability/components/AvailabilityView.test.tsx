import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ save: vi.fn(), replace: vi.fn() }));

vi.mock("../actions/availability.actions", () => ({ saveWeeksAction: mocks.save }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

import type { WeekState } from "../types/availability.types";
import { AvailabilityView } from "./AvailabilityView";

const ANA = { id: "ana", name: "Ana Ruiz" };
const LUIS = { id: "luis", name: "Luis Paz" };
const monday = { weekday: 1, start: "09:00", end: "10:00" };
const early = { weekday: 1, start: "07:00", end: "08:00" };
const friday = { weekday: 5, start: "15:00", end: "16:00" };

// The week in course (expired) and the 4 open ones.
const STARTS = ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01"];
const EXPIRED = "Semana del 4 al 10 ene, Sin enviar, Plazo vencido";

function weeks(changes: Record<string, Partial<WeekState>> = {}, staff = false): WeekState[] {
  return STARTS.map((weekStart, index) => ({
    weekStart,
    deadline: "",
    status: "none",
    revision: 0,
    intervals: [],
    usual: { intervals: [monday], from: "recurring" },
    previous: null,
    locked: !staff && index === 0,
    ...changes[weekStart],
  }));
}

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const press = async (name: string) => {
  fireEvent.click(button(name));
  await flush();
};
const send = () => press("Enviar horario");
const pressed = (name: string) => button(name).getAttribute("aria-pressed");
const START = "Inicio lunes 11 ene, intervalo 1";
const END = "Fin lunes 11 ene, intervalo 1";

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset().mockResolvedValue({ ok: true });
});

const show = (states = weeks(), props: Partial<Parameters<typeof AvailabilityView>[0]> = {}) =>
  render(<AvailabilityView professional={ANA} weeks={states} {...props} />);

describe("AvailabilityView", () => {
  it("opens on the first open week not sent, with its deadline", () => {
    show(weeks({ "2027-01-11": { status: "submitted", revision: 1, intervals: [monday] } }));

    expect(screen.getByRole("heading", { level: 1, name: "Mi horario" })).toBeTruthy();
    expect(pressed("Semana del 18 al 24 ene, Sin enviar")).toBe("true");
    expect(screen.getByText("Envía antes del viernes 15 de enero a las 18:00.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Semana del 11 al 17 ene, Enviada" })).toBeTruthy();
    expect(screen.getByRole("button", { name: EXPIRED })).toBeTruthy();
  });

  it("opens on the week asked for when it is shown", () => {
    show(weeks(), { initialWeek: "2027-01-25" });

    expect(pressed("Semana del 25 al 31 ene, Sin enviar")).toBe("true");
  });

  it("AC-01: the usual schedule is loaded and sent in one press", async () => {
    show();

    expect(pressed("Mi horario habitual")).toBe("true");
    expect(screen.getByText("Tu horario habitual registrado. Aún no enviado.")).toBeTruthy();
    expect(field(START).value).toBe("09:00");
    await send();

    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "submit",
      intervals: [monday],
      weeks: [{ weekStart: "2027-01-11", revision: 0 }],
    });
    expect(screen.getByRole("status").textContent).toBe("Horario enviado para 11 al 17 ene.");
    expect(pressed("Semana del 11 al 17 ene, Enviada")).toBe("true");
    expect(screen.queryByRole("button", { name: "Guardar borrador" })).toBeNull();
    expect(screen.queryByText("Tu horario habitual registrado. Aún no enviado.")).toBeNull();
  });

  it("AC-01: sends again with the revision left by the first time, only raised by changes", async () => {
    show();
    await send();
    await send();
    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-11", revision: 1 }]);
    type(END, "11:00");
    await send();
    await send();
    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-11", revision: 2 }]);
  });

  it("takes the weeks the server sends after saving", async () => {
    const view = show();
    view.rerender(
      <AvailabilityView
        professional={ANA}
        weeks={weeks({ "2027-01-11": { status: "submitted", revision: 7, intervals: [monday] } })}
      />,
    );
    await send();

    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-11", revision: 7 }]);
  });

  it("AC-02: «Las 4 semanas» applies to the open ones and names what gets replaced", async () => {
    show(weeks({ "2027-01-25": { status: "draft", revision: 2, intervals: [friday] } }));

    await press("Las 4 semanas");
    expect(screen.getByText("Se reemplazará el horario de: 25 al 31 ene.")).toBeTruthy();
    await send();

    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([
      { weekStart: "2027-01-11", revision: 0 },
      { weekStart: "2027-01-18", revision: 0 },
      { weekStart: "2027-01-25", revision: 2 },
      { weekStart: "2027-02-01", revision: 0 },
    ]);
    expect(screen.getByRole("status").textContent).toBe(
      "Horario enviado para 11 al 17 ene, 18 al 24 ene, 25 al 31 ene, 1 al 7 feb.",
    );
  });

  it("AC-02: does not send without weeks or with more than four", async () => {
    show(weeks({}, true));

    await press("Aplicar a la semana del 11 al 17 ene");
    expect(button("Enviar horario").disabled).toBe(true);

    await press("Las 4 semanas");
    await press("Aplicar a la semana del 4 al 10 ene");
    expect(button("Enviar horario").disabled).toBe(true);
    expect(screen.getByText("Elige de 1 a 4 semanas.")).toBeTruthy();
  });

  it("AC-04: without a usual schedule starts empty and manual", () => {
    show(weeks({ "2027-01-11": { usual: null } }));

    expect(pressed("Armar manualmente")).toBe("true");
    expect(button("Mi horario habitual").disabled).toBe(true);
    expect(button("Semana anterior").disabled).toBe(true);
    expect(screen.queryByLabelText(START)).toBeNull();
  });

  it("AC-04: says which week the usual schedule comes from", () => {
    show(weeks({ "2027-01-11": { usual: { intervals: [monday], from: "2026-12-28" } } }));

    expect(
      screen.getByText("Tu horario habitual, tomado de la semana del 28 dic al 3 ene. Aún no enviado."),
    ).toBeTruthy();
  });

  it("AC-05: each starting point replaces the screen without saving", async () => {
    show(weeks({ "2027-01-11": { previous: { intervals: [friday], from: "2027-01-04" } } }));

    await press("Semana anterior");
    expect(screen.getByText("Copiado de la semana del 4 al 10 ene. Aún no enviado.")).toBeTruthy();
    expect(field("Inicio viernes 15 ene, intervalo 1").value).toBe("15:00");

    await press("Armar manualmente");
    expect(screen.queryByLabelText("Inicio viernes 15 ene, intervalo 1")).toBeNull();
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();

    await press("Mi horario habitual");
    expect(field(START).value).toBe("09:00");
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-05: «Deshacer» brings back the edits and the option", async () => {
    show(weeks({ "2027-01-11": { previous: { intervals: [friday], from: "2027-01-04" } } }));
    type(END, "12:00");

    await press("Semana anterior");
    await press("Armar manualmente");
    await press("Deshacer");

    expect(field(END).value).toBe("12:00");
    expect(pressed("Mi horario habitual")).toBe("true");
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
  });

  it("AC-05: offers to undo over stored content, with no option preselected", async () => {
    show(weeks({ "2027-01-11": { status: "draft", revision: 1, intervals: [early] } }));

    for (const name of ["Mi horario habitual", "Semana anterior", "Armar manualmente"]) {
      expect(pressed(name)).toBe("false");
    }
    await press("Mi horario habitual");
    await press("Deshacer");

    expect(field(START).value).toBe("07:00");
    expect(pressed("Mi horario habitual")).toBe("false");
  });

  it("AC-06: saves a draft of the week being edited only", async () => {
    show();
    await press("Las 4 semanas");
    await press("Guardar borrador");

    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "draft",
      intervals: [monday],
      weeks: [{ weekStart: "2027-01-11", revision: 0 }],
    });
    expect(screen.getByRole("status").textContent).toBe("Borrador guardado.");
    expect(pressed("Semana del 11 al 17 ene, Borrador")).toBe("true");
  });

  it("AC-07: an expired week is read only", async () => {
    show(weeks({ "2027-01-04": { status: "draft", revision: 1, intervals: [early] } }));

    await press("Semana del 4 al 10 ene, Borrador, Plazo vencido");

    expect(screen.getByText("07:00 a 08:00")).toBeTruthy();
    expect(
      screen.getByText("El plazo de la semana del 4 al 10 ene venció. Pide a recepción que lo cargue."),
    ).toBeTruthy();
    expect(screen.queryByLabelText(/^(Inicio|Fin) /)).toBeNull();
    for (const name of ["Enviar horario", "Guardar borrador", "Armar manualmente", "Agregar intervalo el lunes 4 ene"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("AC-08: staff can load an expired week, with neutral texts", async () => {
    show(weeks({}, true), { professionals: [ANA, LUIS] });

    expect(screen.queryByRole("button", { name: "Mi horario habitual" })).toBeNull();
    expect(screen.getByText("Horario habitual registrado. Aún no enviado.")).toBeTruthy();
    await press(EXPIRED);
    expect(screen.getByText("El plazo de esta semana venció.")).toBeTruthy();
    await send();

    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-04", revision: 0 }]);
  });

  it.each(["Hay horarios que se superponen.", "El horario cambió mientras tanto. Recarga la página."])(
    "AC-03, AC-09: shows «%s» and keeps what was typed",
    async (error) => {
      mocks.save.mockResolvedValue({ ok: false, error });
      show();

      type(END, "11:00");
      await send();

      expect(screen.getByRole("alert").textContent).toBe(error);
      expect(field(END).value).toBe("11:00");
      expect(pressed("Semana del 11 al 17 ene, Sin enviar")).toBe("true");
    },
  );

  it("shows the generic message when the call itself fails", async () => {
    mocks.save.mockRejectedValue(new Error("network"));
    show();

    await send();

    expect(screen.getByRole("alert").textContent).toBe("No se pudo completar la acción. Inténtalo de nuevo.");
  });

  it("AC-03: does not send an incomplete interval", async () => {
    show();
    await press("Agregar intervalo el lunes 11 ene");

    await send();

    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-12: warns before sending an empty week", async () => {
    show();

    await press("Quitar intervalo 1 del lunes 11 ene");
    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
    await send();

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([]);
    expect(pressed("Semana del 11 al 17 ene, Enviada")).toBe("true");
  });

  it("AC-13: changing week without edits does not ask", async () => {
    show();

    await press("Semana del 18 al 24 ene, Sin enviar");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(pressed("Semana del 18 al 24 ene, Sin enviar")).toBe("true");
  });

  it("AC-13: changing week with edits asks; cancelling keeps them", async () => {
    show();
    type(END, "12:00");

    await press("Semana del 18 al 24 ene, Sin enviar");
    await press("Cancelar");
    expect(field(END).value).toBe("12:00");

    await press("Semana del 18 al 24 ene, Sin enviar");
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cambiar de semana" }));
    await flush();

    expect(field("Fin lunes 18 ene, intervalo 1").value).toBe("10:00");
  });

  it("asks to choose a professional before editing", () => {
    show([], { professionals: [ANA, LUIS], professional: null });

    expect(screen.getByRole("heading", { level: 1, name: "Disponibilidad" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Profesional" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Enviar horario" })).toBeNull();
  });

  it("says when there is no professional to choose", () => {
    show([], { professionals: [], professional: null });

    expect(screen.getByText("No hay profesionales registrados.")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("navigates to the chosen professional", async () => {
    show(weeks({}, true), { professionals: [ANA, LUIS] });

    fireEvent.click(screen.getByRole("combobox", { name: "Profesional" }));
    await flush();
    const option = screen.getByRole("option", { name: "Luis Paz" });
    fireEvent.pointerDown(option, { pointerType: "mouse" });
    fireEvent.click(option);
    await flush();

    expect(mocks.replace).toHaveBeenCalledWith("/dashboard/availability?professional=luis");
  });

  it("starts over when the professional changes and saves for that one", async () => {
    const view = show(weeks({}, true), { professionals: [ANA, LUIS] });
    type(END, "12:00");

    view.rerender(<AvailabilityView professionals={[ANA, LUIS]} professional={LUIS} weeks={weeks({}, true)} />);
    expect(field(END).value).toBe("10:00");
    await send();

    expect(mocks.save.mock.lastCall?.[0].professionalId).toBe("luis");
  });
});
