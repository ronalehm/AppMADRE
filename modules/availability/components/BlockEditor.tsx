"use client";

import { Copy, Trash2, X } from "lucide-react";
import { useId, useState, type KeyboardEvent, type Ref } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { Interval, Schedule } from "../types/availability.types";
import { removeBlock, updateBlock, WEEKDAYS } from "../utils/calendar";
import { addDays, dayLabel } from "../utils/weeks";

const ERRORS = {
  incomplete: () => "Completa la hora de inicio y de fin.",
  order: () => "La hora de fin debe ser posterior a la de inicio.",
  overlap: (day: string) => `Ese horario se superpone con otro del ${day}.`,
};

export type BlockEditorProps = {
  // The week on screen, and the selected block of it. A block is identified by its value.
  schedule: Schedule;
  block: Interval;
  // Monday of the week, to name the days.
  weekStart: string;
  // A valid edit: the next week and the new value of the block, which stays selected. It is emitted on every
  // change of a field, so typing an hour may emit several in a row.
  onChange: (schedule: Schedule, block: Interval) => void;
  // «Quitar»: the next week, without the block. Unmounting and moving the focus is up to the owner.
  onRemove: (schedule: Schedule) => void;
  // «Copiar a…»: the owner opens the copy dialog for `block`.
  onCopy: () => void;
  // «Cerrar» or Escape: the owner unmounts the editor and returns the focus to the block.
  onClose: () => void;
  // The «Inicio» field, to focus it when the block is opened with the keyboard.
  startRef?: Ref<HTMLInputElement>;
};

// The non-modal panel of the selected block: every edit of the grid, without dragging (AC-33). The owner renders
// it only while the week can be edited, after the grid so that its sticky position never traps a block under it.
export function BlockEditor({
  schedule,
  block,
  weekStart,
  onChange,
  onRemove,
  onCopy,
  onClose,
  startRef,
}: BlockEditorProps) {
  const id = useId();
  const key = `${block.weekday} ${block.start} ${block.end}`;
  // What is typed stays on screen even when it cannot be applied.
  const [draft, setDraft] = useState({ key, start: block.start, end: block.end });
  const [error, setError] = useState<{ type: keyof typeof ERRORS; weekday: number }>();

  // Another block, or the same one changed from the grid: start over from its value.
  if (draft.key !== key) {
    setDraft({ key, start: block.start, end: block.end });
    setError(undefined);
  }

  const days = WEEKDAYS.map((name, index) => ({
    value: index + 1,
    label: `${name} ${dayLabel(addDays(weekStart, index))}`,
  }));
  const messageId = `${id}-error`;

  function apply(changes: Partial<Interval>) {
    const next = { weekday: block.weekday, start: draft.start, end: draft.end, ...changes };
    setDraft({ key, start: next.start, end: next.end });
    const result = updateBlock(schedule, block, next);
    if ("error" in result) return setError({ type: result.error, weekday: next.weekday });
    setError(undefined);
    if (result.schedule !== schedule) onChange(result.schedule, next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    // The day list is rendered in a portal: its keys are its own.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
    // Enter in a field would submit the surrounding form.
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
  }

  return (
    <section
      aria-label="Editar bloque"
      onKeyDown={handleKeyDown}
      className="sticky bottom-0 z-10 flex flex-col gap-2 border-t bg-background py-3"
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-day`}>Día</Label>
          <Select items={days} value={block.weekday} onValueChange={(next) => next && apply({ weekday: next })}>
            <SelectTrigger id={`${id}-day`} className="w-44 data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {days.map((day) => (
                <SelectItem key={day.value} value={day.value} className="min-h-11">
                  {day.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {(["start", "end"] as const).map((bound) => (
          <div key={bound} className="flex flex-col gap-1">
            <Label htmlFor={`${id}-${bound}`}>{bound === "start" ? "Inicio" : "Fin"}</Label>
            <Input
              id={`${id}-${bound}`}
              ref={bound === "start" ? startRef : undefined}
              type="time"
              className="h-11 w-32 tabular-nums"
              value={draft[bound]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? messageId : undefined}
              onChange={(event) => apply({ [bound]: event.target.value })}
            />
          </div>
        ))}

        <Button type="button" variant="outline" className="h-11" onClick={onCopy}>
          <Copy aria-hidden />
          Copiar a…
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => onRemove(removeBlock(schedule, block))}>
          <Trash2 aria-hidden />
          Quitar
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onClose}>
          <X aria-hidden />
          Cerrar
        </Button>
      </div>

      {error && (
        <p id={messageId} role="alert" className="text-sm text-destructive">
          {ERRORS[error.type](days[error.weekday - 1].label)}
        </p>
      )}
    </section>
  );
}
