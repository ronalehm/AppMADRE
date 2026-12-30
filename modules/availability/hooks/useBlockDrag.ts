"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";

import type { Interval, Schedule } from "../types/availability.types";
import { createBlock, moveBlock, moveTarget, resizeBlock, sameBlock } from "../utils/calendar";

// A smaller movement, in pixels of the pointer, is a click or a tap. A finger is less steady than a mouse.
const MOUSE_THRESHOLD = 4;
const TOUCH_THRESHOLD = 10;

export type DragPreview = { block: Interval; source?: Interval; valid: boolean };

// "create" starts on empty space, "tap" is a touch that cannot drag (a swipe scrolls the page).
type Gesture = {
  pointerId: number;
  touch: boolean;
  kind: "create" | "move" | "start" | "end" | "tap";
  // What a drag would change, and what a tap would open.
  block?: Interval;
  seen?: Interval;
  weekday: number;
  // Where the pointer went down in its column, in minutes and in pixels.
  minutes: number;
  offset: number;
  x: number;
  y: number;
  moved: boolean;
};

type UseBlockDragOptions = {
  schedule: Schedule;
  selected: Interval | null;
  // Read only or saving: no gesture starts, and one in progress has no effect.
  locked: boolean;
  // First and last minute shown by the grid.
  from: number;
  to: number;
  change: (next: Schedule) => void;
  select: (block: Interval | null) => void;
  // A click or tap on a block, or its activation with the keyboard.
  open: (block: Interval, fromKeyboard: boolean) => void;
  // A move onto an occupied time.
  reject: (weekday: number) => void;
};

export const blockKey = ({ weekday, start, end }: Interval) => `${weekday}-${start}-${end}`;

// The block an edit left that was not there before.
const added = (next: Schedule, previous: Schedule) => next.find((block) => !previous.includes(block));

