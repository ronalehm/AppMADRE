import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef, useState, type ReactNode, type Ref } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Interval, Schedule } from "../types/availability.types";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";

const MONDAY = "lunes 11 ene";
const morning = { weekday: 1, start: "09:00", end: "10:00" };
const late = { weekday: 1, start: "11:00", end: "12:00" };
// What a tap on 09:00 creates (RN-25).
const turn = { weekday: 1, start: "09:00", end: "09:40" };

const change = vi.fn();
const select = vi.fn();
const copy = vi.fn();
const capture = vi.fn();

// jsdom has no layout: every day column is 100px wide and starts at the top of the page.
const originalRect = HTMLElement.prototype.getBoundingClientRect;
const originalCapture = HTMLElement.prototype.setPointerCapture;
const originalPointerEvent = window.PointerEvent;

beforeAll(() => {
  window.PointerEvent = class extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? "mouse";
    }
  } as typeof PointerEvent;
  HTMLElement.prototype.setPointerCapture = capture;
  HTMLElement.prototype.getBoundingClientRect = function () {
    const day = Number(this.dataset.day ?? 1);
    return { left: (day - 1) * 100, right: day * 100, width: 100, top: 0 } as DOMRect;
  };
});

afterAll(() => {
  window.PointerEvent = originalPointerEvent;
  HTMLElement.prototype.setPointerCapture = originalCapture;
  HTMLElement.prototype.getBoundingClientRect = originalRect;
});

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

type Options = {
  schedule?: Schedule;
  selected?: Interval | null;
  readOnly?: boolean;
  disabled?: boolean;
  handle?: Ref<WeekCalendarHandle>;
  weekStart?: string;
  origin?: string | null;
  actions?: ReactNode;
};

function Harness({ schedule: initial = [], selected: initialSelected = null, handle, ...props }: Options) {
  const [schedule, setSchedule] = useState(initial);
  const [selected, setSelected] = useState(initialSelected);
  return (
    <WeekCalendar
      ref={handle}
      weekStart="2027-01-11"
      schedule={schedule}
      selected={selected}
      onChange={(next) => {
        change(next);
        setSchedule(next);
      }}
      onSelect={(block, options) => {
        select(block, options);
        setSelected(block);
      }}
      onCopyDay={copy}
      {...props}
    />
  );
}

const show = (options: Options = {}) => render(<Harness {...options} />);

const column = (day = MONDAY) => screen.getByRole("group", { name: day });
const block = (start: string, end: string, day = MONDAY) =>
  screen.getByRole("button", { name: `${day}, de ${start} a ${end}` });
const handle = (of: HTMLElement, edge: "start" | "end") =>
  of.parentElement!.querySelector<HTMLElement>(`[data-handle="${edge}"]`)!;

// The grid starts at 07:00 and an hour is 48px.
const y = (time: string, from = 7) => (Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) - from * 60) * 0.8;
const at = (time: string, weekday = 1, pointerType = "mouse") => ({
  clientX: (weekday - 1) * 100 + 50,
  clientY: y(time),
  pointerId: 1,
  pointerType,
  button: 0,
});
const down = (target: Element, time: string, weekday = 1, type = "mouse") =>
  fireEvent.pointerDown(target, at(time, weekday, type));
const move = (target: Element, time: string, weekday = 1, type = "mouse") =>
  fireEvent.pointerMove(target, at(time, weekday, type));
const up = (target: Element, time: string, weekday = 1, type = "mouse") =>
  fireEvent.pointerUp(target, at(time, weekday, type));
const drag = (target: Element, from: string, to: string, weekday = 1, toWeekday = weekday) => {
  down(target, from, weekday);
  move(target, to, toWeekday);
  up(target, to, toWeekday);
};
const click = (target: Element, time: string, type = "mouse") => {
  down(target, time, 1, type);
  up(target, time, 1, type);
};
const key = (target: Element, name: string, shiftKey = false) => fireEvent.keyDown(target, { key: name, shiftKey });

