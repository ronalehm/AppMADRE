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

const strip = () => screen.getByRole("group", { name: "Semana" });
const chips = () => within(strip()).getAllByRole("button");
const chosenWeek = () => within(strip()).getByRole("button", { pressed: true });
const chosenName = () => chosenWeek().getAttribute("aria-label");
const chooseWeek = (name: string) => press(name);
const line = () => screen.getByTestId("status-line");
const lineText = () => line().textContent;
const bar = () => screen.getByTestId("action-bar");
const scope = () => screen.queryByRole("group", { name: "Enviar a" });
const REPEAT_4 = "Repetir 4 semanas, del 11 ene al 6 feb";
const pressed = (name: string) => button(name).getAttribute("aria-pressed");
const lastWeeks = () => mocks.save.mock.lastCall?.[0].weeks;

const BLOCK = "lunes 11 ene, de 09:00 a 10:00";
const UNTIL_NOON = "lunes 11 ene, de 09:00 a 12:00";
const VENCE = "Vence vie 18:00";
const BLOCKED = "Plazo vencido. Pide a recepción que lo cargue.";
const ADD = "Agregar horario el lunes 11 ene";
const block = (name: string) => screen.queryByRole("button", { name });
const blocks = () => document.querySelectorAll("[data-block]").length;
// A click without a pointer is a keyboard activation: it opens the editor of the block.
const edit = async (name: string, bound: "Inicio" | "Fin", value: string) => {
  await press(name);
  type(bound, value);
  await press("Listo");
};
const keys = (name: string, key: string, options: { shiftKey?: boolean } = {}) =>
  fireEvent.keyDown(button(name), { key, ...options });
