"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import type { Interval, Schedule } from "../types/availability.types";
import { createBlock, moveBlock, moveTarget, resizeBlock, sameBlock } from "../utils/calendar";

export const HOUR_HEIGHT = 48;
// A smaller movement is a click.
const THRESHOLD = 4;

export type DragPreview = { block: Interval; source?: Interval; valid: boolean };

// "create" starts on empty space, "tap" is a touch that can only select (a swipe scrolls the page).
type Gesture = {
  pointerId: number;
  touch: boolean;
  kind: "create" | "move" | "start" | "end" | "tap";
  block?: Interval;
  weekday: number;
  minutes: number;
  x: number;
  y: number;
  moved: boolean;
};

type UseBlockDragOptions = {
  schedule: Schedule;
  selected: Interval | null;
  // Read only or saving: no gesture starts, and one in progress has no effect.
  locked: boolean;
  // First minute shown by the grid.
  from: number;
  change: (next: Schedule) => void;
  select: (block: Interval | null) => void;
  // A move onto an occupied time.
  reject: (weekday: number) => void;
};

export const blockKey = ({ weekday, start, end }: Interval) => `${weekday}-${start}-${end}`;

// The block an edit left that was not there before.
const added = (next: Schedule, previous: Schedule) => next.find((block) => !previous.includes(block));

// Pointer events of the grid body. Each day column is a `data-day`, each block wrapper a `data-block`
// (its key) and each edge a `data-handle`. Positions are measured against the columns on every event,
// so scrolling during a drag keeps them right.
export function useBlockDrag({ schedule, selected, locked, from, change, select, reject }: UseBlockDragOptions) {
  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<DragPreview | null>(null);

  function cancel() {
    gesture.current = null;
    setPreview(null);
  }

  // The keyboard can change or remove the block while it is being dragged.
  const gone = (block?: Interval) => block !== undefined && !schedule.some((other) => sameBlock(other, block));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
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

  const minutesAt = (column: HTMLElement, clientY: number) =>
    Math.round(from + ((clientY - column.getBoundingClientRect().top) * 60) / HOUR_HEIGHT);

  // Where the pointer is: the day under it (the origin one when it is outside every column) and the minute.
  function locate(event: PointerEvent<HTMLElement>, origin: number) {
    const all = columns(event.currentTarget);
    const under = all.find((column) => {
      const { left, right } = column.getBoundingClientRect();
      return left <= event.clientX && event.clientX < right;
    });
    const column = under ?? all.find((other) => Number(other.dataset.day) === origin);
    return column ? { weekday: Number(column.dataset.day), minutes: minutesAt(column, event.clientY) } : null;
  }

  // What the gesture would leave with the pointer there. `next` is null when it cannot be applied.
  function outcome(current: Gesture, weekday: number, minutes: number) {
    const { kind, block } = current;
    const delta = minutes - current.minutes;
    if (kind === "create") {
      // Back where it started, or only sideways: nothing to create.
      if ((Math.abs(delta) * HOUR_HEIGHT) / 60 < THRESHOLD) return { next: schedule, preview: null };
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
    if (locked || gesture.current || event.button !== 0) return;
    const target = event.target as HTMLElement;
    const column = target.closest<HTMLElement>("[data-day]");
    if (!column) return;

    const touch = event.pointerType === "touch" || event.pointerType === "pen";
    const key = target.closest<HTMLElement>("[data-block]")?.dataset.block;
    const block = schedule.find((other) => blockKey(other) === key);
    const edge = target.closest<HTMLElement>("[data-handle]")?.dataset.handle as "start" | "end" | undefined;
    const draggable = !touch || (block !== undefined && selected !== null && sameBlock(block, selected));

    gesture.current = {
      pointerId: event.pointerId,
      touch,
      kind: !draggable ? "tap" : block ? (edge ?? "move") : "create",
      block,
      weekday: Number(column.dataset.day),
      minutes: minutesAt(column, event.clientY),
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
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < THRESHOLD) return;
    current.moved = true;
    const point = locate(event, current.weekday);
    if (point) setPreview(outcome(current, point.weekday, point.minutes)?.preview ?? null);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    cancel();
    if (locked || gone(current.block)) return;

    const { block, kind, moved, touch, weekday, minutes } = current;
    if (!moved) {
      if (block) return select(block);
      // With a selection, a tap on empty space only clears it.
      if (touch && selected) return select(null);
      const next = createBlock(schedule, weekday, minutes, minutes);
      if (!next) return;
      change(next);
      const created = added(next, schedule);
      if (touch && created) select(created);
      return;
    }
    if (kind === "tap") return;

    const point = locate(event, weekday);
    const result = point && outcome(current, point.weekday, point.minutes);
    if (!result || result.next === schedule) return;
    if (!result.next) {
      if (kind === "move" && result.preview) reject(result.preview.block.weekday);
      return;
    }
    change(result.next);
    // The selection follows the block that was dragged.
    const dragged = added(result.next, schedule);
    if (block && dragged && selected && sameBlock(block, selected)) select(dragged);
  }

  return { preview: gone(preview?.source) ? null : preview, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: cancel } };
}
