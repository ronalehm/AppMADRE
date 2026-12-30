"use client";

import { Copy, Plus } from "lucide-react";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { blockKey, HOUR_HEIGHT, useBlockDrag } from "../hooks/useBlockDrag";
import type { Interval, Schedule } from "../types/availability.types";
import {
  addDefaultBlock,
  moveBlock,
  removeBlock,
  resizeBlock,
  sameBlock,
  shortDay,
  STEP,
  toClock,
  toMinutes,
  visibleRange,
  WEEKDAYS,
} from "../utils/calendar";
import { addDays, dayLabel } from "../utils/weeks";

const COLUMNS = "grid grid-cols-[3.25rem_minmax(0,1fr)] lg:grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]";

// A line on every hour and a fainter one on every half hour.
const GRID_LINES = `repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px ${HOUR_HEIGHT / 2}px, color-mix(in srgb, var(--border) 45%, transparent) ${HOUR_HEIGHT / 2}px ${HOUR_HEIGHT / 2 + 1}px, transparent ${HOUR_HEIGHT / 2 + 1}px ${HOUR_HEIGHT}px)`;

const pixels = (minutes: number) => (minutes * HOUR_HEIGHT) / 60;

const firstDay = (schedule: Schedule) => (schedule.length ? Math.min(...schedule.map((block) => block.weekday)) : 1);

export type WeekCalendarHandle = {
  // For the editor to give the focus back when it closes.
  focusBlock: (block: Interval) => void;
  // For the editor after removing a block: «Agregar» of its day.
  focusAdd: (weekday: number) => void;
  // For edits made outside the grid: call it with the next week before it replaces `schedule`.
  announce: (next: Schedule) => void;
  // Drops what was said about content that is no longer on screen.
  clearMessage: () => void;
};

export type WeekCalendarProps = {
  // Monday of the week, YYYY-MM-DD.
  weekStart: string;
  // The week on screen: valid and sorted, as `utils/calendar.ts` returns it.
  schedule: Schedule;
  // Block being edited, matched by value; null when there is none.
  selected: Interval | null;
  // Every edit made on the grid. Never called when nothing changes.
  onChange: (next: Schedule) => void;
  // Selection changes, also when the selected block itself is moved, resized or removed. `focusEditor` comes
  // with a keyboard activation: the editor should take the focus on «Inicio».
  onSelect: (block: Interval | null, options?: { focusEditor: boolean }) => void;
  // «Copiar a…» of a day. Copying a single block belongs to the editor.
  onCopyDay: (weekday: number) => void;
  // A locked week (RN-04).
  readOnly?: boolean;
  // While saving.
  disabled?: boolean;
  // Shown next to «Ver las 24 horas», for «Deshacer» (RN-17).
  actions?: ReactNode;
  ref?: Ref<WeekCalendarHandle>;
};

