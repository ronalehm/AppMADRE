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
// With two expired weeks: the next one already missed its deadline.
const lateNext = () => [{ ...weeks()[0], weekStart: "2026-12-28" }, ...weeks({ "2027-01-04": { locked: true } })];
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
const send = async (option = "Solo esta semana") => {
  await press("Enviar horario");
  await press(option);
};
const weekSelect = () => screen.getByRole("combobox", { name: "Semana" }) as HTMLButtonElement;
const openWeeks = async () => {
  fireEvent.click(weekSelect());
  await flush();
};
const chooseWeek = async (name: string) => {
  await openWeeks();
  const option = screen.getByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
  await flush();
};
const badges = () => Array.from(document.querySelectorAll('[data-slot="badge"]'), (badge) => badge.textContent);
const startOptions = () => within(screen.getByRole("group", { name: "Partir de" })).getAllByRole("button");
const pressed = (name: string) => button(name).getAttribute("aria-pressed");
const BLOCK = "lunes 11 ene, de 09:00 a 10:00";
const UNTIL_NOON = "lunes 11 ene, de 09:00 a 12:00";
const block = (name: string) => screen.queryByRole("button", { name });
// A click without a pointer is a keyboard activation: it opens the editor of the block.
const edit = (name: string, bound: "Inicio" | "Fin", value: string) => {
  fireEvent.click(button(name));
  type(bound, value);
};
const keys = (name: string, key: string, options: { shiftKey?: boolean } = {}) =>
  fireEvent.keyDown(button(name), { key, ...options });
const editor = () => screen.queryByRole("region", { name: "Editar bloque" });
const undoButton = () => screen.queryByRole("button", { name: "Deshacer" });
const copyTo = async (trigger: string, day: string) => {
  await press(trigger);
  await press(day);
  await press("Copiar");
};

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset().mockResolvedValue({ ok: true });
});

const show = (states = weeks(), props: Partial<Parameters<typeof AvailabilityView>[0]> = {}) =>
  render(<AvailabilityView professional={ANA} weeks={states} {...props} />);

