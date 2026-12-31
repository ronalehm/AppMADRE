"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { Interval, Schedule } from "../types/availability.types";
import { copyBlock, copyDay, overlappingDays, WEEKDAYS } from "../utils/calendar";
import { addDays, dayLabel } from "../utils/weeks";

// Sunday is not worked (RN-01): it is never a target.
const WORKDAYS = [1, 2, 3, 4, 5, 6];
const dayList = new Intl.ListFormat("es", { type: "conjunction" });
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const nameDays = (days: number[]) => dayList.format(days.map((weekday) => WEEKDAYS[weekday - 1]));

/** What is being copied: one block, or every block of a day (Monday is 1). */
export type CopySource = { block: Interval } | { weekday: number };

export type CopyDialogProps = {
  /** The week on screen, or the turns of a template. */
  schedule: Schedule;
  /** Monday of that week (YYYY-MM-DD), to date the days. Without it the days are only named. */
  weekStart?: string;
  source: CopySource;
  /** Receives the whole resulting week. Nothing is saved here. */
  onCopy: (next: Schedule) => void;
  /** Called after copying and on cancel or Escape: stop rendering the dialog. */
  onClose: () => void;
};

/** Open while mounted: render it only while copying, so every copy starts with no day chosen. */
export function CopyDialog({ schedule, weekStart, source, onCopy, onClose }: CopyDialogProps) {
  const id = useId();
  const [days, setDays] = useState<number[]>([]);
  const [error, setError] = useState<string>();
  const block = "block" in source ? source.block : undefined;
  const from = "block" in source ? source.block.weekday : source.weekday;
  const dayName = (weekday: number) =>
    weekStart ? `${WEEKDAYS[weekday - 1]} ${dayLabel(addDays(weekStart, weekday - 1))}` : WEEKDAYS[weekday - 1];
  // RN-12: only copying a day replaces what the target days have.
  const replaced = block ? [] : days.filter((weekday) => schedule.some((other) => other.weekday === weekday));

  function choose(next: number[]) {
    setDays(next.toSorted((a, b) => a - b));
    setError(undefined);
  }

  function copy() {
    if (block) {
      const overlapping = overlappingDays(schedule, block, days);
      if (overlapping.length > 0) return setError(`No se copió: se superpone el ${nameDays(overlapping)}.`);
    }
    const next = block ? copyBlock(schedule, block, days) : copyDay(schedule, from, days);
    if (next) onCopy(next);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{block ? "Copiar bloque" : "Copiar día"}</DialogTitle>
          <DialogDescription>
            {block
              ? `Se agrega el bloque del ${dayName(from)}, de ${block.start} a ${block.end}, sin quitar los que haya.`
              : `El horario del ${dayName(from)} reemplaza el de los días que elijas.`}
          </DialogDescription>
        </DialogHeader>

        <p id={id} className="text-sm font-medium">
          Copiar a
        </p>
        <ToggleGroup
          multiple
          aria-labelledby={id}
          variant="outline"
          className="w-full flex-wrap"
          value={days.map(String)}
          onValueChange={(next) => choose(next.map(Number))}
        >
          {WORKDAYS.filter((weekday) => weekday !== from).map((weekday) => (
            <ToggleGroupItem key={weekday} value={String(weekday)} className="h-11 aria-pressed:border-primary">
              {capitalize(dayName(weekday))}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          type="button"
          variant="ghost"
          className="h-11 self-start justify-self-start"
          onClick={() => choose(WORKDAYS.filter((weekday) => weekday !== from))}
        >
          Lunes a sábado
        </Button>

        {replaced.length > 0 && <p className="text-sm">{`Se reemplazará el horario del ${nameDays(replaced)}.`}</p>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>Cancelar</DialogClose>
          <Button type="button" className="h-11" disabled={days.length === 0} onClick={copy}>
            Copiar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
