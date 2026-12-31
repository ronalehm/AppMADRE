"use client";

import { useRef, useState, type DOMAttributes, type MouseEvent, type PointerEvent } from "react";

// RN-50. The swipe is only for a phone, and away from the edges, which belong to the «back» of the system.
const PHONE_WIDTH = 640;
const EDGE = 24;
// The same movement the grid takes as a drag and no longer as a tap.
const DECIDE = 10;
const HORIZONTAL = 1.5;
// To change: a part of the width of the zone, or a quick gesture (px and px/ms).
const DISTANCE = 0.25;
const FLICK_DISTANCE = 48;
const FLICK_SPEED = 0.5;
// How much the finger can give back, at release, without having come back.
const BACK = 24;
// At the first and last week the content resists.
const END_MAX = 48;
// With one of these open, the screen is not the one to swipe.
const POPUPS = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

export type SwipeDirection = "previous" | "next";

type UseWeekSwipeOptions = {
  // Saving or sending.
  disabled: boolean;
  canPrevious: boolean;
  canNext: boolean;
  onSwipe: (direction: SwipeDirection) => void;
};

type Gesture = {
  pointerId: number;
  x: number;
  y: number;
  time: number;
  width: number;
  // Unknown until the finger moves enough, and then it does not change.
  direction?: SwipeDirection;
  peak: number;
};

const REST = { offset: 0, target: null as SwipeDirection | null };

// Sideways movement towards the side of the direction: never negative.
const travel = (dx: number, direction: SwipeDirection) => Math.max(direction === "next" ? -dx : dx, 0);

// Swipe over a zone to go to the week before or after. It never captures the pointer: that would take the
// `pointerup` away from the grid inside, and the implicit capture of a touch is enough.
export function useWeekSwipe({ disabled, canPrevious, canNext, onSwipe }: UseWeekSwipeOptions) {
  const gesture = useRef<Gesture | null>(null);
  const swiped = useRef(false);
  const [moving, setMoving] = useState(REST);

  function cancel() {
    gesture.current = null;
    setMoving(REST);
  }

  // Dialogs and menus are portals: their events come up through React from outside the zone.
  const inside = (event: { currentTarget: Element; target: EventTarget }) =>
    event.currentTarget.contains(event.target as Node);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (!inside(event)) return;
    // A second finger.
    if (gesture.current || event.isPrimary === false) return cancel();
    swiped.current = false;
    const { pointerType, clientX, clientY } = event;
    if (disabled || (pointerType !== "touch" && pointerType !== "pen")) return;
    if (window.innerWidth >= PHONE_WIDTH || clientX < EDGE || window.innerWidth - clientX < EDGE) return;
    if ((event.target as Element).closest('[data-swipe="off"]') || document.querySelector(POPUPS)) return;
    gesture.current = {
      pointerId: event.pointerId,
      x: clientX,
      y: clientY,
      time: performance.now(),
      width: event.currentTarget.getBoundingClientRect().width,
      peak: 0,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.direction) {
      if (Math.hypot(dx, dy) < DECIDE) return;
      // More vertical than horizontal: the page or the calendar scrolls.
      if (Math.abs(dx) <= HORIZONTAL * Math.abs(dy)) return cancel();
      current.direction = dx < 0 ? "next" : "previous";
      swiped.current = true;
    }
    const { direction } = current;
    const distance = travel(dx, direction);
    current.peak = Math.max(current.peak, distance);
    const possible = direction === "next" ? canNext : canPrevious;
    const shown = possible ? distance : Math.min(distance / 3, END_MAX);
    setMoving(shown ? { offset: direction === "next" ? -shown : shown, target: direction } : REST);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    cancel();
    const { direction, width, peak, x, time } = current;
    if (!direction || disabled || !(direction === "next" ? canNext : canPrevious)) return;
    const distance = travel(event.clientX - x, direction);
    const quick = distance >= FLICK_DISTANCE && distance / (performance.now() - time) >= FLICK_SPEED;
    if (peak - distance <= BACK && (distance >= width * DISTANCE || quick)) onSwipe(direction);
  }

  // A swipe over a button does not press it. A click from the keyboard is never stopped.
  function onClickCapture(event: MouseEvent<HTMLElement>) {
    if (!swiped.current || !inside(event) || event.detail === 0) return;
    swiped.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  const handlers: Pick<
    DOMAttributes<HTMLElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture"
  > = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: cancel, onClickCapture };

  return { ...moving, handlers };
}
