"use client";

import { useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import type { Schedule, WeekState } from "../types/availability.types";
import { addDays, dayLabel, OPEN_WEEKS, scheduleKey, weekRange } from "../utils/weeks";

export type SendDialogProps = {
  title: string;
  /** Consecutive writable weeks from the one on screen, oldest first, 1 to 4. */
  weeks: WeekState[];
  /** What is on screen. */
  schedule: Schedule;
  /** Receives the weeks of the chosen option. Nothing is saved here. */
  onConfirm: (weeks: WeekState[]) => void;
  /** Called after confirming and on cancel or Escape: stop rendering the dialog. */
  onClose: () => void;
};

/** Open while mounted: render it only while sending. */
export function SendDialog({ title, weeks, schedule, onConfirm, onClose }: SendDialogProps) {
  const id = useId();
  const sent = useRef(false);
  const emptyId = `${id}-empty`;
  const key = scheduleKey(schedule);
  const batch = weeks.slice(0, OPEN_WEEKS);
  const options = batch.length > 1 ? [batch.slice(0, 1), batch] : [batch];

  function confirm(targets: WeekState[]) {
    if (sent.current) return;
    sent.current = true;
    onConfirm(targets);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {schedule.length === 0 && (
          <p id={emptyId} className="font-medium">
            Enviarás la semana sin horarios.
          </p>
        )}

        {options.map((targets, index) => {
          const single = index === 0;
          const label = single ? "Solo esta semana" : `${targets.length} semanas`;
          const [first] = targets;
          const last = targets[targets.length - 1];
          const dates = single
            ? weekRange(first.weekStart)
            : `${dayLabel(first.weekStart)} al ${dayLabel(addDays(last.weekStart, 6))}`;
          const replaced = targets.filter((week) => week.status !== "none" && scheduleKey(week.intervals) !== key);
          const datesId = `${id}-dates-${index}`;
          const replacedId = `${id}-replaced-${index}`;
          const describedBy = [schedule.length === 0 && emptyId, datesId, replaced.length > 0 && replacedId]
            .filter(Boolean)
            .join(" ");

          return (
            <div key={label} className="grid gap-2">
              <Button
                type="button"
                variant={single ? "default" : "outline"}
                className="h-auto min-h-14 w-full flex-col items-start gap-0.5 px-4 py-2 text-left whitespace-normal"
                aria-label={label}
                aria-describedby={describedBy}
                onClick={() => confirm(targets)}
              >
                <span className="text-base font-semibold">{label}</span>
                <span id={datesId} className="font-normal">
                  {dates}
                </span>
              </Button>
              {replaced.length > 0 && (
                <p id={replacedId}>
                  {`Se reemplazará el horario de: ${replaced.map((week) => weekRange(week.weekStart)).join(", ")}.`}
                </p>
              )}
            </div>
          );
        })}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>Cancelar</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
