import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, useState, type Ref } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Interval, Schedule } from "../types/availability.types";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";

const MONDAY = "lunes 11 ene";
const morning = { weekday: 1, start: "09:00", end: "10:00" };
const late = { weekday: 1, start: "11:00", end: "12:00" };

const change = vi.fn();
const select = vi.fn();
const open = vi.fn();
const copy = vi.fn();
const capture = vi.fn();

const HINT = { touch: "Toca un espacio", pointer: "Haz clic en un espacio" };

// jsdom has no layout: every day column is 100px wide, and heights come from the inline styles with this many
// pixels per hour. `scrolled` is how far above the viewport the columns start.
let hourPx = 48;
let scrolled = 0;
const px = (length: string) => Number(/\* ([\d.]+)\)/.exec(length)?.[1] ?? 0) * hourPx;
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
    const height = px(this.style.height);
    const top = px(this.style.top) - scrolled;
    return { left: (day - 1) * 100, right: day * 100, width: 100, top, height, bottom: top + height } as DOMRect;
  };
});

afterAll(() => {
  window.PointerEvent = originalPointerEvent;
  HTMLElement.prototype.setPointerCapture = originalCapture;
  HTMLElement.prototype.getBoundingClientRect = originalRect;
});

beforeEach(() => {
  vi.clearAllMocks();
  hourPx = 48;
  scrolled = 0;
});
afterEach(cleanup);

type Options = {
  schedule?: Schedule;
  selected?: Interval | null;
  readOnly?: boolean;
  disabled?: boolean;
  handle?: Ref<WeekCalendarHandle>;
  weekStart?: string;
  fullDay?: boolean;
  emptyHint?: { touch: string; pointer: string };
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
      onSelect={(block) => {
        select(block);
        setSelected(block);
      }}
      onOpen={open}
      onCopyDay={copy}
      fullDay={false}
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

// The grid starts at 07:00 unless told.
const y = (time: string, from = 7) => (Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) - from * 60) * (hourPx / 60) - scrolled;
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
  // A mouse also clicks after a drag.
  fireEvent.click(target, { detail: 1 });
};
const click = (target: Element, time: string, type = "mouse") => {
  down(target, time, 1, type);
  up(target, time, 1, type);
  fireEvent.click(target, { detail: 1 });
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
    expect(wrapper.style.top).toBe("calc(var(--hour) * 2)");
    expect(wrapper.style.height).toBe("calc(var(--hour) * 1)");
    expect(block("09:00", "10:00").textContent).toBe("09:00 a 10:00");
    expect(within(column("martes 12 ene")).getByText("Sin horario")).toBeTruthy();
  });

  it("widens to show a block outside 07:00 to 21:00, and to 24 hours on request (AC-39)", () => {
    const schedule = [{ weekday: 1, start: "05:30", end: "06:30" }];
    show({ schedule });
    expect(screen.getByText("05:00")).toBeTruthy();
    expect(screen.queryByText("00:00")).toBeNull();

    cleanup();
    show({ schedule, fullDay: true });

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

  it("makes an hour 72px below 1024px and 48px from there, only with CSS (AC-126)", () => {
    const { container } = show();
    expect(container.firstElementChild!.className).toContain("[--hour:72px] lg:[--hour:48px]");
    expect(column().style.height).toBe("calc(var(--hour) * 14)");
  });

  it("keeps the day selector and the actions of the day in the sticky header (AC-129)", () => {
    show();
    const sticky = screen.getByRole("group", { name: "Día" }).parentElement!;
    expect(sticky.className).toContain("sticky top-0");
    expect(within(sticky).getByRole("button", { name: `Agregar horario el ${MONDAY}` })).toBeTruthy();
  });
});

describe("WeekCalendar empty week (AC-128)", () => {
  const hints = () => [screen.queryByText(HINT.touch), screen.queryByText(HINT.pointer)];

  it("shows one hint for a finger and another for a mouse, until the first block", () => {
    show({ emptyHint: HINT });
    const [touch, pointer] = hints();
    expect(touch!.className).toBe("hidden pointer-coarse:inline");
    expect(pointer!.className).toBe("pointer-coarse:hidden");

    click(column(), "09:00", "touch");
    expect(hints()).toEqual([null, null]);
    key(block("09:00", "09:40"), "Delete");
    expect(hints()).not.toContain(null);
  });

  it.each([
    ["with blocks", { schedule: [morning], emptyHint: HINT }],
    ["in a read-only week", { readOnly: true, emptyHint: HINT }],
    ["unless told", {}],
  ])("shows none %s", (_, options) => {
    show(options);
    expect(hints()).toEqual([null, null]);
  });
});

