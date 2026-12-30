import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ save: vi.fn(), replace: vi.fn() }));

vi.mock("../actions/availability.actions", () => ({ saveWeeksAction: mocks.save }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

import type { ActionResult, WeekState } from "../types/availability.types";
import { addDays } from "../utils/weeks";
import { AvailabilityView } from "./AvailabilityView";

const ANA = { id: "ana", name: "Ana Ruiz" };
const LUIS = { id: "luis", name: "Luis Paz" };
const monday = { weekday: 1, start: "09:00", end: "10:00" };
const early = { weekday: 1, start: "07:00", end: "08:00" };
const friday = { weekday: 5, start: "15:00", end: "16:00" };

// The 8 past weeks, the one in course (expired) and the 4 open ones.
const CURRENT = "2027-01-04";
const WEEK = "2027-01-11";
const PAST = "2026-12-28";
const OLDEST = "2026-11-09";
const LAST = "2027-02-01";
const STARTS = Array.from({ length: 13 }, (_, index) => addDays(OLDEST, index * 7));

type Changes = Record<string, Partial<WeekState>>;

function weeks(changes: Changes = {}, staff = false): WeekState[] {
  return STARTS.map((weekStart) => {
    const past = weekStart < CURRENT;
    return {
      weekStart,
      deadline: "",
      status: "none",
      revision: 0,
      intervals: [],
      usual: past ? null : { intervals: [monday], from: "recurring" },
      previous: null,
      locked: past || (!staff && weekStart === CURRENT),
      submittedAt: null,
      past,
      ...changes[weekStart],
    };
  });
}

// 21:05 UTC of 2 January is 16:05 in Lima.
const SENT_AT = "2027-01-02T21:05:00.000Z";
const SENT_TEXT = "Enviada el 2 de enero a las 16:05.";
const submitted = (over: Partial<WeekState> = {}): Partial<WeekState> => ({
  status: "submitted",
  revision: 1,
  intervals: [monday],
  submittedAt: SENT_AT,
  ...over,
});
const drafted = (over: Partial<WeekState> = {}): Partial<WeekState> => ({
  status: "draft",
  revision: 1,
  intervals: [monday],
  ...over,
});
const STAFF = { professionals: [ANA, LUIS] };

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const noButton = (name: string | RegExp) => expect(screen.queryByRole("button", { name })).toBeNull();
const press = async (name: string) => {
  fireEvent.click(button(name));
  await flush();
};
const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true";

const confirmSend = async (action = "Enviar horario") => {
  await press(action);
  await press("Confirmar");
};
const send = async (action?: string) => {
  await confirmSend(action);
  await press("Cerrar");
};

const openMenu = () => press("Más opciones");
// Plain and checkable ones, in order.
const allItems = () => Array.from(screen.getByRole("menu").querySelectorAll<HTMLElement>('[role^="menuitem"]'));
const menuItems = () => allItems().map((item) => item.textContent);
const menuItem = (name: string) => allItems().find((item) => item.textContent === name)!;
const pick = async (name: string) => {
  await openMenu();
  fireEvent.click(menuItem(name));
  await flush();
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
const scope = () => screen.queryByRole("group", { name: "Enviar a" });
const REPEAT_4 = "Repetir 4 semanas, del 11 ene al 7 feb";
const pressed = (name: string) => button(name).getAttribute("aria-pressed");
const lastWeeks = () => mocks.save.mock.lastCall?.[0].weeks;

const BLOCK = "lunes 11 ene, de 09:00 a 10:00";
const UNTIL_NOON = "lunes 11 ene, de 09:00 a 12:00";
const ADD = "Agregar horario el lunes 11 ene";
const block = (name: string) => screen.queryByRole("button", { name });
const blocks = () => document.querySelectorAll("[data-block]").length;
// A click without a pointer is a keyboard activation: it opens the editor of the block.
const edit = async (name: string, bound: "Inicio" | "Fin", value: string) => {
  await press(name);
  type(bound, value);
  await press("Aplicar");
};
const keys = (name: string, key: string, options: { shiftKey?: boolean } = {}) =>
  fireEvent.keyDown(button(name), { key, ...options });
const editor = () => screen.queryByRole("dialog", { name: "Editar horario" });
const undoButton = () => screen.queryByRole("button", { name: "Deshacer" });
const copyTo = async (trigger: string, day: string) => {
  await press(trigger);
  await press(day);
  await press("Copiar");
};

// An action that stays pending until the test settles it.
function pendingSave() {
  const { promise, resolve } = Promise.withResolvers<ActionResult>();
  mocks.save.mockReturnValue(promise);
  return async (result: ActionResult = { ok: true }) => {
    resolve(result);
    await flush();
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset().mockResolvedValue({ ok: true });
});

type Props = Partial<Parameters<typeof AvailabilityView>[0]>;
const view = (states: WeekState[], props: Props = {}) => (
  <AvailabilityView professional={ANA} weeks={states} {...props} />
);
const show = (states = weeks(), props: Props = {}) => {
  const { rerender } = render(view(states, props));
  return { read: (next: WeekState[], nextProps = props) => rerender(view(next, nextProps)) };
};

describe("AvailabilityView", () => {
  it("opens on the first open week not sent, with its deadline and every state in the selector", async () => {
    show(weeks({ [WEEK]: submitted() }));

    expect(screen.getByRole("heading", { level: 1, name: "Mi horario" })).toBeTruthy();
    expect(weekSelect().textContent).toContain("18 al 24 ene");
    expect(badges()).toEqual(["Sin enviar"]);
    expect(screen.getByText("Envía antes del viernes 15 de enero a las 18:00.")).toBeTruthy();

    await openWeeks();
    expect(screen.getAllByRole("option")).toHaveLength(13);
    expect(screen.getByRole("option", { name: "Semana del 11 al 17 ene, Enviada" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Semana del 4 al 10 ene, Sin enviar, Plazo vencido" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Semana del 28 dic al 3 ene, Sin registro" })).toBeTruthy();
  });

  it("opens on the week asked for when it is shown", () => {
    show(weeks(), { initialWeek: "2027-01-25" });

    expect(weekSelect().textContent).toContain("25 al 31 ene");
  });

  it("AC-01, AC-110: the usual schedule is loaded and sent with «Enviar horario» and «Confirmar»", async () => {
    show();
    expect(block(BLOCK)).toBeTruthy();

    await press("Enviar horario");
    expect(mocks.save).not.toHaveBeenCalled();
    await press("Confirmar");

    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "submit",
      intervals: [monday],
      weeks: [{ weekStart: WEEK, revision: 0 }],
    });
    expect(screen.getByText("Recepción ya ve este horario")).toBeTruthy();
    expect(screen.getByText("Horario enviado para 11 al 17 ene.")).toBeTruthy();

    await press("Cerrar");
    expect(badges()).toEqual(["Enviada"]);
    noButton("Enviar horario");
    noButton(ADD);
    // The dialog already said it.
    expect(screen.queryByText("Horario enviado para 11 al 17 ene.")).toBeNull();
  });

  it("AC-01: sends again with the revision left by the first time, only raised by changes", async () => {
    show();
    await send();
    await press("Editar semana");
    await send("Enviar cambios");
    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 1 }]);

    await press("Editar semana");
    await edit(BLOCK, "Fin", "11:00");
    await send("Enviar cambios");
    await press("Editar semana");
    await send("Enviar cambios");
    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 2 }]);
  });

  it("takes the weeks the server sends after saving", async () => {
    const { read } = show();
    read(weeks({ [WEEK]: drafted({ revision: 7 }) }));
    await send();

    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 7 }]);
  });

  it("AC-06: saves a draft of the week being edited only", async () => {
    show();
    await press(REPEAT_4);
    await pick("Guardar borrador");

    expect(mocks.save).toHaveBeenCalledWith({
      professionalId: "ana",
      intent: "draft",
      intervals: [monday],
      weeks: [{ weekStart: WEEK, revision: 0 }],
    });
    expect(screen.getByText("Borrador guardado.").getAttribute("role")).toBe("status");
    expect(badges()).toEqual(["Borrador"]);
    expect(screen.getByText("Cargada con tu borrador.")).toBeTruthy();
    // It stays editable, and the scope as it was.
    expect(button(ADD)).toBeTruthy();
    expect(pressed(REPEAT_4)).toBe("true");
  });

  it.each([
    ["the error of the action", () => mocks.save.mockResolvedValue({ ok: false, error: "Falló." }), "Falló."],
    [
      "the generic one when the call fails",
      () => mocks.save.mockRejectedValue(new Error("network")),
      "No se pudo completar la acción. Inténtalo de nuevo.",
    ],
  ])("AC-06: a draft that fails shows %s and keeps what was edited", async (_, fail, message) => {
    fail();
    show();
    await edit(BLOCK, "Fin", "12:00");

    await pick("Guardar borrador");

    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(block(UNTIL_NOON)).toBeTruthy();
    expect(badges()).toEqual(["Sin enviar"]);
  });

  it("AC-07: an expired week is read only", async () => {
    show(weeks({ [CURRENT]: drafted({ intervals: [early] }) }));

    await chooseWeek("Semana del 4 al 10 ene, Borrador, Plazo vencido");

    expect(badges()).toEqual(["Borrador", "Plazo vencido"]);
    expect(
      screen.getByText("El plazo de la semana del 4 al 10 ene venció. Pide a recepción que lo cargue."),
    ).toBeTruthy();
    expect(screen.getByText("lunes 4 ene, de 07:00 a 08:00")).toBeTruthy();
    fireEvent.click(screen.getByText("07:00 a 08:00"));
    expect(editor()).toBeNull();
    expect(scope()).toBeNull();
    for (const name of [
      "Enviar horario",
      "Editar semana",
      "Agregar horario el lunes 4 ene",
      "Copiar a… el horario del lunes 4 ene",
      "lunes 4 ene, de 07:00 a 08:00",
      "Deshacer",
    ]) {
      noButton(name);
    }
  });

  it("AC-08: staff can load an expired week", async () => {
    show(weeks({}, true), STAFF);

    await chooseWeek("Semana del 4 al 10 ene, Sin enviar, Plazo vencido");
    expect(screen.getByText("El plazo de esta semana venció.")).toBeTruthy();
    await send();

    expect(lastWeeks()).toEqual([{ weekStart: CURRENT, revision: 0 }]);
  });

  it("AC-03: the editor does not apply an incomplete interval", async () => {
    show();
    await edit(BLOCK, "Fin", "");
    expect(screen.getByRole("alert").textContent).toBe("Completa la hora de inicio y de fin.");
    await press("Cancelar");

    await send();

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([monday]);
  });

  it("AC-12: warns before sending an empty week", async () => {
    show();

    await pick("Vaciar la semana");
    await press("Enviar horario");
    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
    await press("Confirmar");
    await press("Cerrar");

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([]);
    expect(badges()).toEqual(["Enviada"]);
  });

  it("asks to choose a professional before editing", () => {
    show([], { ...STAFF, professional: null });

    expect(screen.getByRole("heading", { level: 1, name: "Disponibilidad" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Profesional" })).toBeTruthy();
    noButton("Enviar horario");
  });

  it("says when there is no professional to choose", () => {
    show([], { professionals: [], professional: null });

    expect(screen.getByText("No hay profesionales registrados.")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
    noButton("Más opciones");
  });

  it("navigates to the chosen professional", async () => {
    show(weeks({}, true), STAFF);

    fireEvent.click(screen.getByRole("combobox", { name: "Profesional" }));
    await flush();
    const option = screen.getByRole("option", { name: "Luis Paz" });
    fireEvent.pointerDown(option, { pointerType: "mouse" });
    fireEvent.click(option);
    await flush();

    expect(mocks.replace).toHaveBeenCalledWith("/dashboard/availability?professional=luis");
  });

  it("AC-108: starts over when the professional changes and saves for that one", async () => {
    const { read } = show(weeks({}, true), STAFF);
    await edit(BLOCK, "Fin", "12:00");
    await press(REPEAT_4);

    read(weeks({}, true), { ...STAFF, professional: LUIS });
    expect(block(BLOCK)).toBeTruthy();
    expect(pressed("Solo esta semana")).toBe("true");
    await send();

    expect(mocks.save.mock.lastCall?.[0].professionalId).toBe("luis");
  });
});

describe("AvailabilityView header", () => {
  const MISSING = "Falta enviar tu horario del 11 al 17 ene. Vence el viernes 8 de enero a las 18:00.";

  it.each([
    ["draft", drafted(), "Borrador"],
    ["submitted", submitted(), "Enviada"],
  ])("AC-90: a %s week with changes says «Cambios sin enviar» until undone", async (status, state, label) => {
    show(weeks({ [WEEK]: state }), { initialWeek: WEEK });
    if (status === "submitted") await press("Editar semana");
    expect(badges()).toEqual([label]);

    await edit(BLOCK, "Fin", "12:00");
    expect(badges()).toEqual(["Cambios sin enviar"]);

    await press("Deshacer");
    expect(badges()).toEqual([label]);
  });

  it("AC-90: a week without a record stays «Sin enviar» with changes", async () => {
    show();
    await edit(BLOCK, "Fin", "12:00");

    expect(badges()).toEqual(["Sin enviar"]);
  });

  it.each([
    ["not sent", weeks(), "Enviar horario"],
    ["sent", weeks({ [WEEK]: submitted() }), "Editar semana"],
  ])("AC-90, AC-95: a week %s has a single filled button", (_, states, name) => {
    show(states, { initialWeek: WEEK });
    const filled = screen
      .getAllByRole("button")
      .filter((item) => item.dataset.slot === "button" && item.classList.contains("bg-primary"));

    expect(filled).toEqual([button(name)]);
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
    await edit("lunes 25 ene, de 09:00 a 10:00", "Fin", "12:00");

    await press("Ver semana");
    await press("Cancelar");

    expect(block("lunes 25 ene, de 09:00 a 12:00")).toBeTruthy();
  });

  it("AC-94: says the deadline of the next week passed", () => {
    // The week in course is the one before, so the next one already missed its deadline.
    show(weeks({ [PAST]: { past: false }, [CURRENT]: { locked: true } }));

    expect(
      screen.getByText("Falta enviar tu horario del 4 al 10 ene. El plazo venció. Pide a recepción que lo cargue."),
    ).toBeTruthy();
  });

  it("AC-114: from a past week, the reminder is still about the one after the week in course", () => {
    show(weeks(), { initialWeek: OLDEST });

    expect(screen.getByText(MISSING)).toBeTruthy();
  });

  it.each([
    ["it is sent", weeks({ [WEEK]: submitted() }), { initialWeek: "2027-01-25" }],
    ["it is on screen", weeks(), { initialWeek: WEEK }],
    ["it is another professional's", weeks({}, true), { ...STAFF, initialWeek: "2027-01-25" }],
  ])("AC-94: no reminder when %s", (_, states, props) => {
    show(states, props);

    expect(screen.queryByText(/^Falta enviar/)).toBeNull();
    noButton("Ver semana");
  });
});

describe("AvailabilityView weeks", () => {
  const BACK = "Ver la semana anterior";
  const FORWARD = "Ver la semana siguiente";

  it("AC-111: the arrows open the weeks beside the one on screen", async () => {
    show();

    await press(FORWARD);
    expect(weekSelect().textContent).toContain("18 al 24 ene");
    await press(BACK);
    await press(BACK);
    expect(weekSelect().textContent).toContain("4 al 10 ene");
    await press(BACK);
    expect(weekSelect().textContent).toContain("28 dic al 3 ene");
  });

  it.each([
    [OLDEST, BACK, FORWARD],
    [LAST, FORWARD, BACK],
  ])("AC-111: at the end of the list (%s) «%s» is disabled", async (initialWeek, blocked, free) => {
    show(weeks(), { initialWeek });
    const before = weekSelect().textContent;

    expect(isDisabled(button(blocked))).toBe(true);
    expect(isDisabled(button(free))).toBe(false);
    await press(blocked);
    expect(weekSelect().textContent).toBe(before);
  });

  it("AC-13, AC-111: changing week without edits does not ask", async () => {
    show();

    await chooseWeek("Semana del 18 al 24 ene, Sin enviar");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(weekSelect().textContent).toContain("18 al 24 ene");
  });

  it.each([
    ["the list", () => chooseWeek("Semana del 18 al 24 ene, Sin enviar")],
    ["the arrow", () => press(FORWARD)],
  ])("AC-13, AC-111: changing week from %s with edits asks; cancelling keeps them", async (_, change) => {
    show();
    await edit(BLOCK, "Fin", "12:00");

    await change();
    await press("Cancelar");
    expect(block(UNTIL_NOON)).toBeTruthy();

    await change();
    await press("Cambiar de semana");

    expect(block("lunes 18 ene, de 09:00 a 10:00")).toBeTruthy();
    expect(undoButton()).toBeNull();
  });

  it.each([
    ["own", {}],
    ["another professional's", STAFF],
  ])("AC-112: a past week sent (%s) shows what is stored, read only", async (_, props) => {
    show(weeks({ [PAST]: submitted() }, props === STAFF), { ...props, initialWeek: PAST });

    expect(badges()).toEqual(["Enviada"]);
    expect(screen.getByText("Semana pasada. Solo lectura.")).toBeTruthy();
    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
    expect(screen.getByText("lunes 28 dic, de 09:00 a 10:00")).toBeTruthy();
    expect(screen.queryByText(/recepción que lo cargue|plazo/i)).toBeNull();
    expect(scope()).toBeNull();
    for (const name of [
      "Editar semana",
      "Enviar horario",
      "Agregar horario el lunes 28 dic",
      "Copiar a… el horario del lunes 28 dic",
    ]) {
      noButton(name);
    }
    await openMenu();
    expect(menuItems()).toEqual(["Ver las 24 horas"]);
  });

  it("AC-112: a past draft says «Borrador»", () => {
    show(weeks({ [PAST]: drafted() }), { initialWeek: PAST });

    expect(badges()).toEqual(["Borrador"]);
    expect(screen.getByText("Semana pasada. Solo lectura.")).toBeTruthy();
    expect(blocks()).toBe(1);
  });

  it("AC-113: a past week without a record is empty, whatever could be suggested", () => {
    show(weeks({ [PAST]: { usual: { intervals: [monday], from: "recurring" } } }), { initialWeek: PAST });

    expect(badges()).toEqual(["Sin registro"]);
    expect(screen.getByText("No hay horario registrado para esta semana.")).toBeTruthy();
    expect(blocks()).toBe(0);
    expect(screen.queryByText(/primer turno/)).toBeNull();
  });
});

describe("AvailabilityView options", () => {
  const FULL_MENU = [
    "Usar mi horario habitual",
    "Copiar la semana anterior",
    "Vaciar la semana",
    "Guardar borrador",
    "Ver las 24 horas",
    "Ayuda",
  ];
  const previous = { intervals: [friday], from: CURRENT };

  it("AC-115: everything out of the happy path is in the menu, and nothing of it in sight", async () => {
    show();
    for (const name of FULL_MENU) noButton(name);
    expect(screen.queryByRole("group", { name: "Partir de" })).toBeNull();

    await openMenu();

    expect(menuItems()).toEqual(FULL_MENU);
    expect(isDisabled(menuItem("Usar mi horario habitual"))).toBe(false);
    expect(isDisabled(menuItem("Copiar la semana anterior"))).toBe(true);
  });

  it("AC-04, AC-115: without a usual schedule its option is disabled and the week starts empty", async () => {
    show(weeks({ [WEEK]: { usual: null, previous } }));
    expect(blocks()).toBe(0);

    await openMenu();

    expect(isDisabled(menuItem("Usar mi horario habitual"))).toBe(true);
    expect(isDisabled(menuItem("Copiar la semana anterior"))).toBe(false);
  });

  it("AC-116: a sent week being edited offers no draft", async () => {
    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    await press("Editar semana");

    await openMenu();

    expect(menuItems()).toEqual(FULL_MENU.filter((name) => name !== "Guardar borrador"));
  });

  it("AC-116: a read only week only offers the 24 hours, which work", async () => {
    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    expect(screen.queryByText("23:00")).toBeNull();

    await openMenu();
    expect(menuItems()).toEqual(["Ver las 24 horas"]);
    expect(menuItem("Ver las 24 horas").getAttribute("aria-checked")).toBe("false");
    fireEvent.click(menuItem("Ver las 24 horas"));
    await flush();

    expect(screen.getByText("23:00")).toBeTruthy();
    await openMenu();
    expect(menuItem("Ver las 24 horas").getAttribute("aria-checked")).toBe("true");
  });

  it("AC-115: the help opens a dialog that Escape closes, and the focus returns to the menu", async () => {
    show();
    await pick("Ayuda");
    const dialog = screen.getByRole("dialog", { name: "Ayuda del calendario" });

    fireEvent.keyDown(dialog, { key: "Escape" });
    await flush();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button("Más opciones"));
  });

  it("AC-05, AC-115: each starting point replaces the screen without saving, and can be undone", async () => {
    show(weeks({ [WEEK]: { previous } }));
    const FRIDAY = "viernes 15 ene, de 15:00 a 16:00";

    await pick("Copiar la semana anterior");
    expect(block(FRIDAY)).toBeTruthy();
    expect(block(BLOCK)).toBeNull();
    await press("Deshacer");
    expect(block(BLOCK)).toBeTruthy();
    expect(screen.getByText("Cargada con tu horario habitual registrado.")).toBeTruthy();

    await pick("Vaciar la semana");
    expect(blocks()).toBe(0);
    await pick("Usar mi horario habitual");
    expect(block(BLOCK)).toBeTruthy();
    await press("Deshacer");
    expect(blocks()).toBe(0);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-05: «Deshacer» brings back the edits", async () => {
    show(weeks({ [WEEK]: { previous } }));
    await edit(BLOCK, "Fin", "12:00");

    await pick("Copiar la semana anterior");
    await press("Deshacer");

    expect(block(UNTIL_NOON)).toBeTruthy();
    expect(undoButton()).toBeNull();
  });

  it("AC-115: an option that leaves the screen as it was offers nothing to undo", async () => {
    show();
    await pick("Usar mi horario habitual");

    expect(undoButton()).toBeNull();
  });

  it.each([
    ["the recurring one", {}, "Cargada con tu horario habitual registrado.", "Cargada con el horario habitual registrado."],
    [
      "the usual one",
      { usual: { intervals: [monday], from: PAST } },
      "Cargada con tu horario habitual (semana del 28 dic al 3 ene).",
      "Cargada con el horario habitual (semana del 28 dic al 3 ene).",
    ],
    ["nothing", { usual: null }, "La semana empieza vacía.", "La semana empieza vacía."],
    ["a draft", drafted(), "Cargada con tu borrador.", "Cargada con el borrador."],
  ])("AC-117: says the week was loaded with %s", (_, state, own, other) => {
    show(weeks({ [WEEK]: state }));
    expect(screen.getByText(own)).toBeTruthy();
    cleanup();

    show(weeks({ [WEEK]: state }, true), { ...STAFF, initialWeek: WEEK });
    expect(screen.getByText(other)).toBeTruthy();
  });

  it("AC-117: says it was copied or emptied, and keeps saying it while editing", async () => {
    show(weeks({ [WEEK]: { previous } }));

    await pick("Copiar la semana anterior");
    fireEvent.click(button(ADD));
    expect(screen.getByText("Copiada de la semana del 4 al 10 ene.")).toBeTruthy();

    await pick("Vaciar la semana");
    expect(screen.getByText("La semana empieza vacía.")).toBeTruthy();
    expect(screen.queryByText(/^Copiada/)).toBeNull();
  });

  it("AC-115: for another professional the option does not say «mi»", async () => {
    show(weeks({}, true), STAFF);
    await openMenu();

    expect(menuItems()[0]).toBe("Usar el horario habitual");
  });

  it.each([
    ["own", {}, "tu"],
    ["another professional's", STAFF, "el"],
  ])("AC-128: an empty week without a record (%s) guides to the first block", async (_, props, whose) => {
    show(weeks({ [WEEK]: { usual: null } }), props);
    const touch = `Toca un espacio para agregar ${whose} primer turno`;
    expect(screen.getByText(touch)).toBeTruthy();
    expect(
      screen.getByText(`Haz clic en un espacio o pulsa «Agregar» para agregar ${whose} primer turno`),
    ).toBeTruthy();

    fireEvent.click(button(ADD));

    expect(screen.queryByText(touch)).toBeNull();
  });

  it.each([
    ["with blocks", weeks()],
    ["with an empty draft", weeks({ [WEEK]: drafted({ intervals: [] }) })],
    ["sent empty", weeks({ [WEEK]: submitted({ intervals: [] }) })],
  ])("AC-128: no guide in a week %s", (_, states) => {
    show(states, { initialWeek: WEEK });

    expect(screen.queryByText(/primer turno/)).toBeNull();
  });
});

describe("AvailabilityView scope", () => {
  it("AC-108: «Solo esta semana» is chosen, and choosing writes nothing nor counts as a change", async () => {
    show(weeks({ [WEEK]: drafted() }));
    expect(within(scope()!).getAllByRole("button").map((item) => item.textContent)).toEqual([
      "Solo esta semana",
      "Repetir 4 semanas",
    ]);
    expect(pressed("Solo esta semana")).toBe("true");

    await press(REPEAT_4);
    expect(pressed(REPEAT_4)).toBe("true");
    // It cannot be left without a choice.
    await press(REPEAT_4);
    expect(pressed(REPEAT_4)).toBe("true");

    expect(mocks.save).not.toHaveBeenCalled();
    expect(badges()).toEqual(["Borrador"]);
    expect(undoButton()).toBeNull();
  });

  it("AC-02, AC-109: sends exactly the weeks chosen, naming what gets replaced", async () => {
    show(weeks({ "2027-01-25": drafted({ revision: 2, intervals: [friday] }) }));

    await press(REPEAT_4);
    await press("Enviar horario");
    expect(screen.getByText("Se enviará: 11 al 17 ene, 18 al 24 ene, 25 al 31 ene, 1 al 7 feb.")).toBeTruthy();
    expect(screen.getByText("Se reemplazará el horario de: 25 al 31 ene.")).toBeTruthy();
    expect(mocks.save).not.toHaveBeenCalled();
    await press("Confirmar");

    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(lastWeeks()).toEqual([
      { weekStart: WEEK, revision: 0 },
      { weekStart: "2027-01-18", revision: 0 },
      { weekStart: "2027-01-25", revision: 2 },
      { weekStart: LAST, revision: 0 },
    ]);
    await press("Cerrar");
    await openWeeks();
    expect(screen.getAllByRole("option", { name: /, Enviada$/ })).toHaveLength(4);
  });

  it.each([
    [2, { "2027-01-25": { locked: true } }, WEEK, "Repetir 2 semanas, del 11 ene al 24 ene"],
    [3, {}, "2027-01-18", "Repetir 3 semanas, del 18 ene al 7 feb"],
  ])("AC-108: offers the %i consecutive weeks that can be sent", async (count, changes, initialWeek, name) => {
    show(weeks(changes), { initialWeek });

    await press(name);
    await confirmSend();

    expect(lastWeeks()).toHaveLength(count);
  });

  it.each([
    ["the last week", weeks(), LAST],
    ["one before a locked week", weeks({ "2027-01-18": { locked: true } }), WEEK],
    ["a sent week in read only", weeks({ [WEEK]: submitted() }), WEEK],
  ])("AC-108: no control in %s", (_, states, initialWeek) => {
    show(states, { initialWeek });

    expect(scope()).toBeNull();
  });

  it("AC-108: starts over when the week changes", async () => {
    show();
    await press(REPEAT_4);

    await press("Ver la semana siguiente");
    expect(pressed("Solo esta semana")).toBe("true");
    await press("Ver la semana anterior");
    expect(pressed("Solo esta semana")).toBe("true");
  });

  it("AC-109: cancelling or Escape sends nothing and keeps the scope", async () => {
    show();
    await press(REPEAT_4);

    await press("Enviar horario");
    await press("Cancelar");
    expect(screen.queryByRole("dialog")).toBeNull();
    button("Enviar horario").focus();
    await press("Enviar horario");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await flush();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(pressed(REPEAT_4)).toBe("true");
    expect(document.activeElement).toBe(button("Enviar horario"));
  });

  it("AC-108: starts over when the result is closed, also over a sent week", async () => {
    show();
    await press(REPEAT_4);
    await send();

    await press("Editar semana");

    expect(pressed("Solo esta semana")).toBe("true");
  });

  it("AC-109: the result names the weeks sent although the new reading arrives meanwhile", async () => {
    const { read } = show();
    await press(REPEAT_4);
    await confirmSend();

    const sent = submitted();
    read(weeks({ [WEEK]: sent, "2027-01-18": sent, "2027-01-25": { ...sent, locked: true }, [LAST]: sent }));

    expect(
      screen.getByText("Horario enviado para 11 al 17 ene, 18 al 24 ene, 25 al 31 ene, 1 al 7 feb."),
    ).toBeTruthy();
  });
});

describe("AvailabilityView sent week", () => {
  const OWN = "Estás editando. Recepción sigue viendo lo que enviaste hasta que pulses «Enviar cambios».";
  const OTHER = "Estás editando. Se sigue viendo lo enviado hasta que pulses «Enviar cambios».";
  const sentWeek = (over: Partial<WeekState> = {}, staff = false) => weeks({ [WEEK]: submitted(over) }, staff);
  const open = (states = sentWeek(), props: Props = {}) => show(states, { initialWeek: WEEK, ...props });
  const anySentText = () => screen.queryByText(/^Enviada el/);

  it("AC-95: opens read only with its date in Lima and «Editar semana»", () => {
    open();

    expect(badges()).toEqual(["Enviada"]);
    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
    expect(screen.getByText("Puedes actualizarlo hasta el viernes 8 de enero a las 18:00.")).toBeTruthy();
    expect(screen.getByText(BLOCK)).toBeTruthy();
    expect(button("Editar semana")).toBeTruthy();
    for (const name of ["Enviar horario", "Enviar cambios", "Cancelar", BLOCK, ADD]) noButton(name);
  });

  it("AC-95: the date is the one in Lima around midnight", () => {
    // 04:30 UTC of 3 January is 23:30 of the day before in Lima.
    open(sentWeek({ submittedAt: "2027-01-03T04:30:00.000Z" }));

    expect(screen.getByText("Enviada el 2 de enero a las 23:30.")).toBeTruthy();
  });

  it("AC-95: a locked one only shows its date", () => {
    show(weeks({ [CURRENT]: submitted() }), { initialWeek: CURRENT });

    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
    expect(screen.queryByText(/Pide a recepción/)).toBeNull();
    noButton("Editar semana");
  });

  it.each([
    ["own", {}, OWN, OTHER],
    ["another professional's", STAFF, OTHER, OWN],
  ])("AC-96: editing (%s) says what is still seen, and writes nothing", async (_, props, text, not) => {
    open(sentWeek({}, true), props);
    await press("Editar semana");

    expect(document.activeElement).toBe(screen.getByText(text));
    expect(screen.queryByText(not)).toBeNull();
    for (const name of ["Cancelar", "Enviar cambios", REPEAT_4, BLOCK, ADD]) expect(button(name)).toBeTruthy();
    noButton("Editar semana");
    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-97: cancelling without changes goes back to read only", async () => {
    open();
    await press("Editar semana");
    await press("Cancelar");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    noButton(ADD);
    expect(document.activeElement).toBe(button("Editar semana"));
  });

  it("AC-97: cancelling with changes asks; they are kept or discarded without writing", async () => {
    open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");

    button("Cancelar").focus();
    await press("Cancelar");
    expect(screen.getByRole("alertdialog", { name: "¿Descartar los cambios?" })).toBeTruthy();
    await press("Seguir editando");
    expect(block(UNTIL_NOON)).toBeTruthy();
    expect(document.activeElement).toBe(button("Cancelar"));

    await press("Cancelar");
    await press("Descartar");
    expect(screen.getByText(BLOCK)).toBeTruthy();
    expect(badges()).toEqual(["Enviada"]);
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(button("Editar semana"));

    // Nothing of what was discarded comes back.
    await press("Editar semana");
    expect(block(BLOCK)).toBeTruthy();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-97: leaving the week while editing goes back to read only", async () => {
    open();
    await press("Editar semana");
    await press("Ver la semana siguiente");
    await press("Ver la semana anterior");

    expect(button("Editar semana")).toBeTruthy();
  });

  it("AC-101: a week never sent shows its summary, and a sent one only its changes", async () => {
    show(weeks({ [WEEK]: drafted() }));
    await press("Enviar horario");
    expect(screen.getByText("Tu semana del 11 al 17 ene")).toBeTruthy();
    expect(screen.getByText("Lun 11 ene: 09:00 a 10:00")).toBeTruthy();
    cleanup();

    open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    await press("Enviar cambios");
    expect(screen.getByRole("dialog", { name: "Enviar cambios" })).toBeTruthy();
    expect(screen.getByText("Modificado: 09:00 a 10:00 pasa a 09:00 a 12:00")).toBeTruthy();
  });

  const LATER = "2027-01-05T15:30:00.000Z";
  const LATER_TEXT = "Enviada el 5 de enero a las 10:30.";
  const noon = { ...monday, end: "12:00" };

  it("AC-102: after sending, read only and without a date until the new reading", async () => {
    const { read } = show();
    await send();

    expect(badges()).toEqual(["Enviada"]);
    expect(anySentText()).toBeNull();
    expect(document.activeElement).toBe(button("Editar semana"));

    read(sentWeek());
    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
  });

  it("AC-102, AC-104: after sending again, the previous date is not seen while the reading is on its way", async () => {
    const { read } = open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    await confirmSend("Enviar cambios");
    expect(anySentText()).toBeNull();
    await press("Cerrar");
    expect(anySentText()).toBeNull();
    expect(screen.getByText(UNTIL_NOON)).toBeTruthy();

    // One made before the send does not bring the previous date or content back.
    read(sentWeek());
    expect(anySentText()).toBeNull();
    expect(screen.getByText(UNTIL_NOON)).toBeTruthy();

    read(sentWeek({ revision: 2, intervals: [noon], submittedAt: LATER }));
    expect(screen.getByText(LATER_TEXT)).toBeTruthy();
  });

  it("AC-102, AC-104: the reading that arrives before the answer of the action stays", async () => {
    const { read } = open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    const answer = pendingSave();
    await confirmSend("Enviar cambios");
    read(sentWeek({ revision: 2, intervals: [noon], submittedAt: LATER }));
    // Still sending: the dialog keeps comparing with what was sent when it opened.
    expect(screen.getByText("Modificado: 09:00 a 10:00 pasa a 09:00 a 12:00")).toBeTruthy();

    await answer();
    await press("Cerrar");

    expect(screen.getByText(LATER_TEXT)).toBeTruthy();
    await press("Editar semana");
    mocks.save.mockResolvedValue({ ok: true });
    await confirmSend("Enviar cambios");
    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 2 }]);
  });

  it("AC-102: a reading made before the send that arrives while sending does not count as the new one", async () => {
    const { read } = open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    const answer = pendingSave();
    await confirmSend("Enviar cambios");
    read(sentWeek());

    await answer();
    await press("Cerrar");

    expect(anySentText()).toBeNull();
    expect(screen.getByText(UNTIL_NOON)).toBeTruthy();
  });

  it.each(["before", "after"])("AC-104: sending the same keeps the date, with the reading %s the answer", async (order) => {
    const { read } = open();
    await press("Editar semana");
    const answer = pendingSave();
    await confirmSend("Enviar cambios");

    if (order === "before") read(sentWeek());
    await answer();
    if (order === "after") {
      expect(anySentText()).toBeNull();
      read(sentWeek());
    }
    await press("Cerrar");

    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
  });

  it("AC-102: sends once and cannot be closed while sending", async () => {
    show();
    const answer = pendingSave();
    await press("Enviar horario");
    fireEvent.click(button("Confirmar"));
    fireEvent.click(button("Confirmar"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await flush();

    expect(screen.getByText("Enviando…")).toBeTruthy();
    await answer();

    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Recepción ya ve este horario")).toBeTruthy();
  });

  it.each([
    ["Hay horarios que se superponen.", () => mocks.save.mockResolvedValueOnce({ ok: false, error: "Hay horarios que se superponen." })],
    [
      "El horario cambió mientras tanto. Recarga la página.",
      () => mocks.save.mockResolvedValueOnce({ ok: false, error: "El horario cambió mientras tanto. Recarga la página." }),
    ],
    ["No se pudo completar la acción. Inténtalo de nuevo.", () => mocks.save.mockRejectedValueOnce(new Error("offline"))],
  ])("AC-03, AC-09, AC-103: shows «%s» in the dialog, keeps everything and retries", async (error, fail) => {
    fail();
    show();
    await edit(BLOCK, "Fin", "11:00");
    await press(REPEAT_4);
    await confirmSend();

    expect(within(screen.getByRole("dialog")).getByRole("alert").textContent).toBe(error);
    expect(screen.queryByText("Recepción ya ve este horario")).toBeNull();
    await press("Cancelar");
    expect(block("lunes 11 ene, de 09:00 a 11:00")).toBeTruthy();
    expect(undoButton()).toBeTruthy();
    expect(badges()).toEqual(["Sin enviar"]);
    expect(pressed(REPEAT_4)).toBe("true");
    expect(screen.queryByRole("alert")).toBeNull();

    fail();
    await confirmSend();
    await press("Confirmar");
    expect(screen.getByText("Recepción ya ve este horario")).toBeTruthy();
    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([{ ...monday, end: "11:00" }]);
    expect(lastWeeks()).toHaveLength(4);
  });

  it("AC-103: a failed send of changes leaves the week being edited", async () => {
    open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    mocks.save.mockResolvedValue({ ok: false, error: "Falló." });
    await confirmSend("Enviar cambios");
    await press("Cancelar");

    expect(block(UNTIL_NOON)).toBeTruthy();
    expect(badges()).toEqual(["Cambios sin enviar"]);
    expect(screen.getByText(SENT_TEXT)).toBeTruthy();
  });

  it.each([
    ["without a record", weeks()],
    ["with a draft", weeks({ [WEEK]: drafted() })],
  ])("AC-105: a week %s says nothing about what reception sees", (_, states) => {
    show(states);

    expect(document.body.textContent).not.toMatch(/recepción/i);
  });
});

