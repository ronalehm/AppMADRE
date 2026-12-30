"use client";

import { Copy, Trash2 } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { Interval, Schedule } from "../types/availability.types";
import { removeBlock, sameBlock, updateBlock, WEEKDAYS } from "../utils/calendar";
import { addDays, dayLabel } from "../utils/weeks";

const ERRORS = {
  incomplete: () => "Completa la hora de inicio y de fin.",
  order: () => "La hora de fin debe ser posterior a la de inicio.",
  overlap: (day: string) => `Ese horario se superpone con otro del ${day}.`,
};

// A bottom sheet below 640px, the centred dialog from there. Only the fields scroll.
const SHEET =
  "top-auto bottom-0 left-0 flex max-h-[90dvh] max-w-full translate-x-0 translate-y-0 flex-col rounded-b-none sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-b-xl";

export type BlockEditorProps = {
  // The week on screen, and the block of it to edit. A block is identified by its value.
  schedule: Schedule;
  block: Interval;
  // Monday of the week, to name the days.
  weekStart: string;
  // «Aplicar» with a valid change: the next week and the new value of the block. Called once.
  onChange: (schedule: Schedule, block: Interval) => void;
  // «Quitar»: the next week, without the block.
  onRemove: (schedule: Schedule) => void;
  // «Copiar a…»: the owner opens the copy dialog for `block`.
  onCopy: () => void;
  // «Cancelar», Escape, a press outside, or «Aplicar» with nothing changed.
  onClose: () => void;
  // Opened with the keyboard: focus «Inicio». Otherwise no field takes the focus, so no time picker unfolds.
  focusStart?: boolean;
};

// Every edit of the grid, without dragging (RN-30). Open while mounted: exactly one callback is called, and on any
// of them the owner stops rendering it and moves the focus, so every opening starts from the value of its block.
export function BlockEditor({
  schedule,
  block,
  weekStart,
  onChange,
  onRemove,
  onCopy,
  onClose,
  focusStart = false,
}: BlockEditorProps) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const startInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(block);
  const [error, setError] = useState<keyof typeof ERRORS>();

  const days = WEEKDAYS.map((name, index) => ({
    value: index + 1,
    label: `${name} ${dayLabel(addDays(weekStart, index))}`,
  }));
  const messageId = `${id}-error`;

  function edit(changes: Partial<Interval>) {
    setDraft({ ...draft, ...changes });
    setError(undefined);
  }

  function apply(event: FormEvent) {
    event.preventDefault();
    // React events cross the portal: this is not the submission of a form around the editor.
    event.stopPropagation();
    const result = updateBlock(schedule, block, draft);
    if ("error" in result) return setError(result.error);
    if (result.schedule === schedule) return onClose();
    onChange(result.schedule, draft);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        ref={popup}
        showCloseButton={false}
        initialFocus={focusStart ? startInput : popup}
        finalFocus={false}
        className={SHEET}
      >
        <DialogHeader>
          <DialogTitle>Editar horario</DialogTitle>
        </DialogHeader>

        {/* The padding keeps the focus rings inside the scrolling area. */}
        <form
          id={`${id}-form`}
          noValidate
          onSubmit={apply}
          className="-mx-4 grid min-h-0 grid-cols-2 gap-3 overflow-y-auto px-4 py-1"
        >
          <div className="col-span-2 flex flex-col gap-1">
            <Label htmlFor={`${id}-day`}>Día</Label>
            <Select items={days} value={draft.weekday} onValueChange={(next) => next && edit({ weekday: next })}>
              <SelectTrigger id={`${id}-day`} className="w-full data-[size=default]:h-11">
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
            <div key={bound} className="flex min-w-0 flex-col gap-1">
              <Label htmlFor={`${id}-${bound}`}>{bound === "start" ? "Inicio" : "Fin"}</Label>
              <Input
                id={`${id}-${bound}`}
                ref={bound === "start" ? startInput : undefined}
                type="time"
                // 16px at every width: with less, a phone zooms in on focus.
                className="h-11 text-base tabular-nums md:text-base"
                value={draft[bound]}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? messageId : undefined}
                onChange={(event) => edit({ [bound]: event.target.value })}
              />
            </div>
          ))}

          {error && (
            <p id={messageId} role="alert" className="col-span-2 text-sm text-destructive">
              {ERRORS[error](days[draft.weekday - 1].label)}
            </p>
          )}
        </form>

        <DialogFooter className="grid shrink-0 grid-cols-2 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex">
          <Button type="button" variant="outline" className="h-11" onClick={() => onRemove(removeBlock(schedule, block))}>
            <Trash2 aria-hidden />
            Quitar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:mr-auto"
            disabled={!sameBlock(draft, block)}
            onClick={onCopy}
          >
            <Copy aria-hidden />
            Copiar a…
          </Button>
          <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>Cancelar</DialogClose>
          <Button type="submit" form={`${id}-form`} className="h-11">
            Aplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
