"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { saveWeeksAction } from "../actions/availability.actions";
import { scheduleSchema } from "../schemas/availability.schema";
import type { Interval, Professional, Schedule, WeekState, WeekStatus } from "../types/availability.types";
import { sameBlock } from "../utils/calendar";
import { addDays, OPEN_WEEKS, scheduleKey, weekRange } from "../utils/weeks";
import { BlockEditor } from "./BlockEditor";
import { CopyDialog, type CopySource } from "./CopyDialog";
import { SendDialog } from "./SendDialog";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";

const STATUS_LABELS: Record<WeekStatus, string> = { none: "Sin enviar", draft: "Borrador", submitted: "Enviada" };

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const longMonth = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });

function deadlineDay(weekStart: string) {
  const friday = addDays(weekStart, -3);
  return `${Number(friday.slice(8))} de ${longMonth.format(toDate(friday)).toLowerCase()}`;
}

type Option = "usual" | "previous" | "manual";
// What is on screen. `edited` is true while it holds changes made by hand.
type Draft = { schedule: Schedule; option: Option | null; edited: boolean };
// What «Deshacer» brings back. `editorBlock` is what the last change left, when it came from the editor.
type Undo = { draft: Draft; editorBlock?: Interval };

// Selecting a block scrolls it clear of the sticky day names above and of the editor below.
const CALENDAR_AREA =
  "isolate [&_[data-block]_button]:scroll-mt-28 [&_[data-block]_button]:scroll-mb-64 lg:[&_[data-block]_button]:scroll-mb-32";

const focusOnMount = (node: HTMLElement | null) => node?.focus();

// RN-10: a week without a record opens with the usual schedule, if there is one.
function initialDraft({ locked, status, intervals, usual }: WeekState): Draft {
  if (locked || status !== "none") return { schedule: intervals, option: null, edited: false };
  return { schedule: usual?.intervals ?? [], option: usual ? "usual" : "manual", edited: false };
}

// Where what was suggested comes from (RN-10).
function originText({ usual, previous }: WeekState, option: Option | null) {
  if (option === "usual" && usual) {
    return usual.from === "recurring" ? "Habitual registrado." : `Habitual: semana del ${weekRange(usual.from)}.`;
  }
  if (option === "previous" && previous) return `Copiado de la semana del ${weekRange(previous.from)}.`;
  return null;
}

// «Partir de»: one segmented control; narrow screens read the short text.
const START_ITEM =
  "h-auto min-h-11 min-w-0 px-2 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm sm:px-3";