describe("AvailabilityView", () => {
  it("opens on the first open week not sent, with its deadline and every state in the selector", async () => {
    show(weeks({ "2027-01-11": { status: "submitted", revision: 1, intervals: [monday] } }));

    expect(screen.getByRole("heading", { level: 1, name: "Mi horario" })).toBeTruthy();
    expect(weekSelect().textContent).toContain("18 al 24 ene");
    expect(badges()).toEqual(["Sin enviar"]);
    expect(screen.getByText("Envía antes del viernes 15 de enero a las 18:00.")).toBeTruthy();

    await openWeeks();
    expect(screen.getByRole("option", { name: "Semana del 11 al 17 ene, Enviada" })).toBeTruthy();
    expect(screen.getByRole("option", { name: EXPIRED })).toBeTruthy();
  });

  it("opens on the week asked for when it is shown", () => {
    show(weeks(), { initialWeek: "2027-01-25" });

    expect(weekSelect().textContent).toContain("25 al 31 ene");
  });

  it("AC-01: the usual schedule is loaded and sent in one press", async () => {
    show();

    expect(pressed("Mi horario habitual")).toBe("true");
    expect(screen.getByText("Habitual registrado.")).toBeTruthy();
    expect(block(BLOCK)).toBeTruthy();
    await send();

    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "submit",
      intervals: [monday],
      weeks: [{ weekStart: "2027-01-11", revision: 0 }],
    });
    expect(screen.getByRole("status").textContent).toBe("Horario enviado para 11 al 17 ene.");
    expect(badges()).toEqual(["Enviada"]);
    expect(screen.queryByRole("button", { name: "Guardar borrador" })).toBeNull();
    expect(screen.queryByText("Habitual registrado.")).toBeNull();
  });

  it("AC-01: sends again with the revision left by the first time, only raised by changes", async () => {
    show();
    await send();
    await send();
    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-11", revision: 1 }]);
    edit(BLOCK, "Fin", "11:00");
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

  it("AC-02: «4 semanas» sends to the consecutive ones and names what gets replaced", async () => {
    show(weeks({ "2027-01-25": { status: "draft", revision: 2, intervals: [friday] } }));

    await press("Enviar horario");
    expect(screen.getByText("Se reemplazará el horario de: 25 al 31 ene.")).toBeTruthy();
    await press("4 semanas");

    expect(mocks.save).toHaveBeenCalledTimes(1);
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

  it("AC-83: nothing is written until an option is chosen, and cancelling writes nothing", async () => {
    show();
    expect(screen.queryByText("Aplicar a")).toBeNull();

    await press("Enviar horario");
    expect(mocks.save).not.toHaveBeenCalled();
    await press("Cancelar");
    expect(screen.queryByRole("dialog")).toBeNull();

    await press("Enviar horario");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-83: the weeks offered stop before the first locked one", async () => {
    show(weeks({ "2027-01-25": { locked: true } }));

    await send("2 semanas");

    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([
      { weekStart: "2027-01-11", revision: 0 },
      { weekStart: "2027-01-18", revision: 0 },
    ]);
  });

  it("AC-83: the last shown week only offers itself", async () => {
    show(weeks(), { initialWeek: "2027-02-01" });

    await press("Enviar horario");

    expect(button("Solo esta semana")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /semanas$/ })).toBeNull();
  });

  it("AC-04: without a usual schedule starts empty and manual", () => {
    show(weeks({ "2027-01-11": { usual: null } }));

    expect(pressed("Desde cero")).toBe("true");
    expect(button("Mi horario habitual").disabled).toBe(true);
    expect(button("Semana anterior").disabled).toBe(true);
    expect(screen.queryByRole("button", { name: / de \d\d:\d\d a / })).toBeNull();
  });

  it("AC-04: says which week the usual schedule comes from", () => {
    show(weeks({ "2027-01-11": { usual: { intervals: [monday], from: "2026-12-28" } } }));

    expect(screen.getByText("Habitual: semana del 28 dic al 3 ene.")).toBeTruthy();
  });

  it("AC-05: each starting point replaces the screen without saving", async () => {
    show(weeks({ "2027-01-11": { previous: { intervals: [friday], from: "2027-01-04" } } }));

    await press("Semana anterior");
    expect(screen.getByText("Copiado de la semana del 4 al 10 ene.")).toBeTruthy();
    expect(block("viernes 15 ene, de 15:00 a 16:00")).toBeTruthy();

    await press("Desde cero");
    expect(block("viernes 15 ene, de 15:00 a 16:00")).toBeNull();
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();

    await press("Mi horario habitual");
    expect(block(BLOCK)).toBeTruthy();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-05: «Deshacer» brings back the edits and the option", async () => {
    show(weeks({ "2027-01-11": { previous: { intervals: [friday], from: "2027-01-04" } } }));
    edit(BLOCK, "Fin", "12:00");

    await press("Semana anterior");
    await press("Desde cero");
    await press("Deshacer");

    expect(block(UNTIL_NOON)).toBeTruthy();
    expect(pressed("Mi horario habitual")).toBe("true");
    expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
  });

  it("AC-05: offers to undo over stored content, with no option preselected", async () => {
    show(weeks({ "2027-01-11": { status: "draft", revision: 1, intervals: [early] } }));

    for (const name of ["Mi horario habitual", "Semana anterior", "Desde cero"]) {
      expect(pressed(name)).toBe("false");
    }
    await press("Mi horario habitual");
    await press("Deshacer");

    expect(block("lunes 11 ene, de 07:00 a 08:00")).toBeTruthy();
    expect(pressed("Mi horario habitual")).toBe("false");
  });

  it("AC-06: saves a draft of the week being edited only", async () => {
    show();
    await press("Guardar borrador");

    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "draft",
      intervals: [monday],
      weeks: [{ weekStart: "2027-01-11", revision: 0 }],
    });
    expect(screen.getByRole("status").textContent).toBe("Borrador guardado.");
    expect(badges()).toEqual(["Borrador"]);
  });

  it("AC-07: an expired week is read only", async () => {
    show(weeks({ "2027-01-04": { status: "draft", revision: 1, intervals: [early] } }));

    await chooseWeek("Semana del 4 al 10 ene, Borrador, Plazo vencido");

    expect(badges()).toEqual(["Borrador", "Plazo vencido"]);
    expect(screen.queryByRole("group", { name: "Partir de" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ayuda del calendario" })).toBeNull();
    await press("Ver las 24 horas");
    expect(pressed("Ver las 24 horas")).toBe("true");

    expect(screen.getByText("07:00 a 08:00")).toBeTruthy();
    expect(
      screen.getByText("El plazo de la semana del 4 al 10 ene venció. Pide a recepción que lo cargue."),
    ).toBeTruthy();
    expect(screen.getByText("lunes 4 ene, de 07:00 a 08:00")).toBeTruthy();
    fireEvent.click(screen.getByText("07:00 a 08:00"));
    expect(editor()).toBeNull();
    for (const name of [
      "Enviar horario",
      "Guardar borrador",
      "Desde cero",
      "Agregar horario el lunes 4 ene",
      "Copiar a… el horario del lunes 4 ene",
      "lunes 4 ene, de 07:00 a 08:00",
      "Deshacer",
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("AC-08: staff can load an expired week, with neutral texts", async () => {
    show(weeks({}, true), { professionals: [ANA, LUIS] });

    expect(screen.queryByRole("button", { name: "Mi horario habitual" })).toBeNull();
    expect(button("Horario habitual")).toBeTruthy();
    await chooseWeek(EXPIRED);
    expect(screen.getByText("El plazo de esta semana venció.")).toBeTruthy();
    await send();

    expect(mocks.save.mock.lastCall?.[0].weeks).toEqual([{ weekStart: "2027-01-04", revision: 0 }]);
  });

  it.each(["Hay horarios que se superponen.", "El horario cambió mientras tanto. Recarga la página."])(
    "AC-03, AC-09: shows «%s» and keeps what was typed",
    async (error) => {
      mocks.save.mockResolvedValue({ ok: false, error });
      show();

      edit(BLOCK, "Fin", "11:00");
      await send();

      expect(screen.getByRole("alert").textContent).toBe(error);
      expect(block("lunes 11 ene, de 09:00 a 11:00")).toBeTruthy();
      expect(badges()).toEqual(["Sin enviar"]);
    },
  );

  it("shows the generic message when the call itself fails", async () => {
    mocks.save.mockRejectedValue(new Error("network"));
    show();

    await send();

    expect(screen.getByRole("alert").textContent).toBe("No se pudo completar la acción. Inténtalo de nuevo.");
  });

  it("AC-03: the editor does not apply an incomplete interval", async () => {
    show();
    edit(BLOCK, "Fin", "");
    expect(screen.getByRole("alert").textContent).toBe("Completa la hora de inicio y de fin.");

    await send();

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([monday]);
  });

  it("AC-12: warns before sending an empty week", async () => {
    show();

    await press(BLOCK);
    await press("Quitar");
    await press("Enviar horario");
    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
    await press("Solo esta semana");

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([]);
    expect(badges()).toEqual(["Enviada"]);
  });

  it("AC-13: changing week without edits does not ask", async () => {
    show();

    await chooseWeek("Semana del 18 al 24 ene, Sin enviar");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(weekSelect().textContent).toContain("18 al 24 ene");
  });

  it("AC-13: changing week with edits asks; cancelling keeps them", async () => {
    show();
    edit(BLOCK, "Fin", "12:00");

    await chooseWeek("Semana del 18 al 24 ene, Sin enviar");
    await press("Cancelar");
    expect(block(UNTIL_NOON)).toBeTruthy();

    await chooseWeek("Semana del 18 al 24 ene, Sin enviar");
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cambiar de semana" }));
    await flush();

    expect(block("lunes 18 ene, de 09:00 a 10:00")).toBeTruthy();
    expect(editor()).toBeNull();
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
    expect(screen.queryByRole("group", { name: "Partir de" })).toBeNull();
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
    edit(BLOCK, "Fin", "12:00");

    view.rerender(<AvailabilityView professionals={[ANA, LUIS]} professional={LUIS} weeks={weeks({}, true)} />);
    expect(block(BLOCK)).toBeTruthy();
    await send();

    expect(mocks.save.mock.lastCall?.[0].professionalId).toBe("luis");
  });
});

describe("AvailabilityView header", () => {
  const sent = (status: "draft" | "submitted") =>
    weeks({ "2027-01-11": { status, revision: 1, intervals: [monday] } });
  const MISSING = "Falta enviar tu horario del 11 al 17 ene. Vence el viernes 8 de enero a las 18:00.";

  it.each([
    ["draft", "Borrador"],
    ["submitted", "Enviada"],
  ] as const)("AC-90: a %s week with changes says «Cambios sin enviar» until undone", async (status, label) => {
    show(sent(status), { initialWeek: "2027-01-11" });
    expect(badges()).toEqual([label]);

    edit(BLOCK, "Fin", "12:00");
    expect(badges()).toEqual(["Cambios sin enviar"]);

    await press("Deshacer");
    expect(badges()).toEqual([label]);
  });

  it("AC-90: a week without a record stays «Sin enviar» with changes", () => {
    show();
    edit(BLOCK, "Fin", "12:00");

    expect(badges()).toEqual(["Sin enviar"]);
  });

  it("AC-90: a sent open week says until when it can be updated", () => {
    show(sent("submitted"), { initialWeek: "2027-01-11" });

    expect(screen.getByText("Puedes actualizarlo hasta el viernes 8 de enero a las 18:00.")).toBeTruthy();
  });

  it("AC-90: «Enviar horario» is the only filled button, with the draft beside it", () => {
    show();
    const filled = screen
      .getAllByRole("button")
      .filter((item) => item.dataset.slot === "button" && item.classList.contains("bg-primary"));

    expect(filled).toEqual([button("Enviar horario")]);
    expect(button("Guardar borrador").parentElement).toBe(button("Enviar horario").parentElement);
  });

  it("AC-91: a sent week offers no draft", () => {
    show(sent("submitted"), { initialWeek: "2027-01-11" });

    expect(button("Enviar horario")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guardar borrador" })).toBeNull();
  });

  it("AC-92: «Partir de» is one segmented control with short texts for narrow screens", () => {
    show();

    expect(startOptions().map((item) => item.getAttribute("aria-label"))).toEqual([
      "Mi horario habitual",
      "Semana anterior",
      "Desde cero",
    ]);
    expect(within(button("Mi horario habitual")).getByText("Habitual").className).toContain("sm:hidden");
    expect(within(button("Semana anterior")).getByText("Anterior").className).toContain("sm:hidden");
    expect(button("Semana anterior").disabled).toBe(true);
  });

  it("AC-94: reminds of the next week while another is on screen, and opens it", async () => {
    show(weeks(), { initialWeek: "2027-01-25" });
    expect(screen.getByText(MISSING)).toBeTruthy();

    await press("Ver semana");

    expect(weekSelect().textContent).toContain("11 al 17 ene");
    expect(screen.queryByText(MISSING)).toBeNull();
    // Its button is gone: the focus stays on the week.
    expect(document.activeElement).toBe(weekSelect());
  });

  it("AC-94: «Ver semana» asks before losing changes", async () => {
    show(weeks(), { initialWeek: "2027-01-25" });
    edit("lunes 25 ene, de 09:00 a 10:00", "Fin", "12:00");

    await press("Ver semana");
    await press("Cancelar");

    expect(block("lunes 25 ene, de 09:00 a 12:00")).toBeTruthy();
  });

  it("AC-94: says the deadline of the next week passed", () => {
    show(lateNext());

    expect(
      screen.getByText("Falta enviar tu horario del 4 al 10 ene. El plazo venció. Pide a recepción que lo cargue."),
    ).toBeTruthy();
  });

  it.each([
    ["it is sent", sent("submitted"), { initialWeek: "2027-01-25" }],
    ["it is on screen", weeks(), { initialWeek: "2027-01-11" }],
    ["it is another professional's", weeks({}, true), { professionals: [ANA, LUIS], initialWeek: "2027-01-25" }],
  ])("AC-94: no reminder when %s", (_, states, props) => {
    show(states, props);

    expect(screen.queryByText(/^Falta enviar/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver semana" })).toBeNull();
  });
});

describe("AvailabilityView calendar", () => {
  it.each([
    ["adding", () => fireEvent.click(button("Agregar horario el lunes 11 ene")), "lunes 11 ene, de 10:00 a 10:40"],
    ["moving", () => keys(BLOCK, "ArrowDown"), "lunes 11 ene, de 09:20 a 10:20"],
    ["moving to another day", () => keys(BLOCK, "ArrowRight"), "martes 12 ene, de 09:00 a 10:00"],
    ["resizing", () => keys(BLOCK, "ArrowDown", { shiftKey: true }), "lunes 11 ene, de 09:00 a 10:20"],
  ])("AC-38: undoes %s", async (_, change, result) => {
    show();
    expect(undoButton()).toBeNull();

    change();
    await flush();
    expect(block(result)).toBeTruthy();
    await press("Deshacer");

    expect(block(result)).toBeNull();
    expect(block(BLOCK)).toBeTruthy();
    expect(undoButton()).toBeNull();
    expect(document.activeElement?.textContent).toBe("Cambio deshecho.");
  });

  it("AC-38: undoes removing with the keyboard", async () => {
    show();
    keys(BLOCK, "Delete");
    await press("Deshacer");

    expect(block(BLOCK)).toBeTruthy();
  });

  it("AC-38: undoes «Quitar» of the editor, which leaves the focus on «Agregar»", async () => {
    show();
    await press(BLOCK);
    await press("Quitar");

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button("Agregar horario el lunes 11 ene"));
    await press("Deshacer");
    expect(block(BLOCK)).toBeTruthy();
  });

  it("AC-38: consecutive edits of one block in the editor are undone at once", async () => {
    show();
    edit(BLOCK, "Fin", "11:00");
    type("Fin", "12:00");
    type("Inicio", "08:00");

    await press("Deshacer");

    expect(block(BLOCK)).toBeTruthy();
    expect(editor()).toBeNull();
  });

  it("AC-38: reopening the editor starts another change", async () => {
    show();
    edit(BLOCK, "Fin", "11:00");
    await press("Cerrar");
    edit("lunes 11 ene, de 09:00 a 11:00", "Fin", "12:00");

    await press("Deshacer");

    expect(block("lunes 11 ene, de 09:00 a 11:00")).toBeTruthy();
  });

  it("AC-38: typing back the original value leaves nothing to undo", () => {
    show();
    edit(BLOCK, "Fin", "11:00");
    type("Fin", "10:00");

    expect(undoButton()).toBeNull();
  });

  it("AC-38: copies a block from the editor, and undoes it", async () => {
    show();
    await press(BLOCK);

    await copyTo("Copiar a…", "Martes 12 ene");
    expect(block("martes 12 ene, de 09:00 a 10:00")).toBeTruthy();
    await press("Deshacer");

    expect(block("martes 12 ene, de 09:00 a 10:00")).toBeNull();
    expect(block(BLOCK)).toBeTruthy();
  });

  it("AC-38: copies a day, and undoes it", async () => {
    show();
    await copyTo("Copiar a… el horario del lunes 11 ene", "Miércoles 13 ene");

    expect(block("miércoles 13 ene, de 09:00 a 10:00")).toBeTruthy();
    await press("Deshacer");
    expect(block("miércoles 13 ene, de 09:00 a 10:00")).toBeNull();
  });

  it("closes the editor when a copy replaces the selected block", async () => {
    const tuesday = { weekday: 2, start: "15:00", end: "16:00" };
    show(weeks({ "2027-01-11": { usual: { intervals: [monday, tuesday], from: "recurring" } } }));
    await press("martes 12 ene, de 15:00 a 16:00");

    await copyTo("Copiar a… el horario del lunes 11 ene", "Martes 12 ene");

    expect(editor()).toBeNull();
  });

  it("AC-38: a copy that changes nothing offers nothing to undo", async () => {
    show(weeks({ "2027-01-11": { usual: { intervals: [monday, { ...monday, weekday: 2 }], from: "recurring" } } }));

    await copyTo("Copiar a… el horario del lunes 11 ene", "Martes 12 ene");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(undoButton()).toBeNull();
  });

  it.each([
    ["Enviar horario", () => send()],
    ["Guardar borrador", () => press("Guardar borrador")],
  ])("AC-38: not offered after «%s»", async (_, save) => {
    show();
    keys(BLOCK, "ArrowDown");

    await save();

    expect(undoButton()).toBeNull();
  });

  it("AC-38: not offered after changing week", async () => {
    show();
    keys(BLOCK, "ArrowDown");

    await chooseWeek("Semana del 18 al 24 ene, Sin enviar");
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cambiar de semana" }));
    await flush();

    expect(undoButton()).toBeNull();
  });

  it("AC-34: opening a block focuses «Inicio», and Escape returns to the block", async () => {
    show();
    await press(BLOCK);
    expect(document.activeElement).toBe(field("Inicio"));

    fireEvent.keyDown(field("Inicio"), { key: "Escape" });

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button(BLOCK));
  });

  it.each([
    ["Copiar a… el horario del lunes 11 ene", false],
    ["Copiar a…", true],
  ])("AC-34: cancelling the copy opened with «%s» returns the focus to it", async (name, fromBlock) => {
    show();
    if (fromBlock) await press(BLOCK);
    button(name).focus();
    await press(name);

    await press("Cancelar");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button(name));
  });

  const announced = () => document.querySelector('p[aria-live="polite"]')!.textContent;
  const OVERLAP = "Ese horario se superpone con otro del lunes 11 ene.";
  const noon = { weekday: 1, start: "10:00", end: "11:00" };
  const crowded = () => show(weeks({ "2027-01-11": { usual: { intervals: [monday, noon], from: "recurring" } } }));

  it("AC-34: announces the changes of the editor, over a previous error", async () => {
    crowded();
    keys(BLOCK, "ArrowDown");
    expect(announced()).toBe(OVERLAP);

    edit(BLOCK, "Inicio", "08:00");

    expect(announced()).toBe("lunes 11 ene, de 08:00 a 10:00.");
  });

  it("AC-34: announces «Quitar»", async () => {
    show();
    await press(BLOCK);
    await press("Quitar");

    expect(announced()).toBe(`Quitado: ${BLOCK}.`);
  });

  it("AC-34: announces every copy", async () => {
    show();
    await press(BLOCK);
    await press("Copiar a…");
    await press("Martes 12 ene");
    await press("Jueves 14 ene");
    await press("Copiar");

    expect(announced()).toBe("martes 12 ene, de 09:00 a 10:00; jueves 14 ene, de 09:00 a 10:00.");
  });

  it.each(["Deshacer", "Desde cero"])("AC-34: «%s» clears an old error", async (name) => {
    crowded();
    edit(BLOCK, "Inicio", "08:00");
    keys("lunes 11 ene, de 08:00 a 10:00", "ArrowDown");
    expect(announced()).toBe(OVERLAP);

    await press(name);

    expect(announced()).toBe("");
  });

  it("keeps the selected block in view under the editor", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    show();

    await press(BLOCK);

    expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(scroll.mock.contexts.at(-1)).toBe(button(BLOCK));
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("AC-40: nothing can be edited while saving", async () => {
    mocks.save.mockReturnValue(new Promise(() => {}));
    show();
    await press(BLOCK);

    await send();

    expect(editor()).toBeNull();
    expect(weekSelect().disabled).toBe(true);
    expect(block(BLOCK)).toBeNull();
    expect(screen.queryByRole("button", { name: "Agregar horario el lunes 11 ene" })).toBeNull();
  });
});
