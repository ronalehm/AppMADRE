import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { WeekStrip, type WeekStripProps } from "./WeekStrip";

const items: WeekStripProps["items"] = [
  { weekStart: "2026-12-28", mark: "submitted", current: false },
  { weekStart: "2027-01-04", mark: "draft", current: true },
  { weekStart: "2027-01-11", mark: "pending", current: false },
  { weekStart: "2027-01-18", mark: "empty", current: false },
];

const NAMES = [
  "Semana del 28 dic al 2 ene, Enviada",
  "Semana del 4 al 9 ene, Borrador, esta semana",
  "Semana del 11 al 16 ene, Falta enviar",
  "Semana del 18 al 23 ene, Sin armar",
];

function renderStrip(over: Partial<WeekStripProps> = {}) {
  const props: WeekStripProps = { items, value: "2027-01-11", disabled: false, onChange: vi.fn(), ...over };
  const view = render(<WeekStrip {...props} />);
  return {
    ...view,
    props,
    update: (next: Partial<WeekStripProps>) => view.rerender(<WeekStrip {...props} {...next} />),
  };
}

const dot = (button: Element) => button.querySelector("[data-slot=week-dot]");
const chip = (index: number) => screen.getByRole("button", { name: NAMES[index] });
const previous = () => screen.getByRole("button", { name: "Ver la semana anterior" });
const next = () => screen.getByRole("button", { name: "Ver la semana siguiente" });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("WeekStrip", () => {
  it("shows every week in order, with only its dates and its state in the accessible name", () => {
    renderStrip();
    const group = screen.getByRole("group", { name: "Semana" });
    const chips = [...group.querySelectorAll("button")];
    expect(chips.map((button) => button.getAttribute("aria-label"))).toEqual(NAMES);
    expect(chips.map((button) => button.textContent)).toEqual([
      "28 dic al 2 ene",
      "4 al 9 ene",
      "11 al 16 ene",
      "18 al 23 ene",
    ]);
    expect(group.querySelectorAll("svg")).toHaveLength(0);
  });

  it("puts a dot, hidden from screen readers, only on the weeks that still have to be sent", () => {
    const marks = ["submitted", "draft", "unrecorded", "expired", "pending", "empty"] as const;
    renderStrip({
      items: marks.map((mark, index) => ({ weekStart: `2027-02-0${index + 1}`, mark, current: false })),
    });
    const dots = [...screen.getByRole("group").querySelectorAll("button")].map((button) => dot(button));
    expect(dots.map(Boolean)).toEqual([false, false, false, true, true, false]);
    for (const mark of [dots[3], dots[4]]) {
      expect(mark?.getAttribute("aria-hidden")).toBe("true");
      // A shape of its own, not only a color of the text.
      expect(mark?.className).toContain("rounded-full");
      expect(mark?.classList).toContain("size-1.5");
      expect(mark?.classList).toContain("bg-warning");
    }
  });

  it("fills only the current week, even when another one is chosen", () => {
    renderStrip();
    expect(chip(1).classList).toContain("bg-primary");
    expect(chip(1).classList).toContain("text-primary-foreground");
    expect(chip(1).classList).toContain("hover:bg-primary");
    for (const index of [0, 2, 3]) expect(chip(index).classList).not.toContain("bg-primary");
  });

  it("keeps the dot readable on the fill of the current week", () => {
    renderStrip({ items: [{ weekStart: "2027-01-04", mark: "pending", current: true }], value: "2027-01-04" });
    const mark = dot(screen.getByRole("button", { name: /esta semana/ }));
    expect(mark?.classList).toContain("bg-primary-foreground");
    expect(mark?.classList).not.toContain("bg-warning");
  });

  it("marks the chosen week with a bottom line, also on the filled current one, with no border or fill", () => {
    const { update } = renderStrip();
    const pressed = () => [0, 1, 2, 3].map((index) => chip(index).getAttribute("aria-pressed"));
    expect(pressed()).toEqual(["false", "false", "true", "false"]);
    // The line takes the color of the text, so it shows on the fill too.
    expect(chip(2).classList).toContain("aria-pressed:after:bg-current");
    expect(chip(2).classList).toContain("aria-pressed:bg-transparent");
    expect(chip(2).className).not.toContain("border-border");
    expect(chip(2).className).not.toContain("border-2");

    update({ value: "2027-01-04" });
    expect(chip(1).classList).toContain("aria-pressed:after:bg-current");
    expect(chip(1).classList).toContain("aria-pressed:bg-primary");
    expect(chip(1).classList).not.toContain("aria-pressed:bg-transparent");
  });

  it("mutes the past weeks with the readable muted color", () => {
    renderStrip();
    expect(chip(0).classList).toContain("text-muted-foreground");
    expect(chip(0).className).not.toContain("opacity-60");
    expect(chip(0).classList).not.toContain("bg-muted");
    for (const index of [1, 2, 3]) expect(chip(index).classList).not.toContain("text-muted-foreground");
  });

  it("chooses a week and keeps the chosen one when it is pressed again", () => {
    const { props } = renderStrip();
    fireEvent.click(chip(3));
    expect(props.onChange).toHaveBeenLastCalledWith("2027-01-18");
    fireEvent.click(chip(2));
    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect(chip(2).getAttribute("aria-pressed")).toBe("true");
  });

  it("moves to the neighbor weeks with the arrows", () => {
    const { props } = renderStrip();
    fireEvent.click(previous());
    expect(props.onChange).toHaveBeenLastCalledWith("2027-01-04");
    fireEvent.click(next());
    expect(props.onChange).toHaveBeenLastCalledWith("2027-01-18");
  });

  it("disables each arrow at its end without losing the focus", () => {
    const { props, update } = renderStrip({ value: "2026-12-28" });
    expect(previous().getAttribute("aria-disabled")).toBe("true");
    expect(next().getAttribute("aria-disabled")).not.toBe("true");
    previous().focus();
    fireEvent.click(previous());
    expect(props.onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(previous());

    update({ value: "2027-01-18" });
    expect(next().getAttribute("aria-disabled")).toBe("true");
    expect(previous().getAttribute("aria-disabled")).not.toBe("true");
  });

  it("disables the strip and the arrows while saving", () => {
    const { props } = renderStrip({ disabled: true });
    for (const button of screen.getAllByRole("button")) fireEvent.click(button);
    expect(props.onChange).not.toHaveBeenCalled();
    expect(previous().getAttribute("aria-disabled")).toBe("true");
    expect(next().getAttribute("aria-disabled")).toBe("true");
    expect(chip(0).hasAttribute("data-disabled")).toBe(true);
  });

  it("has a single tab stop and moves the focus between weeks with the keyboard", async () => {
    const { props } = renderStrip();
    await act(async () => {});
    const stops = () => [0, 1, 2, 3].filter((index) => chip(index).tabIndex === 0);
    expect(stops()).toEqual([2]);

    const [entry] = stops();
    act(() => chip(entry).focus());
    await act(async () => {
      fireEvent.keyDown(chip(entry), { key: "ArrowRight" });
    });
    expect(document.activeElement).toBe(chip(entry + 1));
    expect(stops()).toEqual([entry + 1]);
    expect(props.onChange).not.toHaveBeenCalled();
    expect(chip(entry + 1).className).toContain("focus-visible:ring-[3px]");
  });

  it("enters with Tab on the chosen week after it changes from the arrows or from outside", async () => {
    const { update } = renderStrip();
    await act(async () => {});
    const stops = () => [0, 1, 2, 3].filter((index) => chip(index).tabIndex === 0);

    act(() => next().focus());
    fireEvent.click(next());
    await act(async () => update({ value: "2027-01-18" }));
    expect(stops()).toEqual([3]);

    await act(async () => update({ value: "2026-12-28" }));
    expect(stops()).toEqual([0]);
  });

  it("gives the tab stop back to the chosen week when the focus leaves the strip", async () => {
    renderStrip();
    await act(async () => {});
    const stops = () => [0, 1, 2, 3].filter((index) => chip(index).tabIndex === 0);

    act(() => chip(2).focus());
    await act(async () => {
      fireEvent.keyDown(chip(2), { key: "ArrowLeft" });
    });
    // Inside the strip the tab stop follows the focus, so Shift+Tab leaves it.
    expect(document.activeElement).toBe(chip(1));
    expect(stops()).toEqual([1]);

    act(() => next().focus());
    expect(stops()).toEqual([2]);
  });

  // Chips of 112px every 120px, after the 3px that leave room for the focus ring.
  function measure(clientWidth: number) {
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
      return 3 + 120 * Math.max(NAMES.indexOf(this.getAttribute("aria-label") ?? ""), 0);
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(112);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
    return vi.spyOn(Element.prototype, "scrollLeft", "set");
  }

  it("centers the chosen week by scrolling only the strip", () => {
    const scroll = measure(358);
    const { update } = renderStrip();
    expect(scroll).toHaveBeenLastCalledWith(120);
    expect(scroll.mock.contexts.at(-1)).toBe(screen.getByRole("group"));

    update({ value: "2027-01-18" });
    expect(scroll).toHaveBeenLastCalledWith(240);
    update({ value: "2026-12-28" });
    expect(scroll).toHaveBeenLastCalledWith(0);
  });

  it("starts on the edge of a chip when the chosen one cannot sit in the exact center", () => {
    // Four chips fit, so centering the third one would cut the first and the last in half.
    const scroll = measure(478);
    renderStrip();
    expect(scroll).toHaveBeenLastCalledWith(0);
  });

  it("fits a whole number of chips at every strip width and snaps to their edges", () => {
    renderStrip();
    const group = screen.getByRole("group");
    for (const name of ["@container", "snap-x", "snap-mandatory", "scroll-px-[3px]"]) {
      expect(group.classList).toContain(name);
    }
    for (const name of NAMES) {
      const { classList } = screen.getByRole("button", { name });
      expect(classList).toContain("snap-start");
      expect(classList).not.toContain("snap-center");
      // From 640px, one more chip each time another 112px one and its gap fit.
      for (let count = 4; count <= 9; count++) {
        expect(classList).toContain(
          `sm:@min-[${count * 120 - 8}px]:w-[calc((100%-${(count - 1) / 2}rem)/${count})]`,
        );
      }
    }
  });

  it("hides the arrows on phones and keeps them from 640px", () => {
    renderStrip();
    expect(previous().classList).toContain("max-sm:hidden");
    expect(next().classList).toContain("max-sm:hidden");
  });

  it("fits three full chips in the strip on phones, each at least 44px tall with dates on two lines", () => {
    renderStrip();
    for (const name of NAMES) {
      const { classList } = screen.getByRole("button", { name });
      expect(classList).toContain("w-[calc((100%-1rem)/3)]");
      expect(classList).toContain("min-w-0");
      expect(classList).toContain("min-h-11");
      expect(classList).toContain("whitespace-normal");
      expect(classList).not.toContain("whitespace-nowrap");
    }
  });

  it("does not change the week when the strip is only scrolled", () => {
    const { props } = renderStrip();
    const group = screen.getByRole("group");
    fireEvent.scroll(group, { target: { scrollLeft: 300 } });
    expect(props.onChange).not.toHaveBeenCalled();
    expect(chip(2).getAttribute("aria-pressed")).toBe("true");
  });
});
