"use client";

import { useEffect, useId, useRef, useState } from "react";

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

import type { ActionResult, Interval, Schedule, WeekState } from "../types/availability.types";
import { diffSchedule, shortDay, WEEKDAYS } from "../utils/calendar";
import { addDays, dayLabel, scheduleKey, weekRange, workdays } from "../utils/weeks";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

// The same sheet as BlockEditor: at the bottom below 640px, centred from there. Only the content scrolls.
const SHEET =
  "top-auto bottom-0 left-0 flex max-h-[90dvh] max-w-full translate-x-0 translate-y-0 flex-col rounded-b-none sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-b-xl";

const hours = ({ start, end }: Interval) => `${start} a ${end}`;
const ranges = (weeks: WeekState[]) => weeks.map((week) => weekRange(week.weekStart)).join(", ");

type State = { step: "review"; error?: string } | { step: "sending" } | { step: "sent" };

export type SendDialogProps = {
  title: string;
  // Exactly the weeks to send, the one on screen first. The owner keeps them until the dialog closes.
  weeks: WeekState[];
  // What is on screen.
  schedule: Schedule;
  // The stored intervals of the week on screen; null when it was never submitted (summary, no changes).
  sent: Schedule | null;
  isOwn: boolean;
  // «Confirmar»: sends `weeks`. Its result, or its rejection, is shown here.
  onConfirm: () => Promise<ActionResult>;
  // «Cancelar», «Cerrar», Escape or a press outside; never while sending.
  onClose: () => void;
};

// Only validates the send and shows how it went (RN-31): the scope is chosen before. Open while mounted.
export function SendDialog({ title, weeks, schedule, sent, isOwn, onConfirm, onClose }: SendDialogProps) {
  const headingId = useId();
  const popup = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  // Set at once, so a second press before the next render does not send again.
  const busy = useRef(false);
  const [state, setState] = useState<State>({ step: "review" });

  const sending = state.step === "sending";
  const done = state.step === "sent";
  const error = state.step === "review" ? state.error : undefined;

  // «Confirmar» is gone: without this the focus would be lost.
  useEffect(() => {
    if (done) closeButton.current?.focus();
  }, [done]);

  async function confirm() {
    if (busy.current) return;
    busy.current = true;
    setState({ step: "sending" });
    try {
      const result = await onConfirm();
      setState(result.ok ? { step: "sent" } : { step: "review", error: result.error });
    } catch {
      setState({ step: "review", error: GENERIC_ERROR });
    } finally {
      busy.current = false;
    }
  }

  const { weekStart } = weeks[0];
  const range = weekRange(weekStart);
  const toSend = workdays(schedule);
  const key = scheduleKey(toSend);
  const replaced = weeks.filter((week) => week.status !== "none" && scheduleKey(workdays(week.intervals)) !== key);
  const dayName = (weekday: number) =>
    `${shortDay(WEEKDAYS[weekday - 1])} ${dayLabel(addDays(weekStart, weekday - 1))}`;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy.current && onClose()}>
      <DialogContent ref={popup} showCloseButton={false} initialFocus={popup} className={SHEET}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {!done && (
          // Focusable, so the keyboard can scroll it.
          <div
            role="region"
            aria-labelledby={headingId}
            tabIndex={0}
            className="-mx-4 flex min-h-0 flex-col gap-3 overflow-y-auto px-4 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <DialogDescription render={<div />} className="flex flex-col gap-1 text-foreground">
              <p>{`Se enviará: ${ranges(weeks)}.`}</p>
              {replaced.length > 0 && <p>{`Se reemplazará el horario de: ${ranges(replaced)}.`}</p>}
              {toSend.length === 0 && <p className="font-medium">Enviarás la semana sin horarios.</p>}
            </DialogDescription>

            <h3 id={headingId} className="font-medium">
              {sent ? `Cambios del ${range}` : `${isOwn ? "Tu semana" : "Semana"} del ${range}`}
            </h3>
            {sent ? (
              <Changes before={workdays(sent)} after={toSend} dayName={dayName} />
            ) : (
              <ul className="flex flex-col gap-1 tabular-nums">
                {WEEKDAYS.slice(0, 6).map((name, index) => {
                  const blocks = toSend.filter((block) => block.weekday === index + 1);
                  return (
                    <li key={name}>{`${dayName(index + 1)}: ${blocks.map(hours).join(", ") || "Sin horario"}`}</li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Out of the scrolling area, so they are always in view. The status exists from the start to be announced;
            empty, it takes no room. */}
        <div role="status" className="shrink-0 empty:-mt-4">
          {sending && "Enviando…"}
          {done && (
            <>
              <p className="text-base font-medium">Recepción ya ve este horario</p>
              <p>{`Horario enviado para ${ranges(weeks)}.`}</p>
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="shrink-0 text-destructive">
            {error}
          </p>
        )}

        <DialogFooter className="shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DialogClose
            ref={closeButton}
            disabled={sending}
            render={<Button type="button" variant="outline" className="h-11" />}
          >
            {done ? "Cerrar" : "Cancelar"}
          </DialogClose>
          {!done && (
            // It keeps the focus while disabled, so an error leaves the keyboard on the retry.
            <Button
              type="button"
              className="h-11 aria-disabled:pointer-events-none aria-disabled:opacity-50"
              disabled={sending}
              focusableWhenDisabled
              onClick={confirm}
            >
              Confirmar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ChangesProps = { before: Schedule; after: Schedule; dayName: (weekday: number) => string };

function Changes({ before, after, dayName }: ChangesProps) {
  const days = diffSchedule(before, after);
  if (days.length === 0) return <p>Sin cambios en el horario de esta semana.</p>;

  return (
    <ul className="flex flex-col gap-2 tabular-nums">
      {days.map(({ weekday, added, removed, modified }) => {
        const lines = [
          ...added.map((block) => `Agregado: ${hours(block)}`),
          ...removed.map((block) => `Quitado: ${hours(block)}`),
          ...modified.map(({ from, to }) => `Modificado: ${hours(from)} pasa a ${hours(to)}`),
        ];
        return (
          <li key={weekday}>
            <p className="font-medium">{dayName(weekday)}</p>
            <ul>
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
