import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { createPortal } from "react-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { useWeekSwipe } from "./useWeekSwipe";

const swipe = vi.fn();
const click = vi.fn();
const capture = vi.fn();
let now = 0;

const originalPointerEvent = window.PointerEvent;
const originalRect = HTMLElement.prototype.getBoundingClientRect;
const originalCapture = HTMLElement.prototype.setPointerCapture;
const originalWidth = window.innerWidth;
const setWidth = (value: number) => Object.defineProperty(window, "innerWidth", { configurable: true, value });

// jsdom has no layout: the zone is 400px wide.
beforeAll(() => {
  window.PointerEvent = class extends MouseEvent {
    pointerId: number;
    pointerType: string;
    isPrimary: boolean;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? "touch";
      this.isPrimary = init.isPrimary ?? true;
    }
  } as typeof PointerEvent;
  HTMLElement.prototype.getBoundingClientRect = () => ({ width: 400 }) as DOMRect;
  HTMLElement.prototype.setPointerCapture = capture;
});

afterAll(() => {
  window.PointerEvent = originalPointerEvent;
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  HTMLElement.prototype.setPointerCapture = originalCapture;
  setWidth(originalWidth);
});

beforeEach(() => {
  vi.clearAllMocks();
  now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  setWidth(400);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Options = { disabled?: boolean; canPrevious?: boolean; canNext?: boolean };

function Zone({ disabled = false, canPrevious = true, canNext = true }: Options) {
  const { offset, target, handlers } = useWeekSwipe({ disabled, canPrevious, canNext, onSwipe: swipe });
  return createElement(
    "div",
    { ...handlers, "data-testid": "zone" },
    createElement("output", null, `${offset} ${target}`),
    createElement("button", { type: "button", onClick: click }, "inside"),
    createElement("div", { "data-swipe": "off" }, createElement("span", null, "selected")),
    createPortal(createElement("p", null, "portal"), document.body),
  );
}

const state = () => screen.getByRole("status").textContent;
const zone = () => screen.getByTestId("zone");
type Point = { x?: number; y?: number; pointerId?: number; pointerType?: string; isPrimary?: boolean };
const init = ({ x = 200, y = 300, ...rest }: Point) => ({ clientX: x, clientY: y, ...rest });
const down = (point: Point = {}, on: Element = zone()) => fireEvent.pointerDown(on, init(point));
const move = (point: Point, on: Element = zone()) => fireEvent.pointerMove(on, init(point));
const up = (point: Point, on: Element = zone()) => fireEvent.pointerUp(on, init(point));
// Slow by default: only the distance counts.
const drag = (dx: number, { dy = 0, ms = 2000, from = {} as Point, on = undefined as Element | undefined } = {}) => {
  const x = from.x ?? 200;
  const y = from.y ?? 300;
  down({ ...from, x, y }, on);
  now += ms;
  move({ ...from, x: x + dx, y: y + dy }, on);
  up({ ...from, x: x + dx, y: y + dy }, on);
};

describe("useWeekSwipe", () => {
  it.each([
    [-120, "next"],
    [120, "previous"],
  ])("AC-152: a drag of %i px goes to the %s week", (dx, direction) => {
    render(createElement(Zone));
    drag(dx);
    expect(swipe.mock.calls).toEqual([[direction]]);
    expect(state()).toBe("0 null");
  });

  it("AC-153: follows the finger and names the side, and needs 25 % of the width", () => {
    render(createElement(Zone));
    down();
    move({ x: 104 });
    expect(state()).toBe("-96 next");
    now = 2000;
    up({ x: 104 });
    expect(swipe).not.toHaveBeenCalled();
    expect(state()).toBe("0 null");
    drag(-100);
    expect(swipe).toHaveBeenCalledWith("next");
  });

  it("AC-153: a quick gesture of 48 px or more changes; a slow or a short one does not", () => {
    render(createElement(Zone));
    drag(-47, { ms: 20 });
    drag(-48, { ms: 200 });
    expect(swipe).not.toHaveBeenCalled();
    drag(-48, { ms: 96 });
    expect(swipe).toHaveBeenCalledWith("next");
  });

  it.each([-150, 20, 150])("AC-153: coming back to %i px from -200 changes nothing", (back) => {
    render(createElement(Zone));
    down();
    move({ x: 0 });
    move({ x: 200 + back });
    up({ x: 200 + back });
    expect(swipe).not.toHaveBeenCalled();
    expect(state()).toBe("0 null");
  });

  it("AC-154: the direction is horizontal only above 1.5 times the vertical movement", () => {
    render(createElement(Zone));
    drag(-120, { dy: 80 });
    drag(-5, { dy: 200 });
    expect(swipe).not.toHaveBeenCalled();
    drag(-120, { dy: 79 });
    expect(swipe).toHaveBeenCalledTimes(1);
  });

  it("AC-154: a gesture decided vertical stays vertical", () => {
    render(createElement(Zone));
    down();
    move({ x: 200, y: 340 });
    move({ x: 0, y: 340 });
    expect(state()).toBe("0 null");
    up({ x: 0, y: 340 });
    expect(swipe).not.toHaveBeenCalled();
  });

  it.each([
    [23, 120, 0],
    [24, 120, 1],
    [377, -120, 0],
    [376, -120, 1],
  ])("AC-155: starting at x=%i", (x, dx, times) => {
    render(createElement(Zone));
    drag(dx, { from: { x } });
    expect(swipe).toHaveBeenCalledTimes(times);
  });

  it.each([
    [639, 1],
    [640, 0],
  ])("AC-155: with a window of %i px", (width, times) => {
    setWidth(width);
    render(createElement(Zone));
    drag(-120);
    expect(swipe).toHaveBeenCalledTimes(times);
  });

  it.each([
    ["mouse", 0],
    ["touch", 1],
    ["pen", 1],
  ])("AC-155: with %s", (pointerType, times) => {
    render(createElement(Zone));
    drag(-120, { from: { pointerType } });
    expect(swipe).toHaveBeenCalledTimes(times);
  });

  it("AC-154: a second finger or a cancelled pointer changes nothing", () => {
    render(createElement(Zone));
    down();
    move({ x: 80 });
    down({ pointerId: 2, isPrimary: false });
    expect(state()).toBe("0 null");
    up({ x: 80 });
    down();
    move({ x: 80 });
    fireEvent.pointerCancel(zone(), init({ x: 80 }));
    expect(state()).toBe("0 null");
    up({ x: 80 });
    expect(swipe).not.toHaveBeenCalled();
  });

  it("AC-155: not while disabled, from a place with the swipe off, or from a portal", () => {
    const { rerender } = render(createElement(Zone, { disabled: true }));
    drag(-120);
    rerender(createElement(Zone));
    drag(-120, { on: screen.getByText("selected") });
    drag(-120, { on: screen.getByText("portal") });
    expect(swipe).not.toHaveBeenCalled();
  });

  it.each(["dialog", "alertdialog", "menu", "listbox"])("AC-155: not with a %s open", (role) => {
    render(createElement(Zone));
    const popup = document.body.appendChild(document.createElement("div"));
    popup.setAttribute("role", role);
    drag(-120);
    popup.remove();
    expect(swipe).not.toHaveBeenCalled();
  });

  it.each([
    [{ canNext: false }, -90, "-30 next"],
    [{ canPrevious: false }, 90, "30 previous"],
    [{ canNext: false }, -300, "-48 next"],
  ])("AC-153: at an end %o resists with a drag of %i", (options, dx, expected) => {
    render(createElement(Zone, options));
    down();
    move({ x: 200 + dx });
    expect(state()).toBe(expected);
    up({ x: 200 + dx });
    expect(swipe).not.toHaveBeenCalled();
  });

  it("AC-154: cancels the click that follows a horizontal gesture only, without capturing the pointer", () => {
    render(createElement(Zone));
    const inside = screen.getByRole("button");
    drag(-20, { on: inside });
    fireEvent.click(inside, { detail: 1 });
    expect(click).not.toHaveBeenCalled();
    drag(0, { dy: 50, on: inside });
    fireEvent.click(inside, { detail: 1 });
    drag(-120, { on: inside });
    // From the keyboard.
    fireEvent.click(inside);
    expect(click).toHaveBeenCalledTimes(2);
    expect(capture).not.toHaveBeenCalled();
  });
});