describe("AvailabilityView calendar", () => {
  it.each([
    ["adding", () => fireEvent.click(button(ADD)), "lunes 11 ene, de 10:00 a 10:40"],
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

  it("AC-38, AC-99: undoes «Quitar» of the editor, which leaves the focus on «Agregar»", async () => {
    show();
    await press(BLOCK);
    await press("Quitar");

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button(ADD));
    await press("Deshacer");
    expect(block(BLOCK)).toBeTruthy();
  });

  it("AC-38: each «Aplicar» is one change", async () => {
    show();
    await press(BLOCK);
    type("Fin", "11:00");
    type("Inicio", "08:00");
    await press("Aplicar");
    await edit("lunes 11 ene, de 08:00 a 11:00", "Fin", "12:00");

    await press("Deshacer");

    expect(block("lunes 11 ene, de 08:00 a 11:00")).toBeTruthy();
    expect(undoButton()).toBeNull();
  });

  it("AC-38: applying the original value leaves nothing to undo", async () => {
    show();
    await press(BLOCK);
    type("Fin", "11:00");
    type("Fin", "10:00");
    await press("Aplicar");

    expect(editor()).toBeNull();
    expect(undoButton()).toBeNull();
  });

  it("AC-99: «Aplicar» changes the screen only, and selects the block with the focus on it", async () => {
    show();
    await edit(BLOCK, "Fin", "12:00");

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button(UNTIL_NOON));
    expect(pressed(UNTIL_NOON)).toBe("true");
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it.each([
    ["«Cancelar»", () => press("Cancelar")],
    [
      "Escape",
      async () => {
        fireEvent.keyDown(field("Fin"), { key: "Escape" });
        await flush();
      },
    ],
  ])("AC-34, AC-99: %s drops what was typed and returns to the block", async (_, leave) => {
    show();
    await press(BLOCK);
    expect(document.activeElement).toBe(field("Inicio"));
    type("Fin", "12:00");

    await leave();

    expect(editor()).toBeNull();
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(button(BLOCK));
    expect(pressed(BLOCK)).toBe("true");
  });

  it("AC-38: copies a block from the editor, returns to it, and undoes it", async () => {
    show();
    await press(BLOCK);

    await copyTo("Copiar a…", "Martes 12 ene");
    expect(block("martes 12 ene, de 09:00 a 10:00")).toBeTruthy();
    expect(document.activeElement).toBe(button(BLOCK));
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

  it("AC-38: a copy that changes nothing offers nothing to undo", async () => {
    show(weeks({ [WEEK]: { usual: { intervals: [monday, { ...monday, weekday: 2 }], from: "recurring" } } }));

    await copyTo("Copiar a… el horario del lunes 11 ene", "Martes 12 ene");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(undoButton()).toBeNull();
  });

  it.each([
    ["Enviar horario", () => send()],
    ["Guardar borrador", () => pick("Guardar borrador")],
  ])("AC-38: not offered after «%s»", async (_, save) => {
    show();
    keys(BLOCK, "ArrowDown");

    await save();

    expect(undoButton()).toBeNull();
  });

  it.each([
    ["Copiar a… el horario del lunes 11 ene", "Copiar a… el horario del lunes 11 ene", false],
    ["Copiar a…", BLOCK, true],
  ])("AC-34: cancelling the copy opened with «%s» leaves the focus on «%s»", async (name, back, fromBlock) => {
    show();
    if (fromBlock) await press(BLOCK);
    button(name).focus();
    await press(name);

    await press("Cancelar");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button(back));
  });

  const announced = () => document.querySelector('p[aria-live="polite"]')!.textContent;
  const OVERLAP = "Ese horario se superpone con otro del lunes 11 ene.";
  const noon = { weekday: 1, start: "10:00", end: "11:00" };
  const crowded = () => show(weeks({ [WEEK]: { usual: { intervals: [monday, noon], from: "recurring" } } }));

  it("AC-34: announces the changes of the editor, over a previous error", async () => {
    crowded();
    keys(BLOCK, "ArrowDown");
    expect(announced()).toBe(OVERLAP);

    await edit(BLOCK, "Inicio", "08:00");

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

  it.each([
    ["Deshacer", () => press("Deshacer")],
    ["Vaciar la semana", () => pick("Vaciar la semana")],
  ])("AC-34: «%s» clears an old error", async (_, act) => {
    crowded();
    await edit(BLOCK, "Inicio", "08:00");
    keys("lunes 11 ene, de 08:00 a 10:00", "ArrowDown");
    expect(announced()).toBe(OVERLAP);

    await act();

    expect(announced()).toBe("");
  });

  it("AC-40: nothing can be edited while saving a draft", async () => {
    const answer = pendingSave();
    show();

    await pick("Guardar borrador");

    expect(weekSelect().disabled).toBe(true);
    expect(isDisabled(button("Enviar horario"))).toBe(true);
    expect(isDisabled(button("Ver la semana siguiente"))).toBe(true);
    noButton(BLOCK);
    noButton(ADD);
    await answer();
  });
});

describe("AvailabilityView taps", () => {
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  const originalPointerEvent = window.PointerEvent;

  // jsdom has no layout: every column shows 07:00 to 21:00 with one pixel per minute.
  beforeAll(() => {
    window.PointerEvent = class extends MouseEvent {
      pointerId = 1;
      pointerType: string;
      constructor(name: string, init: PointerEventInit = {}) {
        super(name, init);
        this.pointerType = init.pointerType ?? "mouse";
      }
    } as typeof PointerEvent;
    HTMLElement.prototype.getBoundingClientRect = () =>
      ({ left: 0, right: 100, width: 100, top: 0, bottom: 840, height: 840 }) as DOMRect;
  });
  afterAll(() => {
    window.PointerEvent = originalPointerEvent;
    HTMLElement.prototype.getBoundingClientRect = originalRect;
  });

  const tap = async (target: Element, hour: number) => {
    const init = { clientX: 50, clientY: (hour - 7) * 60 + 5, pointerType: "touch", button: 0 };
    fireEvent.pointerDown(target, init);
    fireEvent.pointerUp(target, init);
    fireEvent.click(target, { detail: 1 });
    await flush();
  };
  const column = () => screen.getByRole("group", { name: "lunes 11 ene" });

  it("AC-100: three taps leave three blocks without a dialog, and «Deshacer» removes only the last one", async () => {
    show();
    // A tap on a block opens its editor without a field focused; closing it leaves the block selected.
    await tap(button(BLOCK), 9);
    expect(editor()).toBeTruthy();
    expect(document.activeElement).not.toBe(field("Inicio"));
    await press("Cancelar");
    expect(pressed(BLOCK)).toBe("true");

    for (const [hour, count] of [[12, 2], [15, 3], [18, 4]]) {
      await tap(column(), hour);
      expect(blocks()).toBe(count);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(pressed(BLOCK)).toBe("false");
      expect(undoButton()).toBeTruthy();
    }

    await press("Deshacer");
    expect(blocks()).toBe(3);
    expect(block("lunes 11 ene, de 15:00 a 15:40")).toBeTruthy();
    expect(block("lunes 11 ene, de 18:00 a 18:40")).toBeNull();
  });

  it("AC-112: a tap changes nothing in a past week", async () => {
    show(weeks({ [PAST]: submitted() }), { initialWeek: PAST });
    await tap(screen.getByRole("group", { name: "lunes 28 dic" }), 15);

    expect(blocks()).toBe(1);
  });
});