function StartLabel({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

type WeekPlannerProps = {
  professionalId: string;
  weeks: WeekState[];
  initialWeek?: string;
  isOwn: boolean;
};

function WeekPlanner({ professionalId, weeks: loaded, initialWeek, isOwn }: WeekPlannerProps) {
  const [synced, setSynced] = useState(loaded);
  const [weeks, setWeeks] = useState(loaded);
  const [selected, setSelected] = useState(() => {
    // The last shown weeks are the open ones (RN-03), so the browser clock never decides what expired.
    const open = loaded.slice(-OPEN_WEEKS);
    const found =
      loaded.find((week) => week.weekStart === initialWeek) ??
      open.find((week) => week.status !== "submitted") ??
      open[0];
    return found.weekStart;
  });
  const week = weeks.find((other) => other.weekStart === selected) ?? weeks[0];
  const [draft, setDraft] = useState(() => initialDraft(week));
  const [confirming, setConfirming] = useState(false);
  const [undo, setUndo] = useState<Undo>();
  const [undone, setUndone] = useState(false);
  const [block, setBlock] = useState<Interval | null>(null);
  const [copying, setCopying] = useState<CopySource>();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [requested, setRequested] = useState<string>();
  const [pending, startSave] = useTransition();
  const calendar = useRef<WeekCalendarHandle>(null);
  const weekTrigger = useRef<HTMLButtonElement>(null);
  const calendarArea = useRef<HTMLDivElement>(null);
  const startInput = useRef<HTMLInputElement>(null);
  const focusStart = useRef(false);

  // Saving revalidates the page: what the server sends replaces the weeks, not what is on screen.
  if (loaded !== synced) {
    setSynced(loaded);
    setWeeks(loaded);
  }

  const { schedule, option } = draft;
  const editable = !week.locked;
  const canEdit = editable && !pending;
  const expired = weeks.indexOf(week) < weeks.length - OPEN_WEEKS;
  const range = weekRange(week.weekStart);
  const origin = originText(week, option);
  const dirty = scheduleKey(schedule) !== scheduleKey(initialDraft(week).schedule);
  const status = dirty && week.status !== "none" ? "Cambios sin enviar" : STATUS_LABELS[week.status];
  const lateNotice = (index: number) => index < weeks.length - OPEN_WEEKS;
  // The consecutive weeks this actor can write, from the one on screen (RN-26).
  const ahead = weeks.slice(weeks.indexOf(week));
  const firstLocked = ahead.findIndex((other) => other.locked);
  const sendable = ahead.slice(0, firstLocked < 0 ? undefined : firstLocked).slice(0, OPEN_WEEKS);
  // weeks[0] is the current week, so this is the next one (RN-03).
  const next = weeks[1];
  const reminder = isOwn && next && next !== week && next.status !== "submitted" ? next : undefined;

  useEffect(() => {
    // The editor may not be on screen yet when a block is opened with the keyboard.
    if (!focusStart.current || !startInput.current) return;
    focusStart.current = false;
    startInput.current.focus();
  });

  useEffect(() => {
    const button = calendarArea.current?.querySelector('[data-block] button[aria-pressed="true"]');
    button?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [block]);

  // Whatever was selected, offered to undo or said belongs to the content being left.
  function settle() {
    setBlock(null);
    setCopying(undefined);
    setUndone(false);
    setResult(undefined);
    calendar.current?.clearMessage();
  }

  function open(weekStart: string) {
    const next = weeks.find((other) => other.weekStart === weekStart);
    if (!next) return;
    setSelected(weekStart);
    setDraft(initialDraft(next));
    setUndo(undefined);
    settle();
  }

  function choose(weekStart: string) {
    if (weekStart === week.weekStart) return;
    if (dirty) return setRequested(weekStart);
    open(weekStart);
  }

  // Every change made on the calendar. Consecutive ones of a block in the editor are undone at once (RN-17).
  function change(next: Schedule, editorBlock?: Interval) {
    if (scheduleKey(next) === scheduleKey(schedule)) return;
    const grouped = editorBlock && block && undo?.editorBlock && sameBlock(undo.editorBlock, block);
    const before = grouped ? undo.draft : draft;
    // Typing the previous value back leaves nothing to undo.
    setUndo(scheduleKey(before.schedule) === scheduleKey(next) ? undefined : { draft: before, editorBlock });
    setDraft({ schedule: next, option, edited: true });
    // A copy of a day may replace the selected block; whoever moves it selects its new value afterwards.
    setBlock((current) => (current && next.some((other) => sameBlock(other, current)) ? current : null));
    setUndone(false);
    setResult(undefined);
  }

  // The grid announces its own edits; the editor and the copy dialog go through here.
  function changeOutside(next: Schedule, editorBlock?: Interval) {
    calendar.current?.announce(next);
    change(next, editorBlock);
  }

  function select(next: Interval | null, options?: { focusEditor: boolean }) {
    setBlock(next);
    // Selecting again starts another change.
    setUndo((current) => current && { draft: current.draft });
    if (!options?.focusEditor) return;
    if (startInput.current) startInput.current.focus();
    else focusStart.current = true;
  }

  function startFrom(next: Option) {
    const suggested = next === "manual" ? [] : (week[next]?.intervals ?? []);
    // Only what was typed or stored is worth bringing back; a suggestion is one press away.
    if (draft.edited || (option === null && week.status !== "none")) setUndo({ draft });
    setDraft({ schedule: suggested, option: next, edited: false });
    settle();
  }

  function restore(previous: Draft) {
    setDraft(previous);
    setUndo(undefined);
    settle();
    setUndone(true);
  }

  // A draft takes the week on screen; sending takes the ones chosen in the dialog.
  function save(intent: "draft" | "submit", sent: WeekState[]) {
    const intervals = schedule;
    setBlock(null);
    setUndone(false);
    setResult(undefined);
    startSave(async () => {
      try {
        const response = await saveWeeksAction({
          professionalId,
          intent,
          intervals,
          weeks: sent.map(({ weekStart, revision }) => ({ weekStart, revision })),
        });
        if (!response.ok) return setResult({ ok: false, message: response.error });

        // The server accepted it, so it parses: same order as the one stored.
        const saved = scheduleSchema.parse(intervals);
        const status = intent === "draft" ? "draft" : "submitted";
        setWeeks((current) =>
          current.map((other) => {
            const before = sent.find((item) => item.weekStart === other.weekStart);
            if (!before) return other;
            // Same rule as the write: saving what is already stored does not raise the revision.
            const unchanged = before.status === status && scheduleKey(before.intervals) === scheduleKey(saved);
            return { ...other, status, intervals: saved, revision: before.revision + (unchanged ? 0 : 1) };
          }),
        );
        if (sent.some((other) => other.weekStart === week.weekStart)) {
          setDraft({ schedule: saved, option: null, edited: false });
        }
        setUndo(undefined);
        setResult({
          ok: true,
          message:
            intent === "draft"
              ? "Borrador guardado."
              : `Horario enviado para ${sent.map((other) => weekRange(other.weekStart)).join(", ")}.`,
        });
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  return (
    // The parent lays these out: the week shares its row with the title and the professional.
    <>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={weeks.map((other) => ({ value: other.weekStart, label: weekRange(other.weekStart) }))}
            value={week.weekStart}
            disabled={pending}
            onValueChange={(value) => value && choose(value)}
          >
            <SelectTrigger ref={weekTrigger} aria-label="Semana" className="font-semibold data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false} className="min-w-72">
              {weeks.map((other, index) => {
                const late = lateNotice(index) ? "Plazo vencido" : null;
                const label = STATUS_LABELS[other.status];
                return (
                  <SelectItem
                    key={other.weekStart}
                    value={other.weekStart}
                    className="min-h-11"
                    aria-label={`Semana del ${weekRange(other.weekStart)}, ${label}${late ? `, ${late}` : ""}`}
                  >
                    <span className="font-medium">{weekRange(other.weekStart)}</span>
                    <span className="text-muted-foreground">{late ? `${label} · ${late}` : label}</span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Badge variant="secondary">{status}</Badge>
          {expired && <Badge variant="destructive">Plazo vencido</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          {!expired
            ? week.status === "submitted"
              ? `Puedes actualizarlo hasta el viernes ${deadlineDay(week.weekStart)} a las 18:00.`
              : `Envía antes del viernes ${deadlineDay(week.weekStart)} a las 18:00.`
            : editable
              ? "El plazo de esta semana venció."
              : `El plazo de la semana del ${range} venció. Pide a recepción que lo cargue.`}
        </p>
      </div>

      {editable && (
        <div className="ml-auto flex items-center justify-end gap-2 max-sm:w-full">
          {week.status !== "submitted" && (
            <Button
              type="button"
              variant="ghost"
              className="h-11"
              disabled={pending}
              focusableWhenDisabled
              onClick={() => save("draft", [week])}
            >
              Guardar borrador
            </Button>
          )}
          <Button
            type="button"
            className="h-11 px-6 aria-disabled:opacity-50"
            aria-haspopup="dialog"
            disabled={pending}
            focusableWhenDisabled
            onClick={() => setConfirming(true)}
          >
            Enviar horario
          </Button>
        </div>
      )}

      {reminder && (
        <div className="flex w-full flex-wrap items-center justify-between gap-x-3 rounded-lg bg-warning-soft px-3 text-sm">
          <p className="py-1">
            {lateNotice(1)
              ? `Falta enviar tu horario del ${weekRange(reminder.weekStart)}. El plazo venció. Pide a recepción que lo cargue.`
              : `Falta enviar tu horario del ${weekRange(reminder.weekStart)}. Vence el viernes ${deadlineDay(reminder.weekStart)} a las 18:00.`}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="h-11 font-semibold"
            disabled={pending}
            onClick={() => {
              // This notice goes away with its week on screen; the focus stays on the selector.
              weekTrigger.current?.focus();
              choose(reminder.weekStart);
            }}
          >
            Ver semana
          </Button>
        </div>
      )}

      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={result.ok ? "w-full text-sm" : "w-full text-sm text-destructive"}
        >
          {result.message}
        </p>
      )}

      <div className="flex w-full min-w-0 flex-col gap-3">
        <div ref={calendarArea} className={CALENDAR_AREA}>
          <WeekCalendar
            ref={calendar}
            weekStart={week.weekStart}
            schedule={schedule}
            selected={block}
            onChange={change}
            onSelect={select}
            onCopyDay={(weekday) => setCopying({ weekday })}
            readOnly={!editable}
            disabled={pending}
            origin={editable ? origin : null}
            actions={
              <>
                {editable && (
                  <ToggleGroup
                    aria-label="Partir de"
                    spacing={1}
                    className="grid w-full grid-cols-3 bg-secondary p-1 sm:flex sm:w-fit"
                    disabled={pending}
                    value={option ? [option] : []}
                    onValueChange={([value]) => value && startFrom(value as Option)}
                  >
                    <ToggleGroupItem
                      value="usual"
                      className={START_ITEM}
                      disabled={!week.usual}
                      aria-label={isOwn ? "Mi horario habitual" : "Horario habitual"}
                    >
                      <StartLabel short="Habitual" full={isOwn ? "Mi horario habitual" : "Horario habitual"} />
                    </ToggleGroupItem>
                    <ToggleGroupItem
                      value="previous"
                      className={START_ITEM}
                      disabled={!week.previous}
                      aria-label="Semana anterior"
                    >
                      <StartLabel short="Anterior" full="Semana anterior" />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="manual" className={START_ITEM} aria-label="Desde cero">
                      Desde cero
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
                {undone && (
                  <p ref={focusOnMount} tabIndex={-1} className="rounded-md px-1 text-sm focus-visible:ring-3">
                    Cambio deshecho.
                  </p>
                )}
                {undo && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11"
                    disabled={pending}
                    onClick={() => restore(undo.draft)}
                  >
                    Deshacer
                  </Button>
                )}
              </>
            }
          />
        </div>

        {canEdit && block && (
          <BlockEditor
            schedule={schedule}
            block={block}
            weekStart={week.weekStart}
            startRef={startInput}
            onChange={(next, edited) => {
              changeOutside(next, edited);
              setBlock(edited);
            }}
            onRemove={(next) => {
              changeOutside(next);
              setBlock(null);
              calendar.current?.focusAdd(block.weekday);
            }}
            onCopy={() => setCopying({ block })}
            onClose={() => {
              select(null);
              calendar.current?.focusBlock(block);
            }}
          />
        )}

        {canEdit && copying && (
          <CopyDialog
            schedule={schedule}
            weekStart={week.weekStart}
            source={copying}
            onCopy={(next) => changeOutside(next)}
            onClose={() => setCopying(undefined)}
          />
        )}
      </div>

      {confirming && canEdit && (
        <SendDialog
          title="Enviar horario"
          weeks={sendable}
          schedule={schedule}
          onConfirm={(targets) => save("submit", targets)}
          onClose={() => setConfirming(false)}
        />
      )}

      <AlertDialog open={requested !== undefined} onOpenChange={(next) => !next && setRequested(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cambiar de semana?</AlertDialogTitle>
            <AlertDialogDescription>
              {`Los cambios sin guardar de la semana del ${range} se perderán.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="h-11"
              onClick={() => {
                if (requested) open(requested);
                setRequested(undefined);
              }}
            >
              Cambiar de semana
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ProfessionalSelect({ professionals, value }: { professionals: Professional[]; value: string | null }) {
  const selectId = useId();
  const router = useRouter();
  const items = professionals.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <div className="flex min-w-0 items-center gap-2 max-sm:w-full">
      <Label htmlFor={selectId}>Profesional</Label>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => next && router.replace(`/dashboard/availability?professional=${next}`)}
      >
        <SelectTrigger id={selectId} className="min-w-0 flex-1 data-[size=default]:h-11 sm:w-56 sm:flex-none">
          <SelectValue placeholder="Elige un profesional" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="min-h-11">
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type AvailabilityViewProps = {
  // Only for those who manage anyone's week: it shows the selector.
  professionals?: Professional[];
  // Whose weeks are on screen; null until one is chosen.
  professional: Professional | null;
  // The shown weeks of that professional, oldest first.
  weeks: WeekState[];
  // Week to open on, when it is one of the shown.
  initialWeek?: string;
  // Whether the weeks are the actor's own, which decides how the texts address the person.
  isOwn?: boolean;
};

export function AvailabilityView({
  professionals,
  professional,
  weeks,
  initialWeek,
  isOwn = professionals === undefined,
}: AvailabilityViewProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
      <h1 className="text-page-title">{professionals ? "Disponibilidad" : "Mi horario"}</h1>
      {professionals &&
        (professionals.length === 0 ? (
          <p className="w-full text-sm text-muted-foreground">No hay profesionales registrados.</p>
        ) : (
          <ProfessionalSelect professionals={professionals} value={professional?.id ?? null} />
        ))}
      {professional && weeks.length > 0 && (
        // The key starts over for another professional or another week asked for.
        <WeekPlanner
          key={`${professional.id} ${initialWeek ?? ""}`}
          professionalId={professional.id}
          weeks={weeks}
          initialWeek={initialWeek}
          isOwn={isOwn}
        />
      )}
    </div>
  );
}