describe("WeekCalendar layout", () => {
  it("shows the seven dated days, the hour axis and each block placed by its time (AC-27)", () => {
    show({ schedule: [morning] });

    for (const day of ["lunes 11", "martes 12", "miércoles 13", "jueves 14", "viernes 15", "sábado 16", "domingo 17"]) {
      expect(column(`${day} ene`)).toBeTruthy();
    }
    expect(screen.getByText("07:00")).toBeTruthy();
    expect(screen.getByText("20:00")).toBeTruthy();
    const wrapper = block("09:00", "10:00").parentElement!;
    expect(wrapper.style.top).toBe("96px");
    expect(wrapper.style.height).toBe("48px");
    expect(block("09:00", "10:00").textContent).toBe("09:00 a 10:00");
    expect(within(column("martes 12 ene")).getByText("Sin horario")).toBeTruthy();
  });

  it("widens to show a block outside 07:00 to 21:00, and to 24 hours on request (AC-39)", () => {
    show({ schedule: [{ weekday: 1, start: "05:30", end: "06:30" }] });
    expect(screen.getByText("05:00")).toBeTruthy();
    expect(screen.queryByText("00:00")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ver las 24 horas" }));

    expect(screen.getByText("00:00")).toBeTruthy();
    expect(screen.getByText("23:00")).toBeTruthy();
  });

  it("opens one day on narrow screens on the first with blocks, and changes it (AC-41)", () => {
    show({ schedule: [{ weekday: 3, start: "09:00", end: "10:00" }] });
    const days = within(screen.getByRole("group", { name: "Día" }));
    const pressed = (name: string) => days.getByRole("button", { name }).getAttribute("aria-pressed");

    expect(pressed("miércoles 13 ene, con horarios")).toBe("true");
    fireEvent.click(days.getByRole("button", { name: "domingo 17 ene" }));

    expect(pressed("domingo 17 ene")).toBe("true");
    expect(column("domingo 17 ene").className).not.toContain("hidden");
    expect(column("miércoles 13 ene").className).toContain("hidden");
  });
});

describe("WeekCalendar toolbar (AC-92, AC-93)", () => {
  const help = () => screen.queryByRole("button", { name: "Ayuda del calendario" });

  it("shows the parent actions, a pressable «Ver 24 h» and the help button", () => {
    show({ actions: <button type="button">Deshacer</button> });
    const fullDay = screen.getByRole("button", { name: "Ver las 24 horas" });

    expect(screen.getByRole("button", { name: "Deshacer" })).toBeTruthy();
    expect(fullDay.textContent).toBe("Ver 24 h");
    expect(fullDay.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(fullDay);
    expect(fullDay.getAttribute("aria-pressed")).toBe("true");
    expect(help()!.getAttribute("title")).toBe("Ayuda del calendario");
  });

  it("opens the gestures in a dialog that Escape closes, giving the focus back", async () => {
    show();
    expect(screen.queryByText(/Arrastra en un espacio vacío/)).toBeNull();

    help()!.focus();
    fireEvent.click(help()!);
    const dialog = await screen.findByRole("dialog", { name: "Ayuda del calendario" });
    expect(dialog.textContent).toContain("Arrastra en un espacio vacío para crear un horario");
    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(help()));
  });

  it("shows where the suggested schedule comes from, only when told", () => {
    show({ origin: "Habitual registrado." });
    expect(screen.getByText("Habitual registrado.")).toBeTruthy();
    cleanup();

    show({ origin: null });
    expect(screen.queryByText("Habitual registrado.")).toBeNull();
  });

  it("keeps «Ver las 24 horas» and drops the help in a read-only week (AC-91)", () => {
    show({ readOnly: true });
    expect(screen.getByRole("button", { name: "Ver las 24 horas" })).toBeTruthy();
    expect(help()).toBeNull();
  });

  it("gives the compact day buttons an accessible name and a title", () => {
    show({ schedule: [morning] });
    for (const name of [`Agregar horario el ${MONDAY}`, `Copiar a… el horario del ${MONDAY}`]) {
      const button = screen.getByRole("button", { name });
      expect(button.textContent).toBe("");
      expect(button.getAttribute("title")).toBe(name);
    }
  });

  it("draws a faint line every 20 minutes (RN-25)", () => {
    show();
    const lines = column().style.backgroundImage;
    expect(lines).toContain("16px");
    expect(lines).toContain("32px");
    expect(lines).not.toContain("24px");
  });

  it("says why a block cannot be moved above the grid, not under it", () => {
    show({ schedule: [morning, { weekday: 1, start: "10:00", end: "11:00" }] });
    key(block("09:00", "10:00"), "ArrowDown");
    const message = screen.getByText("Ese horario se superpone con otro del lunes 11 ene.");

    expect(message.compareDocumentPosition(column()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("WeekCalendar mouse", () => {
  it.each([
    ["09:00", "12:00"],
    ["12:00", "09:00"],
  ])("creates by dragging from %s to %s with a preview (AC-28)", (from, to) => {
    show();
    down(column(), from);
    move(column(), to);

    expect(screen.getByTestId("drag-preview").textContent).toBe("09:00 a 12:00");
    expect(change).not.toHaveBeenCalled();
    up(column(), to);

    expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 1, start: "09:00", end: "12:00" }]);
    expect(block("09:00", "12:00")).toBeTruthy();
    expect(screen.queryByTestId("drag-preview")).toBeNull();
    expect(capture).toHaveBeenCalledWith(1);
  });

  it("creates 40 minutes from the 20 minute step clicked (AC-80)", () => {
    show();
    click(column(), "15:10");
    expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 1, start: "15:00", end: "15:40" }]);
  });

  it("resizes by either edge (AC-29)", () => {
    show({ schedule: [morning] });
    drag(handle(block("09:00", "10:00"), "end"), "10:00", "13:00");
    drag(handle(block("09:00", "13:00"), "start"), "09:00", "08:00");

    expect(change).toHaveBeenLastCalledWith([{ weekday: 1, start: "08:00", end: "13:00" }]);
  });

  it("stops resizing at the neighbour (AC-31)", () => {
    show({ schedule: [morning, late] });
    drag(handle(block("09:00", "10:00"), "end"), "10:00", "11:30");

    expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 1, start: "09:00", end: "11:00" }, late]);
  });

  it("moves to another time and day keeping the duration (AC-30)", () => {
    show({ schedule: [{ weekday: 1, start: "09:10", end: "10:00" }] });
    drag(block("09:10", "10:00"), "09:30", "11:30", 1, 3);

    expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 3, start: "11:20", end: "12:10" }]);
    expect(select).not.toHaveBeenCalled();
  });

  it("keeps the moved block selected when it was", () => {
    show({ schedule: [morning], selected: morning });
    drag(block("09:00", "10:00"), "09:00", "14:00");

    expect(select).toHaveBeenLastCalledWith({ weekday: 1, start: "14:00", end: "15:00" }, undefined);
  });

  it("marks an occupied target with text and rejects it (AC-31)", () => {
    show({ schedule: [morning, late] });
    const target = block("09:00", "10:00");
    down(target, "09:00");
    move(target, "11:00");

    expect(screen.getByTestId("drag-preview").textContent).toContain("Ocupado");
    up(target, "11:00");

    expect(change).not.toHaveBeenCalled();
    expect(screen.getByText("Ese horario se superpone con otro del lunes 11 ene.")).toBeTruthy();
    expect(block("09:00", "10:00")).toBeTruthy();
  });

  it("selects on a movement under 4px without changing minutes (AC-30)", () => {
    const odd = { weekday: 1, start: "09:10", end: "10:00" };
    show({ schedule: [odd] });
    const target = block("09:10", "10:00");
    down(target, "09:30");
    fireEvent.pointerMove(target, { ...at("09:30"), clientY: y("09:30") + 3 });
    up(target, "09:30");

    expect(change).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledExactlyOnceWith(odd, undefined);
  });

  it("does not report a drag that ends where it started", () => {
    show({ schedule: [morning] });
    const target = block("09:00", "10:00");
    down(target, "09:00");
    move(target, "13:00");
    move(target, "09:00");
    up(target, "09:00");

    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  it.each([
    ["ends where it started", "09:00", 1],
    ["ends 3px from where it started", "09:03", 1],
    ["only moves sideways", "09:00", 3],
  ])("creates nothing, with no preview, when a creation drag %s", (_, to, weekday) => {
    show();
    down(column(), "09:00");
    move(column(), "11:00");
    move(column(), to, weekday);
    expect(screen.queryByTestId("drag-preview")).toBeNull();
    up(column(), to, weekday);

    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  it.each(["Delete", "ArrowDown"])("cancels the drag when %s changes the dragged block", (name) => {
    show({ schedule: [morning] });
    const target = block("09:00", "10:00");
    down(target, "09:00");
    move(target, "14:00");
    key(target, name);

    expect(screen.queryByTestId("drag-preview")).toBeNull();
    move(column(), "15:00");
    expect(screen.queryByTestId("drag-preview")).toBeNull();
    up(column(), "15:00");
    expect(change).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["pointercancel", () => fireEvent.pointerCancel(column(), at("12:00"))],
  ])("leaves everything as it was on %s (AC-32)", (_, cancel) => {
    show({ schedule: [morning] });
    const target = block("09:00", "10:00");
    down(target, "09:00");
    move(target, "14:00");
    cancel();

    expect(screen.queryByTestId("drag-preview")).toBeNull();
    up(target, "14:00");
    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  it("ignores the secondary button", () => {
    show();
    fireEvent.pointerDown(column(), { ...at("09:00"), button: 2 });
    up(column(), "09:00");
    expect(change).not.toHaveBeenCalled();
  });
});

describe("WeekCalendar touch and pen", () => {
  it.each(["touch", "pen"])("creates a turn and selects it with a %s tap (AC-42)", (type) => {
    show();
    click(column(), "09:00", type);

    expect(change).toHaveBeenCalledExactlyOnceWith([turn]);
    expect(select).toHaveBeenCalledExactlyOnceWith(turn, undefined);
  });

  it("only deselects with a tap on empty space while a block is selected", () => {
    show({ schedule: [morning], selected: morning });
    click(column(), "15:00", "touch");

    expect(change).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledExactlyOnceWith(null, undefined);
  });

  it("does not create or move by dragging without a selection (AC-42)", () => {
    show({ schedule: [morning] });
    for (const target of [column(), block("09:00", "10:00")]) {
      down(target, "09:00", 1, "touch");
      move(target, "14:00", 1, "touch");
      up(target, "14:00", 1, "touch");
    }

    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });

  it("selects an unselected block with a tap", () => {
    show({ schedule: [morning] });
    click(block("09:00", "10:00"), "09:30", "touch");
    expect(select).toHaveBeenCalledExactlyOnceWith(morning, undefined);
  });

  it("drags only the selected block and its edges, which alone block scrolling (AC-42)", () => {
    show({ schedule: [morning, { weekday: 1, start: "15:00", end: "16:00" }], selected: morning });
    const selected = block("09:00", "10:00");

    expect(selected.parentElement!.className).toContain("touch-none");
    expect(block("15:00", "16:00").parentElement!.className).not.toContain("touch-none");
    expect(handle(block("15:00", "16:00"), "end").className).toContain("pointer-coarse:hidden");
    expect(handle(selected, "end").className).toContain("pointer-coarse:h-11");
    const end = handle(selected, "end");
    down(end, "10:00", 1, "touch");
    move(end, "13:00", 1, "touch");
    up(end, "13:00", 1, "touch");

    expect(change).toHaveBeenLastCalledWith([
      { weekday: 1, start: "09:00", end: "13:00" },
      { weekday: 1, start: "15:00", end: "16:00" },
    ]);
  });
});

describe("WeekCalendar keyboard and header", () => {
  it("opens the editor from a block with Enter or space", () => {
    show({ schedule: [morning] });
    // A keyboard activation is a click without a pointer.
    fireEvent.click(block("09:00", "10:00"));

    expect(select).toHaveBeenCalledExactlyOnceWith(morning, { focusEditor: true });
    expect(block("09:00", "10:00").getAttribute("aria-pressed")).toBe("true");
  });

  it("moves in time and day, resizes and keeps the focus and announcement (AC-34)", () => {
    show({ schedule: [morning] });
    block("09:00", "10:00").focus();

    key(block("09:00", "10:00"), "ArrowDown");
    expect(document.activeElement).toBe(block("09:20", "10:20"));
    key(block("09:20", "10:20"), "ArrowUp");
    key(block("09:00", "10:00"), "ArrowDown", true);
    expect(document.activeElement).toBe(block("09:00", "10:20"));
    key(block("09:00", "10:20"), "ArrowRight");

    expect(document.activeElement).toBe(block("09:00", "10:20", "martes 12 ene"));
    expect(column("martes 12 ene").className).not.toContain("hidden");
    expect(screen.getByText("martes 12 ene, de 09:00 a 10:20.").getAttribute("aria-live")).toBe("polite");
    key(block("09:00", "10:20", "martes 12 ene"), "ArrowLeft");
    expect(change).toHaveBeenLastCalledWith([{ weekday: 1, start: "09:00", end: "10:20" }]);
  });

  it.each(["altKey", "ctrlKey", "metaKey"])("leaves the arrows with %s to the browser", (modifier) => {
    show({ schedule: [morning] });
    for (const name of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      expect(fireEvent.keyDown(block("09:00", "10:00"), { key: name, [modifier]: true })).toBe(true);
    }
    expect(change).not.toHaveBeenCalled();
  });

  it("says why a block cannot be moved (AC-31)", () => {
    show({ schedule: [morning, { weekday: 1, start: "10:00", end: "11:00" }] });
    key(block("09:00", "10:00"), "ArrowDown");

    expect(change).not.toHaveBeenCalled();
    expect(screen.getByText("Ese horario se superpone con otro del lunes 11 ene.")).toBeTruthy();
  });

  it.each(["Delete", "Backspace"])("removes with %s and focuses Agregar of that day (AC-34)", (name) => {
    show({ schedule: [morning], selected: morning });
    key(block("09:00", "10:00"), name);

    expect(change).toHaveBeenCalledExactlyOnceWith([]);
    expect(select).toHaveBeenLastCalledWith(null, undefined);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: `Agregar horario el ${MONDAY}` }));
  });

  it("closes the editor with Escape", () => {
    show({ schedule: [morning], selected: morning });
    key(block("09:00", "10:00"), "Escape");
    expect(select).toHaveBeenCalledExactlyOnceWith(null, undefined);
  });

  it("adds the default block from the day header and warns when the day is full (AC-35)", () => {
    show({ schedule: [{ weekday: 2, start: "22:00", end: "23:59" }] });
    fireEvent.click(screen.getByRole("button", { name: `Agregar horario el ${MONDAY}` }));
    expect(change).toHaveBeenLastCalledWith([
      { weekday: 1, start: "10:00", end: "10:40" },
      { weekday: 2, start: "22:00", end: "23:59" },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Agregar horario el martes 12 ene" }));

    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByText("No queda espacio para agregar un horario el martes 12 ene.")).toBeTruthy();
  });

  it("asks to copy a day, unless it is empty (AC-36)", () => {
    show({ schedule: [morning] });
    fireEvent.click(screen.getByRole("button", { name: `Copiar a… el horario del ${MONDAY}` }));

    expect(copy).toHaveBeenCalledExactlyOnceWith(1);
    const empty = screen.getByRole("button", { name: "Copiar a… el horario del martes 12 ene" });
    expect((empty as HTMLButtonElement).disabled).toBe(true);
  });

  it("lets the parent give the focus back to a block or a day", () => {
    const ref = createRef<WeekCalendarHandle>();
    show({ schedule: [morning], handle: ref });

    ref.current!.focusBlock(morning);
    expect(document.activeElement).toBe(block("09:00", "10:00"));
    ref.current!.focusAdd(2);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Agregar horario el martes 12 ene" }));
  });
});

describe("WeekCalendar focus on narrow screens", () => {
  const toggleDay = (name: string) =>
    fireEvent.click(within(screen.getByRole("group", { name: "Día" })).getByRole("button", { name }));

  it("shows the day of a block or an «Agregar» before focusing it", () => {
    const ref = createRef<WeekCalendarHandle>();
    show({ schedule: [morning], handle: ref });
    const focused: boolean[] = [];
    // jsdom focuses hidden elements: record whether the column was on screen when the focus arrived.
    const record = () => focused.push(!column().className.includes("hidden"));
    block("09:00", "10:00").addEventListener("focus", record);

    toggleDay("domingo 17 ene");
    act(() => ref.current!.focusBlock(morning));
    act(() => ref.current!.focusAdd(3));

    expect(focused).toEqual([true]);
    expect(column("miércoles 13 ene").className).not.toContain("hidden");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Agregar horario el miércoles 13 ene" }));
  });
});

describe("WeekCalendar locked (AC-40)", () => {
  it.each([{ readOnly: true }, { disabled: true }])("changes nothing with %o", (options) => {
    const { container } = show({ schedule: [morning], selected: morning, ...options });
    const shown = within(column()).getByText(`${MONDAY}, de 09:00 a 10:00`);

    expect(container.querySelector("[data-handle]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ayuda del calendario" }) === null).toBe("readOnly" in options);
    expect(screen.queryByRole("button", { name: /Agregar|Copiar|de 09:00/ })).toBeNull();
    drag(column(), "14:00", "16:00");
    drag(shown, "09:00", "14:00");
    click(column(), "14:00", "touch");
    key(shown, "Delete");

    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });
});