// Pointer events of the grid body. Each day column is a `data-day`, each block wrapper a `data-block`
// (its key) and each edge a `data-handle`. Positions are measured against the columns on every event,
// so they are right whatever the height of an hour is (RN-40) and when the page scrolls during a drag.
export function useBlockDrag({ schedule, selected, locked, from, to, change, select, open, reject }: UseBlockDragOptions) {
  const gesture = useRef<Gesture | null>(null);
  // The block tapped, until the click that follows opens it. Opening on pointerup would put the dialog under that
  // click, which would close it.
  const tapped = useRef<Interval | null>(null);
  const [preview, setPreview] = useState<DragPreview | null>(null);

  function cancel() {
    gesture.current = null;
    setPreview(null);
  }

  // The keyboard can change or remove the block while it is being dragged.
  const gone = (block?: Interval) => block !== undefined && !schedule.some((other) => sameBlock(other, block));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // A long press leaves no click behind.
      tapped.current = null;
      if (event.key !== "Escape" || !gesture.current) return;
      // Cancelling the drag is all this Escape does.
      event.stopPropagation();
      gesture.current = null;
      setPreview(null);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  const columns = (grid: HTMLElement) => Array.from(grid.querySelectorAll<HTMLElement>("[data-day]"));

  function positionIn(column: HTMLElement, clientY: number) {
    const { top, height } = column.getBoundingClientRect();
    const offset = clientY - top;
    return { offset, minutes: Math.round(from + (offset * (to - from)) / height) };
  }

  const blockAt = (element: Element | null) => {
    const key = element?.closest<HTMLElement>("[data-block]")?.dataset.block;
    return schedule.find((other) => blockKey(other) === key);
  };

  // The touch area of a handle covers its neighbours: a tap there goes to the block seen under the finger, if any.
  function blockSeen(target: HTMLElement, column: HTMLElement, clientY: number) {
    if (!target.closest("[data-handle]")) return blockAt(target);
    const own = target.closest("[data-block]");
    const under = Array.from(column.querySelectorAll("[data-block]")).filter((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return top <= clientY && clientY < bottom;
    });
    return blockAt(under.find((element) => element === own) ?? under[0] ?? null);
  }

  // Where the pointer is: the day under it (the origin one when it is outside every column) and the minute.
  function locate(event: PointerEvent<HTMLElement>, origin: number) {
    const all = columns(event.currentTarget);
    const under = all.find((column) => {
      const { left, right } = column.getBoundingClientRect();
      return left <= event.clientX && event.clientX < right;
    });
    const column = under ?? all.find((other) => Number(other.dataset.day) === origin);
    return column ? { weekday: Number(column.dataset.day), ...positionIn(column, event.clientY) } : null;
  }

  // What the gesture would leave with the pointer there. `next` is null when it cannot be applied.
  function outcome(current: Gesture, { weekday, minutes, offset }: { weekday: number; minutes: number; offset: number }) {
    const { kind, block } = current;
    const delta = minutes - current.minutes;
    if (kind === "create") {
      // Back where it started, or only sideways: nothing to create.
      if (Math.abs(offset - current.offset) < MOUSE_THRESHOLD) return { next: schedule, preview: null };
      const next = createBlock(schedule, current.weekday, current.minutes, minutes);
      const created = next && added(next, schedule);
      return { next, preview: created ? { block: created, valid: true } : null };
    }
    if (!block || kind === "tap") return null;
    if (kind === "move") {
      const next = moveBlock(schedule, block, weekday, delta);
      return { next, preview: { block: moveTarget(block, weekday, delta), source: block, valid: next !== null } };
    }
    const next = resizeBlock(schedule, block, kind, delta);
    return { next, preview: { block: added(next, schedule) ?? block, source: block, valid: true } };
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    tapped.current = null;
    if (locked || gesture.current || event.button !== 0) return;
    const target = event.target as HTMLElement;
    const column = target.closest<HTMLElement>("[data-day]");
    if (!column) return;

    const touch = event.pointerType === "touch" || event.pointerType === "pen";
    const block = blockAt(target);
    const edge = target.closest<HTMLElement>("[data-handle]")?.dataset.handle as "start" | "end" | undefined;
    const draggable = !touch || (block !== undefined && selected !== null && sameBlock(block, selected));

    gesture.current = {
      pointerId: event.pointerId,
      touch,
      kind: !draggable ? "tap" : block ? (edge ?? "move") : "create",
      block,
      seen: blockSeen(target, column, event.clientY),
      weekday: Number(column.dataset.day),
      ...positionIn(column, event.clientY),
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    if (draggable) event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (gone(current.block)) return cancel();
    const threshold = current.touch ? TOUCH_THRESHOLD : MOUSE_THRESHOLD;
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < threshold) return;
    current.moved = true;
    const point = locate(event, current.weekday);
    if (point) setPreview(outcome(current, point)?.preview ?? null);
  }

  // A new block is not selected, and leaves no other selected (RN-30).
  function create(next: Schedule) {
    change(next);
    if (selected) select(null);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    cancel();
    if (locked || gone(current.block)) return;

    const { block, kind, moved, seen, weekday, minutes } = current;
    if (!moved) {
      if (seen) {
        tapped.current = seen;
        return;
      }
      const next = createBlock(schedule, weekday, minutes, minutes);
      if (next) create(next);
      return;
    }
    if (kind === "tap") return;

    const point = locate(event, weekday);
    const result = point && outcome(current, point);
    if (!result || result.next === schedule) return;
    if (!result.next) {
      if (kind === "move" && result.preview) reject(result.preview.block.weekday);
      return;
    }
    if (kind === "create") return create(result.next);
    change(result.next);
    // The selection follows the block that was dragged.
    const dragged = added(result.next, schedule);
    if (block && dragged && selected && sameBlock(block, selected)) select(dragged);
  }

  function onClick(event: MouseEvent<HTMLElement>) {
    const tap = tapped.current;
    tapped.current = null;
    if (locked) return;
    // A click that no pointer started comes from the keyboard.
    const block = tap ?? (event.detail === 0 ? blockAt(event.target as HTMLElement) : undefined);
    if (block && !gone(block)) open(block, !tap);
  }

  return {
    preview: gone(preview?.source) ? null : preview,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: cancel, onClick },
  };
}