describe("WeekCalendar header and lines", () => {
  it("has no bar of its own (AC-115)", () => {
    show();
    expect(screen.queryByRole("button", { name: /24 horas|Ayuda/ })).toBeNull();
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
    expect(lines).toContain(`calc(var(--hour) * ${20 / 60})`);
    expect(lines).toContain(`calc(var(--hour) * ${40 / 60})`);
    expect(lines).not.toContain("calc(var(--hour) * 0.5)");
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

    expect(select).toHaveBeenLastCalledWith({ weekday: 1, start: "14:00", end: "15:00" });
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

  it("opens the editor on a movement under 4px without changing minutes (AC-99)", () => {
    const odd = { weekday: 1, start: "09:10", end: "10:00" };
    show({ schedule: [odd] });
    const target = block("09:10", "10:00");
    down(target, "09:30");
    fireEvent.pointerMove(target, { ...at("09:30"), clientY: y("09:30") + 3 });
    up(target, "09:30");
    fireEvent.click(target, { detail: 1 });

    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledExactlyOnceWith(odd, undefined);
  });

  it("drags from 4px and does not open the editor on release (AC-127)", () => {
    show({ schedule: [morning], selected: morning });
    const target = block("09:00", "10:00");
    down(target, "09:30");
    fireEvent.pointerMove(target, { ...at("09:30"), clientY: y("09:30") + 6 });
    expect(screen.getByTestId("drag-preview")).toBeTruthy();
    fireEvent.pointerUp(target, { ...at("09:30"), clientY: y("09:30") + 6 });
    drag(target, "09:00", "14:00");

    expect(change).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
  });

  it("does not select or open what it creates, and drops the selection (RN-30)", () => {
    show({ schedule: [morning], selected: morning });
    drag(column(), "14:00", "16:00");
    click(column(), "17:00");
    fireEvent.click(screen.getByRole("button", { name: "Agregar horario el martes 12 ene" }));

    expect(change).toHaveBeenCalledTimes(3);
    expect(select).toHaveBeenCalledExactlyOnceWith(null);
    expect(open).not.toHaveBeenCalled();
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
  it.each(["touch", "pen"])("creates a turn with each %s tap, also with a selection, and opens nothing (AC-100)", (type) => {
    show({ schedule: [morning], selected: morning });
    for (const time of ["11:00", "13:10", "15:00"]) click(column(), time, type);

    expect(change).toHaveBeenLastCalledWith([
      morning,
      { weekday: 1, start: "11:00", end: "11:40" },
      { weekday: 1, start: "13:00", end: "13:40" },
      { weekday: 1, start: "15:00", end: "15:40" },
    ]);
    expect(change).toHaveBeenCalledTimes(3);
    expect(select).toHaveBeenCalledExactlyOnceWith(null);
    expect(open).not.toHaveBeenCalled();
  });

  it("avoids the double tap zoom", () => {
    show();
    expect(column().parentElement!.className).toContain("touch-manipulation");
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

  it.each([null, morning])("opens a block with a tap when the selection is %o (AC-99)", (selected) => {
    show({ schedule: [morning], selected });
    click(block("09:00", "10:00"), "09:30", "touch");

    expect(open).toHaveBeenCalledExactlyOnceWith(morning, undefined);
    expect(select).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it("waits for the click to open, so that it does not land on the dialog", () => {
    show({ schedule: [morning] });
    const target = block("09:00", "10:00");
    down(target, "09:30", 1, "touch");
    up(target, "09:30", 1, "touch");
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(target, { detail: 1 });
    expect(open).toHaveBeenCalledOnce();
  });

  it("forgets a long press, which has no click, when the keyboard opens another block", () => {
    show({ schedule: [morning, late] });
    down(block("09:00", "10:00"), "09:30", 1, "touch");
    up(block("09:00", "10:00"), "09:30", 1, "touch");
    key(block("11:00", "12:00"), "Enter");
    fireEvent.click(block("11:00", "12:00"));

    expect(open).toHaveBeenCalledExactlyOnceWith(late, { focusEditor: true });
  });

  it("takes a movement of 6px of a finger as a tap", () => {
    show({ schedule: [morning], selected: morning });
    const target = block("09:00", "10:00");
    const moved = { ...at("09:30", 1, "touch"), clientY: y("09:30") + 6 };
    down(target, "09:30", 1, "touch");
    fireEvent.pointerMove(target, moved);
    expect(screen.queryByTestId("drag-preview")).toBeNull();
    fireEvent.pointerUp(target, moved);
    fireEvent.click(target, { detail: 1 });

    expect(open).toHaveBeenCalledExactlyOnceWith(morning, undefined);
    expect(change).not.toHaveBeenCalled();
  });

  it("resolves a tap on a handle by what is seen under the finger (AC-127)", () => {
    const next = { weekday: 1, start: "10:00", end: "10:40" };
    show({ schedule: [morning, next], selected: morning });
    const target = block("09:00", "10:00");

    click(handle(target, "end"), "10:10", "touch");
    expect(open).toHaveBeenLastCalledWith(next, undefined);
    click(handle(target, "end"), "09:55", "touch");
    expect(open).toHaveBeenLastCalledWith(morning, undefined);
    expect(change).not.toHaveBeenCalled();

    click(handle(target, "start"), "08:30", "touch");
    expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 1, start: "08:20", end: "09:00" }, morning, next]);
    expect(open).toHaveBeenCalledTimes(2);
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

describe("WeekCalendar measured hour (AC-126)", () => {
  describe.each([
    [48, 0, false],
    [72, 0, false],
    [72, 500, false],
    [48, 300, true],
    [72, 900, true],
  ])("with %ipx per hour, %ipx scrolled and 24 hours: %s", (height, offset, fullDay) => {
    const clientY = (time: string) => y(time, fullDay ? 0 : 7);
    const point = (time: string, pointerType = "mouse") => ({ ...at(time, 1, pointerType), clientY: clientY(time) });
    const dragTo = (target: Element, from: string, to: string) => {
      fireEvent.pointerDown(target, point(from));
      fireEvent.pointerMove(target, point(to));
      fireEvent.pointerUp(target, point(to));
    };
    beforeEach(() => {
      hourPx = height;
      scrolled = offset;
    });

    it.each(["mouse", "touch"])("creates 15:00 to 15:40 at 15:10 with %s", (type) => {
      show({ fullDay });
      fireEvent.pointerDown(column(), point("15:10", type));
      fireEvent.pointerUp(column(), point("15:10", type));
      expect(change).toHaveBeenCalledExactlyOnceWith([{ weekday: 1, start: "15:00", end: "15:40" }]);
    });

    it("creates, moves and resizes to the hour under the pointer", () => {
      show({ fullDay });
      dragTo(column(), "09:00", "10:00");
      expect(change).toHaveBeenLastCalledWith([morning]);
      dragTo(block("09:00", "10:00"), "09:30", "15:30");
      expect(change).toHaveBeenLastCalledWith([{ weekday: 1, start: "15:00", end: "16:00" }]);
      dragTo(handle(block("15:00", "16:00"), "end"), "16:00", "17:20");
      expect(change).toHaveBeenLastCalledWith([{ weekday: 1, start: "15:00", end: "17:20" }]);
    });
  });
});

describe("WeekCalendar keyboard and header", () => {
  it("opens the editor from a block with Enter or space", () => {
    show({ schedule: [morning] });
    // A keyboard activation is a click without a pointer.
    fireEvent.click(block("09:00", "10:00"));

    expect(open).toHaveBeenCalledExactlyOnceWith(morning, { focusEditor: true });
    expect(select).not.toHaveBeenCalled();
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
    expect(select).toHaveBeenLastCalledWith(null);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: `Agregar horario el ${MONDAY}` }));
  });

  it("deselects with Escape", () => {
    show({ schedule: [morning], selected: morning });
    key(block("09:00", "10:00"), "Escape");
    expect(select).toHaveBeenCalledExactlyOnceWith(null);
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
    expect(screen.queryByRole("button", { name: /Agregar|Copiar|de 09:00/ })).toBeNull();
    drag(column(), "14:00", "16:00");
    drag(shown, "09:00", "14:00");
    click(column(), "14:00", "touch");
    click(shown, "09:30", "touch");
    fireEvent.click(shown);
    key(shown, "Delete");

    expect(open).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });
});