// The week as an hour grid (RN-14 to RN-16). From 1024px it shows the seven days; below, one at a time.
export function WeekCalendar({
  weekStart,
  schedule,
  selected,
  onChange,
  onSelect,
  onCopyDay,
  readOnly = false,
  disabled = false,
  actions,
  ref,
}: WeekCalendarProps) {
  const root = useRef<HTMLDivElement>(null);
  // Focus to restore once the edited week is on screen.
  const pendingFocus = useRef<string | null>(null);
  const [fullDay, setFullDay] = useState(false);
  const [message, setMessage] = useState({ text: "", error: false });
  const [view, setView] = useState({ weekStart, day: firstDay(schedule), selected: selected?.weekday });

  // Another week starts over; the narrow view follows a selected block to its day.
  if (view.weekStart !== weekStart || view.selected !== selected?.weekday) {
    const sameWeek = view.weekStart === weekStart;
    setView({
      weekStart,
      day: selected?.weekday ?? (sameWeek ? view.day : firstDay(schedule)),
      selected: selected?.weekday,
    });
    if (!sameWeek) setMessage({ text: "", error: false });
  }

  const locked = readOnly || disabled;
  const range = visibleRange(schedule, fullDay);
  const height = pixels(range.to - range.from);
  const hours = Array.from({ length: (range.to - range.from) / 60 }, (_, index) => range.from + index * 60);
  const days = WEEKDAYS.map((long, index) => {
    const date = dayLabel(addDays(weekStart, index));
    return { weekday: index + 1, short: shortDay(long), date, name: `${long} ${date}` };
  });
  const dayName = (weekday: number) => days[weekday - 1].name;

  const setDay = (day: number) => setView((current) => ({ ...current, day }));
  const say = (text: string, error = false) => setMessage({ text, error });
  const describe = ({ weekday, start, end }: Interval) => `${dayName(weekday)}, de ${start} a ${end}`;
  const overlap = (weekday: number) => say(`Ese horario se superpone con otro del ${dayName(weekday)}.`, true);

  function announce(next: Schedule) {
    const added = next.filter((other) => !schedule.includes(other));
    const removed = schedule.filter((other) => !next.includes(other));
    if (added.length) say(`${added.map(describe).join("; ")}.`);
    else if (removed.length) say(`Quitado: ${removed.map(describe).join("; ")}.`);
  }

  function change(next: Schedule) {
    announce(next);
    onChange(next);
  }

  const { preview, handlers } = useBlockDrag({
    schedule,
    selected,
    locked,
    from: range.from,
    change,
    select: (block) => onSelect(block, undefined),
    reject: overlap,
  });

  const focus = (selector: string) => root.current?.querySelector<HTMLElement>(selector)?.focus();
  const blockSelector = (block: Interval) => `[data-block="${blockKey(block)}"] button`;
  const addSelector = (weekday: number) => `[data-add="${weekday}"]`;

  // On narrow screens a hidden day cannot take the focus: show it first.
  function focusOn(weekday: number, selector: string) {
    flushSync(() => setDay(weekday));
    focus(selector);
  }

  useImperativeHandle(ref, () => ({
    focusBlock: (block) => focusOn(block.weekday, blockSelector(block)),
    focusAdd: (weekday) => focusOn(weekday, addSelector(weekday)),
    announce,
    clearMessage: () => say(""),
  }));

  useEffect(() => {
    if (!pendingFocus.current) return;
    focus(pendingFocus.current);
    pendingFocus.current = null;
  });

  function onBlockKeyDown(event: KeyboardEvent, block: Interval) {
    const isSelected = selected !== null && sameBlock(block, selected);
    if (event.key === "Escape") {
      if (isSelected) onSelect(null, undefined);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      pendingFocus.current = addSelector(block.weekday);
      change(removeBlock(schedule, block));
      if (isSelected) onSelect(null, undefined);
      return;
    }

    const vertical = event.key === "ArrowUp" ? -STEP : event.key === "ArrowDown" ? STEP : 0;
    const horizontal = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    // With these modifiers the arrows belong to the browser.
    if ((!vertical && !horizontal) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();

    const next =
      event.shiftKey && vertical
        ? resizeBlock(schedule, block, "end", vertical)
        : moveBlock(schedule, block, block.weekday + horizontal, vertical);
    if (!next) return overlap(Math.min(Math.max(block.weekday + horizontal, 1), 7));
    const moved = next.find((other) => !schedule.includes(other));
    if (!moved) return;
    pendingFocus.current = blockSelector(moved);
    setDay(moved.weekday);
    change(next);
    if (isSelected) onSelect(moved, undefined);
  }

  function add(weekday: number) {
    const next = addDefaultBlock(schedule, weekday);
    if (!next) return say(`No queda espacio para agregar un horario el ${dayName(weekday)}.`, true);
    change(next);
  }

  const columnVisibility = (weekday: number) => (weekday === view.day ? "block" : "hidden lg:block");
  const headerButton = "h-11 px-2 text-xs lg:h-7 lg:w-full lg:pointer-coarse:h-11";

  return (
    <div ref={root} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 aria-pressed:border-primary aria-pressed:bg-primary-soft"
          aria-pressed={fullDay}
          onClick={() => setFullDay(!fullDay)}
        >
          Ver las 24 horas
        </Button>
        {actions}
      </div>

      <ToggleGroup
        aria-label="Día"
        variant="outline"
        spacing={1}
        className="w-full lg:hidden"
        value={[String(view.day)]}
        onValueChange={([next]) => next && setDay(Number(next))}
      >
        {days.map(({ weekday, short, date, name }) => {
          const busy = schedule.some((block) => block.weekday === weekday);
          return (
            <ToggleGroupItem
              key={weekday}
              value={String(weekday)}
              className="h-auto min-h-14 min-w-0 flex-1 shrink flex-col gap-0.5 px-0 py-1 aria-pressed:border-primary aria-pressed:bg-primary-soft"
              aria-label={busy ? `${name}, con horarios` : name}
            >
              <span>{short}</span>
              <span className="text-xs tabular-nums text-muted-foreground">{date.split(" ")[0]}</span>
              <span aria-hidden className={`size-1.5 rounded-full ${busy ? "bg-primary" : "bg-transparent"}`} />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>

      <div className="rounded-lg border bg-card select-none">
        <div className={`${COLUMNS} sticky top-0 z-30 rounded-t-lg border-b bg-card`}>
          <div />
          {days.map(({ weekday, short, date, name }) => (
            <div
              key={weekday}
              className={`${columnVisibility(weekday)} min-w-0 border-l px-1 py-1.5 text-center`}
            >
              <p className="text-sm font-semibold">
                {short} <span className="font-normal tabular-nums text-muted-foreground">{date}</span>
              </p>
              {!locked && (
                <div className="mt-1 flex justify-center gap-1 lg:flex-col">
                  <Button
                    type="button"
                    variant="outline"
                    className={headerButton}
                    data-add={weekday}
                    aria-label={`Agregar horario el ${name}`}
                    onClick={() => add(weekday)}
                  >
                    <Plus aria-hidden />
                    Agregar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={headerButton}
                    disabled={!schedule.some((block) => block.weekday === weekday)}
                    aria-label={`Copiar a… el horario del ${name}`}
                    onClick={() => onCopyDay(weekday)}
                  >
                    <Copy aria-hidden />
                    Copiar a…
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* The margin keeps the first and last hour labels and edge handles inside the card. */}
        <div className={`${COLUMNS} my-3`} {...handlers}>
          <div aria-hidden className="relative" style={{ height }}>
            {hours.map((minutes) => (
              <span
                key={minutes}
                className="absolute right-1.5 -translate-y-1/2 text-xs tabular-nums text-muted-foreground"
                style={{ top: pixels(minutes - range.from) }}
              >
                {toClock(minutes)}
              </span>
            ))}
          </div>

          {days.map(({ weekday, name }) => {
            const ofDay = schedule.filter((block) => block.weekday === weekday);
            return (
              <div
                key={weekday}
                role="group"
                aria-label={name}
                data-day={weekday}
                className={`${columnVisibility(weekday)} relative min-w-0 border-b border-l ${locked ? "" : "cursor-crosshair"}`}
                style={{ height, backgroundImage: GRID_LINES }}
              >
                {ofDay.length === 0 && (
                  <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-xs text-muted-foreground">
                    Sin horario
                  </p>
                )}
                {ofDay.map((block) => {
                  const isSelected = !locked && selected !== null && sameBlock(block, selected);
                  const start = toMinutes(block.start);
                  const dragged = preview?.source !== undefined && sameBlock(block, preview.source);
                  const text = `${block.start} a ${block.end}`;
                  const face =
                    "size-full overflow-hidden rounded-md border border-card bg-primary px-1 text-left text-xs leading-4 font-medium tabular-nums text-primary-foreground";

                  return (
                    <div
                      key={blockKey(block)}
                      data-block={blockKey(block)}
                      className={`absolute inset-x-0.5 min-h-4 ${isSelected ? "z-20 touch-none" : ""} ${dragged ? "opacity-40" : ""}`}
                      style={{ top: pixels(start - range.from), height: pixels(toMinutes(block.end) - start) }}
                    >
                      {locked ? (
                        <p className={face}>
                          <span className="sr-only">{describe(block)}</span>
                          <span aria-hidden>{text}</span>
                        </p>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`${face} block cursor-grab outline-none focus-visible:ring-3 focus-visible:ring-ring ${isSelected ? "ring-2 ring-ring ring-offset-2 ring-offset-card" : ""} ${preview ? "cursor-grabbing" : ""}`}
                            aria-label={describe(block)}
                            aria-pressed={isSelected}
                            // Pointers are handled by the grid; a click without one comes from the keyboard.
                            onClick={(event) => event.detail === 0 && onSelect(block, { focusEditor: true })}
                            onKeyDown={(event) => onBlockKeyDown(event, block)}
                          >
                            {text}
                          </button>
                          {(["start", "end"] as const).map((edge) => (
                            <span
                              key={edge}
                              aria-hidden
                              data-handle={edge}
                              className={`absolute inset-x-0 flex h-2 cursor-ns-resize justify-center ${
                                edge === "start" ? "top-0 items-start pt-0.5" : "bottom-0 items-end pb-0.5"
                              } ${
                                isSelected
                                  ? // A 44px touch target that grows outwards, leaving the body to drag.
                                    `touch-none pointer-coarse:h-11 ${edge === "start" ? "pointer-coarse:-top-9 pointer-coarse:items-end pointer-coarse:pb-1" : "pointer-coarse:-bottom-9 pointer-coarse:items-start pointer-coarse:pt-1"}`
                                  : "pointer-coarse:hidden"
                              }`}
                            >
                              <span
                                className={`h-1 w-6 rounded-full bg-primary-foreground/80 ${isSelected ? "pointer-coarse:h-3 pointer-coarse:w-10 pointer-coarse:border-2 pointer-coarse:border-primary pointer-coarse:bg-card" : ""}`}
                              />
                            </span>
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}
                {preview?.block.weekday === weekday && (
                  <div
                    data-testid="drag-preview"
                    className={`pointer-events-none absolute inset-x-0.5 z-20 overflow-hidden rounded-md border-2 px-1 text-xs leading-4 font-semibold tabular-nums shadow-popover ${
                      preview.valid
                        ? "min-h-4 border-primary bg-card text-primary"
                        : "min-h-9 border-dashed border-destructive bg-card text-destructive"
                    }`}
                    style={{
                      top: pixels(toMinutes(preview.block.start) - range.from),
                      height: pixels(toMinutes(preview.block.end) - toMinutes(preview.block.start)),
                    }}
                  >
                    {`${preview.block.start} a ${preview.block.end}`}
                    {!preview.valid && <span className="block">Ocupado</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" className={`text-sm ${message.error ? "text-destructive" : "sr-only"}`}>
        {message.text}
      </p>
      {!locked && (
        <p className="text-sm text-muted-foreground">
          Arrastra en un espacio vacío para crear un horario; arrastra un bloque para moverlo y sus bordes para cambiar
          su duración. En pantalla táctil, toca para crear o seleccionar. Con teclado: Enter edita, las flechas mueven,
          Shift con arriba o abajo cambia el fin y Supr quita.
        </p>
      )}
    </div>
  );
}