const editor = () => screen.queryByRole("dialog", { name: "Editar horario" });
const undoButton = () => screen.queryByRole("button", { name: "Deshacer" });
const escape = async () => {
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  await flush();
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
  it("AC-136: opens on the first open week not sent, with every week and its state in the strip", () => {
    show(weeks({ [WEEK]: submitted() }));

    expect(screen.getByRole("heading", { level: 1, name: "Mi horario" })).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(chosenName()).toBe("Semana del 18 al 23 ene, Sin armar");
    expect(lineText()).toBe("Vence vie 15 ene");

    const names = chips().map((chip) => chip.getAttribute("aria-label"));
    expect(names).toHaveLength(13);
    expect(names[0]).toBe("Semana del 9 al 14 nov, Sin registro");
    expect(names[12]).toBe("Semana del 1 al 6 feb, Sin armar");
    expect(names).toContain("Semana del 4 al 9 ene, Plazo vencido, esta semana");
    expect(names).toContain("Semana del 11 al 16 ene, Enviada");
    expect(names).toContain("Semana del 28 dic al 2 ene, Sin registro");
  });

  it("opens on the week asked for when it is shown", () => {
    show(weeks(), { initialWeek: "2027-01-25" });

    expect(chosenName()).toContain("25 al 30 ene");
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
    expect(screen.getByText("Horario enviado para 11 al 16 ene.")).toBeTruthy();

    await press("Cerrar");
    expect(chosenName()).toBe("Semana del 11 al 16 ene, Enviada");
    expect(lineText()).toBe("");
    noButton("Enviar horario");
    noButton(ADD);
    // The dialog already said it.
    expect(screen.queryByText("Horario enviado para 11 al 16 ene.")).toBeNull();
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
    expect(chosenName()).toBe("Semana del 11 al 16 ene, Falta enviar");
    expect(lineText()).toBe(VENCE);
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
    expect(lineText()).toBe(VENCE);
    // In the same place as the line.
    expect(bar().contains(screen.getByRole("alert"))).toBe(true);
  });

  it("AC-07: an expired week is read only", async () => {
    show(weeks({ [CURRENT]: drafted({ intervals: [early] }) }));

    await chooseWeek("Semana del 4 al 9 ene, Plazo vencido, esta semana");

    expect(lineText()).toBe(BLOCKED);
    expect(screen.getByText("lunes 4 ene, de 07:00 a 08:00")).toBeTruthy();
    fireEvent.click(screen.getByText("07:00 a 08:00"));
    expect(editor()).toBeNull();
    expect(scope()).toBeNull();
    for (const name of [
      "Enviar horario",
      "Editar semana",
      "Agregar horario el lunes 4 ene",
      "lunes 4 ene, de 07:00 a 08:00",
      "Deshacer",
    ]) {
      noButton(name);
    }
  });

  it("AC-08: staff can load an expired week", async () => {
    show(weeks({}, true), STAFF);

    await chooseWeek("Semana del 4 al 9 ene, Plazo vencido, esta semana");
    expect(lineText()).toBe("Plazo vencido");
    await send();

    expect(lastWeeks()).toEqual([{ weekStart: CURRENT, revision: 0 }]);
  });

  it("AC-03: the editor does not apply an incomplete interval", async () => {
    show();
    await edit(BLOCK, "Fin", "");
    expect(screen.getByRole("alert").textContent).toBe("Completa la hora de inicio y de fin.");
    await escape();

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
    expect(chosenName()).toBe("Semana del 11 al 16 ene, Enviada");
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

  it("RN-23: «Mi plantilla» is a ghost button, so it does not compete with the action", () => {
    show();
    const classes = screen.getByRole("link", { name: "Mi plantilla" }).className.split(" ");

    expect(classes).toContain("hover:bg-muted");
    expect(classes).not.toContain("border-border");
  });

  it("links «Mi plantilla» to the own templates, 44px tall", () => {
    show();

    const link = screen.getByRole("link", { name: "Mi plantilla" });
    expect(link.getAttribute("href")).toBe("/dashboard/availability/template");
    expect(link.className).toContain("h-11");
  });

  it("links the templates of the professional on screen for staff", () => {
    show(weeks({}, true), { ...STAFF, professional: LUIS });

    const link = screen.getByRole("link", { name: "Plantilla" });
    expect(link.getAttribute("href")).toBe("/dashboard/availability/template?professional=luis");
  });

  it("calls them «Mi plantilla» for staff on their own weeks", () => {
    show(weeks({}, true), { ...STAFF, professional: LUIS, isOwn: true });

    const link = screen.getByRole("link", { name: "Mi plantilla" });
    expect(link.getAttribute("href")).toBe("/dashboard/availability/template?professional=luis");
  });

  it("links no template until a professional is chosen", () => {
    show([], { ...STAFF, professional: null });

    expect(screen.queryByRole("link")).toBeNull();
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

describe("AvailabilityView status line (RN-22)", () => {
  const WARNING = "Recepción aún ve lo anterior";
  const buttons = () =>
    within(bar())
      .queryAllByRole("button")
      .map((item) => item.textContent)
      .filter((text) => text === "Editar semana" || /^(Enviar horario|Enviar cambios|Cancelar)$/.test(text!));
  const staffWeek = (over: Partial<WeekState>) => weeks({ [CURRENT]: over }, true);

  it.each([
    ["to send, the first open one", weeks(), WEEK, "Vence vie 18:00", ["Enviar horario"]],
    ["to send, a later one", weeks(), "2027-01-18", "Vence vie 15 ene", ["Enviar horario"]],
    ["expired, loadable", weeks({}, true), CURRENT, "Plazo vencido", ["Enviar horario"]],
    ["expired, blocked", weeks(), CURRENT, BLOCKED, []],
    ["sent", weeks({ [WEEK]: submitted() }), WEEK, "", ["Editar semana"]],
    ["sent and locked", weeks({ [CURRENT]: submitted() }), CURRENT, "", []],
    ["past with a draft", weeks({ [PAST]: drafted() }), PAST, "No se envió", []],
    ["past and sent", weeks({ [PAST]: submitted() }), PAST, "", []],
    ["past without a record", weeks(), PAST, "", []],
  ])("AC-34: a week %s", (_, states, initialWeek, text, actions) => {
    show(states, { initialWeek });

    expect(lineText()).toBe(text);
    expect(buttons()).toEqual(actions);
  });

  it("is announced politely, in the muted color, without background nor icon", () => {
    show();

    expect(line().getAttribute("aria-live")).toBe("polite");
    expect(line().className).toContain("text-muted-foreground");
    expect(line().className).not.toMatch(/(^| )bg-/);
    expect(line().querySelector("svg")).toBeNull();
  });

  it("says an expired deadline in the destructive color", () => {
    show(weeks({}, true), { ...STAFF, initialWeek: CURRENT });

    expect(line().className).toContain("text-destructive");
    expect(line().className).not.toContain("text-muted-foreground");
  });

  it("keeps the same live region from week to week, so changes are announced", async () => {
    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    const region = line();

    await press("Ver la semana siguiente");

    expect(line()).toBe(region);
    expect(lineText()).toBe("Vence vie 15 ene");
  });

  it("AC-34: an edited sent week only speaks once something changed", async () => {
    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    await press("Editar semana");
    expect(lineText()).toBe("");
    expect(buttons()).toEqual(["Cancelar", "Enviar cambios"]);

    await edit(BLOCK, "Fin", "12:00");
    expect(lineText()).toBe(WARNING);
    await press("Deshacer");
    expect(lineText()).toBe("");
  });

  it("AC-34: an edited sent week past its deadline says so", async () => {
    show(staffWeek(submitted()), { ...STAFF, initialWeek: CURRENT });
    await press("Editar semana");

    expect(lineText()).toBe("Plazo vencido");
    expect(buttons()).toEqual(["Cancelar", "Enviar cambios"]);
  });

  it.each([
    ["not sent", weeks()],
    ["sent", weeks({ [WEEK]: submitted() })],
    ["being edited", weeks({ [WEEK]: drafted() })],
  ])("AC-34: a week %s has no strip, second row, date of sending nor origin", (_, states) => {
    show(states, { initialWeek: WEEK });

    noButton("Ver semana");
    expect(document.body.textContent).not.toMatch(/Enviada el|Cargada con|Copiada de|Falta enviar tu horario/);
    expect(document.body.textContent).not.toMatch(/Semana pasada|Estás editando/);
  });

  it.each([
    ["not sent", weeks(), WEEK],
    ["sent", weeks({ [WEEK]: submitted() }), WEEK],
    ["blocked", weeks(), CURRENT],
  ])("RN-23: the bar of a week %s shows", (_, states, initialWeek) => {
    show(states, { initialWeek });

    expect(bar().className.split(" ")).not.toContain("sr-only");
  });

  it.each([
    ["sent and locked", weeks({ [CURRENT]: submitted() }), CURRENT],
    ["past and sent", weeks({ [PAST]: submitted() }), PAST],
  ])("RN-23: the bar of a week %s has nothing and is not seen", (_, states, initialWeek) => {
    show(states, { initialWeek });

    expect(bar().className).toBe("sr-only");
  });

  it("AC-35: «Editar semana» is secondary, and the only filled button of an unsent week is the action", () => {
    const filled = () =>
      screen
        .getAllByRole("button")
        .filter((item) => item.dataset.slot === "button" && item.classList.contains("bg-primary"));
    show(weeks(), { initialWeek: WEEK });
    expect(filled()).toEqual([button("Enviar horario")]);
    cleanup();

    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    expect(filled()).toEqual([]);
    expect(button("Editar semana").classList).toContain("border-border");
  });

  it("RN-23: from 640px the actions are in the header, also while editing a sent week", async () => {
    show(weeks({ [WEEK]: submitted() }), { initialWeek: WEEK });
    await press("Editar semana");

    expect(bar().className.split(" ")).not.toContain("sticky");
    expect(bar().className.split(" ")).toContain("max-sm:sticky");
    expect(bar().className.split(" ")).toContain("sm:ml-auto");
  });
});

describe("AvailabilityView Sunday (AC-12)", () => {
  const sunday = { weekday: 7, start: "11:00", end: "12:00" };
  const both = [monday, sunday];

  it.each([
    ["a draft", drafted({ intervals: both })],
    ["the usual schedule", { usual: { intervals: both, from: "recurring" as const } }],
  ])("is neither shown nor sent from %s", async (_, state) => {
    show(weeks({ [WEEK]: state }));
    expect(blocks()).toBe(1);
    expect(undoButton()).toBeNull();

    await press("Enviar horario");
    expect(screen.getByRole("dialog").textContent).not.toMatch(/dom|11:00 a 12:00/i);
    await press("Confirmar");

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([monday]);
  });

  it("opens a sent week without pending changes and does not send it back", async () => {
    show(weeks({ [WEEK]: submitted({ intervals: both }) }), { initialWeek: WEEK });
    expect(blocks()).toBe(1);
    await press("Editar semana");
    expect(lineText()).toBe("");

    await press("Cancelar");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await press("Editar semana");
    await send("Enviar cambios");

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([monday]);
    // The server raises the revision, as it drops the stored Sunday.
    await press("Editar semana");
    await send("Enviar cambios");
    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 2 }]);
  });

  it.each([
    ["Copiar la semana anterior", { previous: { intervals: [friday, sunday], from: CURRENT } }],
    ["Usar mi horario habitual", { usual: { intervals: [friday, sunday], from: "recurring" as const } }],
  ])("is left out of «%s»", async (option, state) => {
    show(weeks({ [WEEK]: drafted({ ...state }) }));

    await pick(option);
    await press("Enviar horario");
    await press("Confirmar");

    expect(mocks.save.mock.lastCall?.[0].intervals).toEqual([friday]);
  });
});

describe("AvailabilityView weeks", () => {
  const BACK = "Ver la semana anterior";
  const FORWARD = "Ver la semana siguiente";

  it("AC-111: the arrows open the weeks beside the one on screen", async () => {
    show();

    await press(FORWARD);
    expect(chosenName()).toContain("18 al 23 ene");
    await press(BACK);
    await press(BACK);
    expect(chosenName()).toContain("4 al 9 ene");
    await press(BACK);
    expect(chosenName()).toContain("28 dic al 2 ene");
  });

  it.each([
    [OLDEST, BACK, FORWARD],
    [LAST, FORWARD, BACK],
  ])("AC-111: at the end of the list (%s) «%s» is disabled", async (initialWeek, blocked, free) => {
    show(weeks(), { initialWeek });
    const before = chosenName();

    expect(isDisabled(button(blocked))).toBe(true);
    expect(isDisabled(button(free))).toBe(false);
    await press(blocked);
    expect(chosenName()).toBe(before);
  });

  it("AC-13, AC-111: changing week without edits does not ask", async () => {
    show();

    await chooseWeek("Semana del 18 al 23 ene, Sin armar");

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(chosenName()).toContain("18 al 23 ene");
  });

  it.each([
    ["its chip", () => chooseWeek("Semana del 18 al 23 ene, Sin armar")],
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

    expect(chosenName()).toBe("Semana del 28 dic al 2 ene, Enviada");
    expect(lineText()).toBe("");
    expect(screen.getByText("lunes 28 dic, de 09:00 a 10:00")).toBeTruthy();
    expect(screen.queryByText(/recepción que lo cargue|el plazo/i)).toBeNull();
    expect(scope()).toBeNull();
    for (const name of [
      "Editar semana",
      "Enviar horario",
      "Agregar horario el lunes 28 dic",
    ]) {
      noButton(name);
    }
    await openMenu();
    expect(menuItems()).toEqual(["Ver las 24 horas"]);
  });

  it("AC-112: a past draft says «Borrador»", () => {
    show(weeks({ [PAST]: drafted() }), { initialWeek: PAST });

    expect(chosenName()).toBe("Semana del 28 dic al 2 ene, Borrador");
    expect(lineText()).toBe("No se envió");
    expect(blocks()).toBe(1);
  });

  it("AC-113: a past week without a record is empty, whatever could be suggested", () => {
    show(weeks({ [PAST]: { usual: { intervals: [monday], from: "recurring" } } }), { initialWeek: PAST });

    expect(chosenName()).toBe("Semana del 28 dic al 2 ene, Sin registro");
    expect(lineText()).toBe("");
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

  it("RN-10: the help speaks of no finger drag nor of copying", async () => {
    show();
    await pick("Ayuda");
    const text = screen.getByRole("dialog", { name: "Ayuda del calendario" }).textContent!;

    expect(text).toContain("Toca un turno para cambiar su inicio o su fin, o quitarlo.");
    expect(text).toContain("Con ratón, arrastra");
    expect(text).not.toMatch(/táctil|copiar|su día/i);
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
    expect(lineText()).toBe(VENCE);
    expect(undoButton()).toBeNull();
  });

  it("AC-02, AC-109: sends exactly the weeks chosen, naming what gets replaced", async () => {
    show(weeks({ "2027-01-25": drafted({ revision: 2, intervals: [friday] }) }));

    await press(REPEAT_4);
    await press("Enviar horario");
    expect(screen.getByText("Se enviará: 11 al 16 ene, 18 al 23 ene, 25 al 30 ene, 1 al 6 feb.")).toBeTruthy();
    expect(screen.getByText("Se reemplazará el horario de: 25 al 30 ene.")).toBeTruthy();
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
    expect(within(strip()).getAllByRole("button", { name: /, Enviada$/ })).toHaveLength(4);
  });

  it.each([
    [2, { "2027-01-25": { locked: true } }, WEEK, "Repetir 2 semanas, del 11 ene al 23 ene"],
    [3, {}, "2027-01-18", "Repetir 3 semanas, del 18 ene al 6 feb"],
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
      screen.getByText("Horario enviado para 11 al 16 ene, 18 al 23 ene, 25 al 30 ene, 1 al 6 feb."),
    ).toBeTruthy();
  });
});

describe("AvailabilityView sent week", () => {
  const sentWeek = (over: Partial<WeekState> = {}, staff = false) => weeks({ [WEEK]: submitted(over) }, staff);
  const open = (states = sentWeek(), props: Props = {}) => show(states, { initialWeek: WEEK, ...props });

  it("AC-35: opens read only, with no message and «Editar semana»", () => {
    open();

    expect(chosenName()).toBe("Semana del 11 al 16 ene, Enviada");
    expect(lineText()).toBe("");
    expect(screen.getByText(BLOCK)).toBeTruthy();
    expect(button("Editar semana")).toBeTruthy();
    for (const name of ["Enviar horario", "Enviar cambios", "Cancelar", BLOCK, ADD]) noButton(name);
  });

  it("AC-35: «Editar semana» edits, with the focus on «Cancelar», and writes nothing", async () => {
    open();
    await press("Editar semana");

    expect(document.activeElement).toBe(button("Cancelar"));
    for (const name of ["Cancelar", "Enviar cambios", REPEAT_4, BLOCK, ADD]) expect(button(name)).toBeTruthy();
    noButton("Editar semana");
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
    expect(lineText()).toBe("");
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
    expect(screen.getByText("Tu semana del 11 al 16 ene")).toBeTruthy();
    expect(screen.getByText("Lun 11 ene: 09:00 a 10:00")).toBeTruthy();
    cleanup();

    open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    await press("Enviar cambios");
    expect(screen.getByRole("dialog", { name: "Enviar cambios" })).toBeTruthy();
    expect(screen.getByText("Modificado: 09:00 a 10:00 pasa a 09:00 a 12:00")).toBeTruthy();
  });

  const noon = { ...monday, end: "12:00" };

  it("AC-102: after sending, read only with the focus on «Editar semana»", async () => {
    show();
    await send();

    expect(chosenName()).toBe("Semana del 11 al 16 ene, Enviada");
    expect(document.activeElement).toBe(button("Editar semana"));
  });

  it("AC-102, AC-104: a reading made before the send does not bring the previous content back", async () => {
    const { read } = open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    await send("Enviar cambios");
    expect(screen.getByText(UNTIL_NOON)).toBeTruthy();

    read(sentWeek());
    expect(screen.getByText(UNTIL_NOON)).toBeTruthy();
  });

  it("AC-102, AC-104: the reading that arrives before the answer of the action stays", async () => {
    const { read } = open();
    await press("Editar semana");
    await edit(BLOCK, "Fin", "12:00");
    const answer = pendingSave();
    await confirmSend("Enviar cambios");
    read(sentWeek({ revision: 2, intervals: [noon] }));
    // Still sending: the dialog keeps comparing with what was sent when it opened.
    expect(screen.getByText("Modificado: 09:00 a 10:00 pasa a 09:00 a 12:00")).toBeTruthy();

    await answer();
    await press("Cerrar");

    await press("Editar semana");
    mocks.save.mockResolvedValue({ ok: true });
    await confirmSend("Enviar cambios");
    expect(lastWeeks()).toEqual([{ weekStart: WEEK, revision: 2 }]);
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
    expect(lineText()).toBe(VENCE);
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
    expect(lineText()).toBe("Recepción aún ve lo anterior");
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

  it("AC-11, AC-38: undoes «Quitar» of the editor, which leaves the focus on «Agregar»", async () => {
    show();
    await press(BLOCK);
    await press("Quitar");

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button(ADD));
    await press("Deshacer");
    expect(block(BLOCK)).toBeTruthy();
  });

  it("AC-38: each «Listo» is one change", async () => {
    show();
    await press(BLOCK);
    type("Fin", "11:00");
    type("Inicio", "08:00");
    await press("Listo");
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
    await press("Listo");

    expect(editor()).toBeNull();
    expect(undoButton()).toBeNull();
  });

  it("AC-99: «Listo» changes the screen only, with the focus on the block", async () => {
    show();
    await edit(BLOCK, "Fin", "12:00");

    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(button(UNTIL_NOON));
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("AC-34, AC-99: Escape drops what was typed and returns to the block", async () => {
    show();
    await press(BLOCK);
    expect(document.activeElement).toBe(field("Inicio"));
    type("Fin", "12:00");

    await escape();

    expect(editor()).toBeNull();
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(button(BLOCK));
  });

  it("AC-10: the week offers no «Copiar a…», in the grid nor in the editor", async () => {
    show();
    noButton(/Copiar a/);
    await press(BLOCK);
    noButton(/Copiar a/);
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

  const announced = () => document.querySelector('p[aria-live="polite"]:not([data-testid])')!.textContent;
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

    expect(chips().every((chip) => chip.hasAttribute("data-disabled"))).toBe(true);
    expect(isDisabled(button("Ver la semana anterior"))).toBe(true);
    expect(isDisabled(button("Enviar horario"))).toBe(true);
    expect(isDisabled(button("Ver la semana siguiente"))).toBe(true);
    noButton(BLOCK);
    noButton(ADD);
    await answer();
  });
});

describe("AvailabilityView week state", () => {
  it("«⋯» is next to the title, out of the row of the strip, and the calendar follows the strip", () => {
    show();
    const row = strip().parentElement!;
    const calendar = screen.getByRole("group", { name: "Día" });

    expect(row.contains(button("Más opciones"))).toBe(false);
    expect(button("Más opciones").compareDocumentPosition(strip()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip().compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText("Esta semana")).toBeNull();
  });

  it("AC-10: turns are read the same whether sent or not", async () => {
    show();
    const turn = () => button(BLOCK);
    expect(turn().getAttribute("aria-describedby")).toBeNull();
    expect(turn().className).not.toContain("border-dashed");

    await send();

    expect(chosenName()).toBe("Semana del 11 al 16 ene, Enviada");
    expect(screen.getByText(BLOCK)).toBeTruthy();
    expect(screen.queryByText(/Enviado|Sin enviar/)).toBeNull();
  });

  it("AC-143: locked while being sent, the focus ends on the chosen week", async () => {
    const { read } = show();
    const answer = pendingSave();
    await confirmSend();
    read(weeks({ [WEEK]: submitted({ locked: true }) }));
    await answer();
    await press("Cerrar");

    noButton("Editar semana");
    expect(document.activeElement).toBe(chosenWeek());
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
    await escape();

    for (const [hour, count] of [[12, 2], [15, 3], [18, 4]]) {
      await tap(column(), hour);
      expect(blocks()).toBe(count);
      expect(screen.queryByRole("dialog")).toBeNull();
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

// jsdom has no layout: what gives the phone screen its shape is checked by its classes (RN-49).
describe("AvailabilityView phone screen", () => {
  const classesOf = (element: Element) => element.className.split(" ");
  const root = () => screen.getByRole("heading", { level: 1 }).closest(".flex-wrap:not(.sm\\:contents)")!;
  const calendarArea = () => screen.getByRole("group", { name: "Día" }).closest(".isolate")!;
  const bottomBar = (name: string) => button(name).closest(".max-sm\\:sticky")!;

  it("AC-149: below 640px takes the height under the top bar, as a column that keeps its scroll", () => {
    show();

    expect(classesOf(root())).toEqual(
      expect.arrayContaining(
        ["fixed", "inset-x-0", "top-12", "bottom-0", "flex-col", "flex-nowrap", "items-stretch", "overflow-y-auto", "overscroll-contain", "bg-muted", "px-4"].map(
          (name) => `max-sm:${name}`,
        ),
      ),
    );
    expect(root().className).not.toMatch(/(^| )(fixed|overflow-y-auto)( |$)/);
  });

  it("AC-149, AC-150: the calendar takes the rest, never under 200px, and scrolls inside", () => {
    show();

    expect(classesOf(calendarArea())).toEqual(
      expect.arrayContaining(["max-sm:flex-1", "max-sm:min-h-50", "max-sm:overflow-y-auto", "max-sm:overscroll-contain"]),
    );
    // Nothing stays over the calendar from 640px, so a focused turn needs no extra room.
    expect(calendarArea().className).not.toContain("scroll-mb");
  });

  it("AC-145: the action bar stays at the foot, and the title is smaller", () => {
    show();

    expect(classesOf(bottomBar("Enviar horario"))).toContain("max-sm:-mx-4");
    expect(classesOf(bottomBar("Enviar horario"))).not.toContain("max-sm:-mb-8");
    expect(classesOf(screen.getByRole("heading", { level: 1 }))).toContain("max-sm:text-title");
  });

  it("AC-151: «⋯» comes before «Profesional», which keeps the focus when another is chosen", () => {
    const { read } = show(weeks({}, true), STAFF);
    const select = screen.getByRole("combobox", { name: "Profesional" });

    expect(button("Más opciones").compareDocumentPosition(select) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    select.focus();
    read(weeks({}, true), { ...STAFF, professional: LUIS });

    expect(screen.getByRole("combobox", { name: "Profesional" })).toBe(select);
    expect(document.activeElement).toBe(select);
    expect(screen.getAllByRole("button", { name: "Más opciones" })).toHaveLength(1);
    expect(button("Más opciones").compareDocumentPosition(select) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("AvailabilityView swipe (RN-50)", () => {
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  const originalPointerEvent = window.PointerEvent;
  const originalWidth = window.innerWidth;
  const setWidth = (value: number) => Object.defineProperty(window, "innerWidth", { configurable: true, value });

  // jsdom has no layout: everything is 400px wide, and every day column shows 07:00 to 21:00 with one pixel per minute.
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
      ({ left: 0, right: 400, width: 400, top: 0, bottom: 840, height: 840 }) as DOMRect;
    setWidth(400);
  });
  afterAll(() => {
    window.PointerEvent = originalPointerEvent;
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    setWidth(originalWidth);
  });

  const zone = () => screen.getByTestId("week-swipe");
  const column = (day = "lunes 11 ene") => screen.getByRole("group", { name: day });
  const at = (x: number, y = 305) => ({ clientX: x, clientY: y, pointerType: "touch", button: 0 });
  const hold = (dx: number, on: Element = column()) => {
    fireEvent.pointerDown(on, at(200));
    fireEvent.pointerMove(on, at(200 + dx));
  };
  const swipe = async (dx: number, on?: Element) => {
    const target = on ?? document.querySelector("[data-day='1']")!;
    hold(dx, target);
    fireEvent.pointerUp(target, at(200 + dx));
    fireEvent.click(target, { detail: 1 });
    await flush();
  };
  const NEXT = "Semana del 18 al 23 ene, Sin armar";

  it.each([
    [-150, "18 al 23 ene"],
    [150, "4 al 9 ene"],
  ])("AC-152: a swipe of %i px on an empty space opens the week of the %s, and creates nothing", async (dx, range) => {
    show();
    await swipe(dx);

    expect(chosenName()).toContain(range);
    expect(blocks()).toBe(range === "4 al 9 ene" ? 0 : 1);
    expect(undoButton()).toBeNull();
    expect(editor()).toBeNull();
  });

  it("AC-152: works over the header of the calendar and over a read-only week, never over the strip or the action bar", async () => {
    show();
    // Outside the zone, and without the click: a dragged finger makes none.
    for (const outside of [strip(), button("Enviar horario")]) {
      hold(-150, outside);
      fireEvent.pointerUp(outside, at(50));
    }
    expect(chosenName()).toContain("11 al 16 ene");
    await swipe(150, screen.getByRole("group", { name: "Día" }));
    await swipe(150, screen.getByRole("group", { name: "Día" }));
    expect(chosenName()).toContain("28 dic");
  });

  it("AC-153: the content follows the finger and the destination can be read, until it goes back", () => {
    show();
    hold(-80);
    const label = screen.getByText("Semana del 18 al 23 ene");

    expect(label.getAttribute("aria-hidden")).toBe("true");
    const moved = zone().querySelector<HTMLElement>("[style]")!;
    expect(moved.style.getPropertyValue("--swipe-x")).toBe("-80px");
    expect(moved.className.split(" ")).toEqual(
      expect.arrayContaining([
        "translate-x-(--swipe-x)",
        "motion-reduce:translate-x-0",
        "in-data-[reduce-motion=true]:translate-x-0",
      ]),
    );
    expect(moved.contains(column())).toBe(true);

    fireEvent.pointerUp(column(), at(200));
    expect(screen.queryByText("Semana del 18 al 23 ene")).toBeNull();
    expect(moved.style.getPropertyValue("--swipe-x")).toBe("");
    expect(chosenName()).toContain("11 al 16 ene");
  });

  it.each([
    [LAST, -90, "No hay más semanas"],
    [OLDEST, 90, "No hay semanas anteriores"],
  ])("AC-153: at the end %s says so", (initialWeek, dx, text) => {
    show(weeks(), { initialWeek });
    hold(dx, zone().querySelector("[data-day='1']")!);

    expect(screen.getByText(text)).toBeTruthy();
  });

  it("AC-153: the new week comes in from the other side, without motion when it is reduced", async () => {
    show();
    const calendar = column();
    await swipe(-150);
    const entering = zone().firstElementChild!;

    expect(entering.className.split(" ")).toEqual(
      expect.arrayContaining([
        "animate-in",
        "slide-in-from-right",
        "motion-reduce:animate-none",
        "in-data-[reduce-motion=true]:animate-none",
      ]),
    );
    // The calendar is the same one, so it keeps its scroll.
    expect(column("lunes 18 ene")).toBe(calendar);
    await swipe(150);
    expect(zone().firstElementChild!.className).toContain("slide-in-from-left");
  });

  it("AC-153: a cancelled gesture after a swipe does not replay how the week came in", async () => {
    show();
    await swipe(-150);
    const day = column("lunes 18 ene");
    hold(-80, day);
    fireEvent.pointerCancel(day, at(120));

    expect(zone().firstElementChild!.className).not.toMatch(/animate-in|slide-in-from-/);
  });

  it("AC-152: only a phone lets the browser keep just the vertical scroll, in the zone and in the calendar", () => {
    show();
    const area = screen.getByRole("group", { name: "Día" }).closest(".isolate")!;

    for (const element of [zone(), area]) {
      expect(element.className.split(" ")).toEqual(
        expect.arrayContaining(["max-sm:touch-pan-y", "max-sm:touch-pinch-zoom"]),
      );
    }
    expect(zone().contains(strip())).toBe(false);
    expect(zone().contains(button("Enviar horario"))).toBe(false);
  });

  it("AC-154: a swipe over a turn does not open or move it, and the next tap still creates", async () => {
    show();
    await swipe(-150, button(BLOCK));
    expect(editor()).toBeNull();
    await swipe(150);
    expect(chosenName()).toContain("11 al 16 ene");
    expect(button(BLOCK)).toBeTruthy();
    expect(undoButton()).toBeNull();

    fireEvent.pointerDown(column(), at(200, 605));
    fireEvent.pointerUp(column(), at(200, 605));
    await flush();
    expect(blocks()).toBe(2);
  });

  it("AC-155: not while a draft is being saved, nor with a dialog or the menu open", async () => {
    show();
    await openMenu();
    await swipe(-150);
    expect(chosenName()).toContain("11 al 16 ene");
    cleanup();

    show();
    await press(BLOCK);
    await swipe(-150);
    await escape();
    expect(chosenName()).toContain("11 al 16 ene");

    const settle = pendingSave();
    await pick("Guardar borrador");
    await swipe(-150);
    expect(chosenName()).toContain("11 al 16 ene");
    await settle();
  });

  it("AC-156: with unsaved changes it asks first, and only confirming changes the week", async () => {
    show();
    await edit(BLOCK, "Fin", "12:00");
    await swipe(-150);

    expect(screen.getByRole("alertdialog", { name: "¿Cambiar de semana?" })).toBeTruthy();
    expect(screen.queryByText("Semana del 18 al 23 ene")).toBeNull();
    await press("Cancelar");
    expect(chosenName()).toContain("11 al 16 ene");
    expect(button(UNTIL_NOON)).toBeTruthy();

    await swipe(-150);
    await press("Cambiar de semana");
    expect(chosenName()).toBe(NEXT);
  });
});
