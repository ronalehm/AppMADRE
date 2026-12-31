"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type CSSProperties } from "react";
import { createPortal } from "react-dom";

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
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { saveWeeksAction } from "../actions/availability.actions";
import { useWeekSwipe, type SwipeDirection } from "../hooks/useWeekSwipe";
import { scheduleSchema } from "../schemas/availability.schema";
import type { ActionResult, Interval, Professional, Schedule, WeekState } from "../types/availability.types";
import { addDays, dayLabel, OPEN_WEEKS, scheduleKey, weekRange, workdays } from "../utils/weeks";
import { getStatusLine, getWeekMark } from "../utils/weekStatus";
import { BlockEditor } from "./BlockEditor";
import { SendDialog } from "./SendDialog";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";
import { WeekStrip } from "./WeekStrip";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

type Option = "usual" | "previous" | "manual";
// What the send dialog was opened with. It does not change while the dialog is open, whatever the server sends.
type Sending = { title: string; weeks: WeekState[]; schedule: Schedule; sent: Schedule | null; done: boolean };

// Below 640px the screen is as tall as what shows under the top bar of the panel (h-12), and the page does not scroll
// (RN-49): a column where the calendar takes the rest. What does not fit scrolls here, never the page.
const PHONE_SCREEN =
  "max-sm:fixed max-sm:inset-x-0 max-sm:top-12 max-sm:bottom-0 max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch max-sm:gap-y-2 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:bg-muted max-sm:px-4 max-sm:pt-2";

// On a phone it is the only thing that scrolls (RN-49).
// Its content does not count for the height of what is around it, which would push the calendar past the screen.
const CALENDAR_AREA =
  "isolate max-sm:touch-pan-y max-sm:touch-pinch-zoom max-sm:[contain:size] max-sm:min-h-50 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain";

// The line and the buttons of the week (RN-22, RN-23): in the header, and below 640px in a bar that stays at the
// bottom, from edge to edge of the screen, over its padding.
const ACTION_BAR =
  "flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:order-last max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:border-t max-sm:bg-background max-sm:px-4 max-sm:pt-2 max-sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))]";

// What a swipe changes the week from (RN-50): the calendar. On a phone the browser keeps only the vertical scroll and
// the zoom there.
const SWIPE_ZONE =
  "relative flex w-full min-w-0 flex-col max-sm:flex-1 max-sm:touch-pan-y max-sm:touch-pinch-zoom max-sm:overflow-x-clip";
const SWIPE_CONTENT = "flex w-full min-w-0 flex-col max-sm:flex-1";
// Nothing moves with reduced motion, of the system or of the preferences of the app.
const FOLLOWING =
  "translate-x-(--swipe-x) motion-reduce:translate-x-0 in-data-[reduce-motion=true]:translate-x-0";
const ENTERING = "animate-in duration-200 motion-reduce:animate-none in-data-[reduce-motion=true]:animate-none";
// The new week comes from the side opposite to the finger.
const ENTER_FROM = { next: "slide-in-from-right", previous: "slide-in-from-left" };

const focusOnMount = (node: HTMLElement | null) => node?.focus();

// RN-10: a week without a record opens with the usual schedule, if there is one.
function initialDraft({ locked, status, intervals, usual }: WeekState): Schedule {
  return workdays(locked || status !== "none" ? intervals : (usual?.intervals ?? []));
}

// The weeks once these were saved. The new reading of the server can come before the answer of the action: then it
// stays, and otherwise the week has no date until it comes (RN-31).
function withSaved(
  current: WeekState[],
  before: WeekState[],
  saved: WeekState[],
  status: "draft" | "submitted",
  intervals: Schedule,
) {
  return current.map((week) => {
    const old = saved.find((other) => other.weekStart === week.weekStart);
    if (!old) return week;
    // Same rule as the write: saving what is already stored does not raise the revision.
    const unchanged = old.status === status && scheduleKey(old.intervals) === scheduleKey(intervals);
    const revision = old.revision + (unchanged ? 0 : 1);
    if (current !== before && week.status === status && week.revision >= revision) return week;
    return { ...week, status, intervals, revision, submittedAt: null };
  });
}

type OptionsMenuProps = {
  week: WeekState;
  // Only a week being edited offers more than the 24 hours.
  editing: boolean;
  isOwn: boolean;
  disabled: boolean;
  fullDay: boolean;
  onFullDay: (fullDay: boolean) => void;
  onStart: (option: Option) => void;
  onSaveDraft: () => void;
};

const MENU_ITEM = "min-h-11 px-3";

// Everything out of the happy path (RN-34), with its help.
function OptionsMenu({
  week,
  editing,
  isOwn,
  disabled,
  fullDay,
  onFullDay,
  onStart,
  onSaveDraft,
}: OptionsMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [helping, setHelping] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          disabled={disabled}
          aria-label="Más opciones"
          title="Más opciones"
          render={<Button type="button" variant="ghost" size="icon" className="size-11" />}
        >
          <Ellipsis aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {editing && (
            <>
              <DropdownMenuItem className={MENU_ITEM} disabled={!week.usual} onClick={() => onStart("usual")}>
                {isOwn ? "Usar mi horario habitual" : "Usar el horario habitual"}
              </DropdownMenuItem>
              <DropdownMenuItem className={MENU_ITEM} disabled={!week.previous} onClick={() => onStart("previous")}>
                Copiar la semana anterior
              </DropdownMenuItem>
              <DropdownMenuItem className={MENU_ITEM} onClick={() => onStart("manual")}>
                Vaciar la semana
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {week.status !== "submitted" && (
                <DropdownMenuItem className={MENU_ITEM} onClick={onSaveDraft}>
                  Guardar borrador
                </DropdownMenuItem>
              )}
            </>
          )}
          <DropdownMenuCheckboxItem
            className={cn(MENU_ITEM, "pr-8")}
            closeOnClick
            checked={fullDay}
            onCheckedChange={onFullDay}
          >
            Ver las 24 horas
          </DropdownMenuCheckboxItem>
          {editing && (
            <DropdownMenuItem className={MENU_ITEM} onClick={() => setHelping(true)}>
              Ayuda
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={helping} onOpenChange={setHelping}>
        <DialogContent showCloseButton={false} finalFocus={trigger}>
          <DialogHeader>
            <DialogTitle>Ayuda del calendario</DialogTitle>
          </DialogHeader>
          <DialogDescription render={<div />} className="flex flex-col gap-2">
            <p>Toca o haz clic en un espacio vacío para agregar un turno de 40 minutos.</p>
            <p>Toca un turno para cambiar su inicio o su fin, o quitarlo.</p>
            <p>
              Con ratón, arrastra en un espacio vacío para crear, arrastra un turno para moverlo y sus bordes para
              cambiar su duración.
            </p>
            <p>
              Con teclado, Enter abre el editor, las flechas mueven el turno, Shift con arriba o abajo cambia el fin y
              Supr lo quita.
            </p>
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>Cerrar</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const SCOPE_ITEM = "h-auto min-h-11 min-w-0 px-2 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm sm:px-3";

type ScopeToggleProps = {
  // The consecutive weeks that can be sent, from the one on screen; 2 or more.
  weeks: WeekState[];
  repeat: boolean;
  disabled: boolean;
  onChange: (repeat: boolean) => void;
};

// How many weeks to send (RN-33). It writes nothing.
function ScopeToggle({ weeks, repeat, disabled, onChange }: ScopeToggleProps) {
  const text = `Repetir ${weeks.length} semanas`;
  const lastDay = addDays(weeks[weeks.length - 1].weekStart, 5);

  return (
    <ToggleGroup
      aria-label="Enviar a"
      spacing={1}
      className="grid w-full grid-cols-2 bg-secondary p-1 sm:flex sm:w-fit"
      disabled={disabled}
      value={[repeat ? "repeat" : "one"]}
      // Pressing the chosen one again does not leave the group without a choice.
      onValueChange={([value]) => value && onChange(value === "repeat")}
    >
      <ToggleGroupItem value="one" className={SCOPE_ITEM}>
        Solo esta semana
      </ToggleGroupItem>
      <ToggleGroupItem
        value="repeat"
        className={SCOPE_ITEM}
        aria-label={`${text}, del ${dayLabel(weeks[0].weekStart)} al ${dayLabel(lastDay)}`}
      >
        {text}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

type WeekPlannerProps = {
  professionalId: string;
  // Consecutive, oldest first: the past ones, the current one and those that follow (RN-03, RN-36).
  weeks: WeekState[];
  initialWeek?: string;
  isOwn: boolean;
  // Where «⋯» goes, in the header: before the professional, also for the focus. Null until it is mounted.
  menuSlot: HTMLElement | null;
};

function WeekPlanner({ professionalId, weeks: loaded, initialWeek, isOwn, menuSlot }: WeekPlannerProps) {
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
  const index = Math.max(
    weeks.findIndex((other) => other.weekStart === selected),
    0,
  );
  const week = weeks[index];
  const [draft, setDraft] = useState(() => initialDraft(week));
  // «Editar semana» was pressed on a sent week (RN-28).
  const [reopened, setReopened] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [fullDay, setFullDay] = useState(false);
  // What «Deshacer» brings back (RN-17).
  const [undo, setUndo] = useState<Schedule>();
  const [undone, setUndone] = useState(false);
  const [editor, setEditor] = useState<{ block: Interval; focusStart: boolean }>();
  const [sending, setSending] = useState<Sending>();
  const [discarding, setDiscarding] = useState(false);
  // How saving a draft went; sending says it in its dialog.
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [requested, setRequested] = useState<string>();
  const [pending, startSave] = useTransition();
  // The side the week on screen came from after a swipe.
  const [entering, setEntering] = useState<SwipeDirection>();
  const calendar = useRef<WeekCalendarHandle>(null);
  const weekStrip = useRef<HTMLDivElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const focusEdit = useRef(false);

  // Saving revalidates the page: what the server sends replaces the weeks, not what is being edited. A reading
  // older than what was just saved does not bring the previous content or date back.
  if (loaded !== synced) {
    setSynced(loaded);
    setWeeks(
      loaded.map((next) => {
        const current = weeks.find((other) => other.weekStart === next.weekStart);
        return current && current.revision > next.revision ? current : next;
      }),
    );
  }

  const sent = week.status === "submitted";
  const reopening = sent && reopened && !week.locked;
  const editing = !week.locked && (!sent || reopened);
  const stored = workdays(week.intervals);
  const schedule = editing ? draft : stored;
  const isExpired = (position: number) => !weeks[position].past && position < weeks.length - OPEN_WEEKS;
  // The first open week is the one with the next deadline.
  const flags = (position: number) => ({ expired: isExpired(position), firstOpen: position === weeks.length - OPEN_WEEKS });
  // The week in course is the first that is not past.
  const currentIndex = weeks.findIndex((other) => !other.past);
  const range = weekRange(week.weekStart);
  const dirty = editing && scheduleKey(schedule) !== scheduleKey(initialDraft(week));
  const line = getStatusLine(week, { ...flags(index), dirty, reopened: reopening });
  // The consecutive weeks this actor can write, from the one on screen (RN-33).
  const ahead = weeks.slice(index, index + OPEN_WEEKS);
  const firstLocked = ahead.findIndex((other) => other.locked);
  const sendable = firstLocked < 0 ? ahead : ahead.slice(0, firstLocked);
  // With neither line, button nor «Deshacer» the bar is not seen (RN-23); its live region stays to be read.
  const hasBar = !week.locked || line !== null || result !== undefined;
  const firstTurn = `para agregar ${isOwn ? "tu" : "el"} primer turno`;

  const swipe = useWeekSwipe({
    disabled: pending,
    canPrevious: index > 0,
    canNext: index < weeks.length - 1,
    onSwipe: (direction) => {
      // With unsaved changes it asks first, and nothing comes in (AC-156).
      setEntering(dirty ? undefined : direction);
      choose(weeks[index + (direction === "next" ? 1 : -1)].weekStart);
    },
  });
  const destination = swipe.target && weeks[index + (swipe.target === "next" ? 1 : -1)];
  const destinationText = destination
    ? `Semana del ${weekRange(destination.weekStart)}`
    : swipe.target === "next"
      ? "No hay más semanas"
      : "No hay semanas anteriores";

  useEffect(() => {
    // «Editar semana» comes back once the week is read only again. Locked meanwhile, it does not come.
    if (!focusEdit.current) return;
    focusEdit.current = false;
    const fallback = weekStrip.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    (editButton.current ?? fallback)?.focus();
  });

  // Whatever was offered to undo or said belongs to the content being left.
  function settle() {
    setUndo(undefined);
    setUndone(false);
    setResult(undefined);
    calendar.current?.clearMessage();
  }

  function open(weekStart: string) {
    const target = weeks.find((other) => other.weekStart === weekStart);
    if (!target) return;
    setSelected(weekStart);
    setDraft(initialDraft(target));
    setReopened(false);
    setRepeat(false);
    settle();
  }

  function choose(weekStart: string) {
    if (weekStart === week.weekStart) return;
    if (dirty) return setRequested(weekStart);
    open(weekStart);
  }

  function reopen() {
    setDraft(initialDraft(week));
    setReopened(true);
    settle();
  }

  function stopEditing() {
    setReopened(false);
    settle();
    focusEdit.current = true;
  }

  // Every change made on the calendar can be undone until the next one (RN-17).
  function change(next: Schedule) {
    if (scheduleKey(next) === scheduleKey(schedule)) return;
    setUndo(draft);
    setDraft(next);
    setUndone(false);
    setResult(undefined);
  }

  // The grid announces its own edits; the editor goes through here.
  function changeOutside(next: Schedule) {
    calendar.current?.announce(next);
    change(next);
  }

  function startFrom(option: Option) {
    const suggested = workdays(option === "manual" ? [] : (week[option]?.intervals ?? []));
    const changes = scheduleKey(suggested) !== scheduleKey(schedule);
    settle();
    setUndo(changes ? draft : undo);
    setDraft(suggested);
  }

  function restore(previous: Schedule) {
    setDraft(previous);
    settle();
    setUndone(true);
  }

  // Resolves once the weeks on screen are the saved ones; a rejection is for the caller.
  async function save(intent: "draft" | "submit", targets: WeekState[], intervals: Schedule): Promise<ActionResult> {
    const response = await saveWeeksAction({
      professionalId,
      intent,
      intervals,
      weeks: targets.map(({ weekStart, revision }) => ({ weekStart, revision })),
    });
    if (!response.ok) return response;

    // The server accepted it, so it parses: same order as the one stored.
    const saved = scheduleSchema.parse(intervals);
    setWeeks((current) => withSaved(current, weeks, targets, intent === "draft" ? "draft" : "submitted", saved));
    setDraft(saved);
    setReopened(false);
    settle();
    return response;
  }

  function saveDraft() {
    setUndone(false);
    setResult(undefined);
    startSave(async () => {
      try {
        const response = await save("draft", [week], schedule);
        setResult(response.ok ? { ok: true, message: "Borrador guardado." } : { ok: false, message: response.error });
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  const openSend = () =>
    setSending({
      title: reopening ? "Enviar cambios" : "Enviar horario",
      weeks: repeat ? sendable : [week],
      schedule,
      sent: sent ? stored : null,
      done: false,
    });

  async function confirmSend({ weeks: targets, schedule: intervals }: Sending) {
    const response = await save("submit", targets, intervals);
    if (response.ok) setSending((current) => current && { ...current, done: true });
    return response;
  }

  function closeSend() {
    // Cancelling keeps the scope, also after an error (RN-33).
    if (sending?.done) {
      setRepeat(false);
      focusEdit.current = true;
    }
    setSending(undefined);
  }

  const scope = sendable.length > 1 && (
    <ScopeToggle weeks={sendable} repeat={repeat} disabled={pending} onChange={setRepeat} />
  );
  // From 640px it keeps its room when empty: what is around does not move with the first change.
  const undoSlot = (
    <div className="flex min-h-11 shrink-0 items-center justify-end empty:max-sm:hidden sm:min-w-32">
      {undone && (
        <p ref={focusOnMount} tabIndex={-1} className="rounded-md px-1 text-sm outline-none focus-visible:ring-3">
          Cambio deshecho.
        </p>
      )}
      {undo && (
        <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => restore(undo)}>
          Deshacer
        </Button>
      )}
    </div>
  );
  const sendButton = (
    <Button
      type="button"
      className="h-11 px-4 aria-disabled:opacity-50 max-sm:flex-1"
      aria-haspopup="dialog"
      disabled={pending}
      focusableWhenDisabled
      onClick={openSend}
    >
      {reopening ? "Enviar cambios" : "Enviar horario"}
    </Button>
  );

  return (
    // The parent lays these out: the week shares its row with the title and the professional.
    <>
      {/* Next to the title, before the professional (RN-44). */}
      {menuSlot &&
        createPortal(
          <OptionsMenu
            week={week}
            editing={editing}
            isOwn={isOwn}
            disabled={pending}
            fullDay={fullDay}
            onFullDay={setFullDay}
            onStart={startFrom}
            onSaveDraft={saveDraft}
          />,
          menuSlot,
        )}

      <div data-testid="action-bar" className={hasBar ? ACTION_BAR : "sr-only"}>
        {editing && scope}
        {editing && undoSlot}
        <p
          data-testid="status-line"
          aria-live="polite"
          className={cn(
            "text-sm empty:sr-only max-sm:mr-auto",
            line?.tone === "destructive" ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {line?.text}
        </p>
        {result && (
          <p
            role={result.ok ? "status" : "alert"}
            className={cn("w-full text-sm sm:w-auto", !result.ok && "text-destructive")}
          >
            {result.message}
          </p>
        )}
        {!week.locked &&
          (sent && !reopening ? (
            <Button
              key="edit"
              ref={editButton}
              type="button"
              variant="outline"
              className="h-11 px-4 max-sm:w-full"
              onClick={reopen}
            >
              Editar semana
            </Button>
          ) : (
            <div key="send" className="flex flex-1 gap-2 sm:flex-none">
              {reopening && (
                <Button
                  // «Editar semana» is gone: the focus goes to the way back.
                  ref={focusOnMount}
                  type="button"
                  variant="outline"
                  className="h-11 px-4 max-sm:flex-1"
                  onClick={() => (dirty ? setDiscarding(true) : stopEditing())}
                >
                  Cancelar
                </Button>
              )}
              {sendButton}
            </div>
          ))}
      </div>

      <div ref={weekStrip} className="w-full min-w-0">
        <WeekStrip
          items={weeks.map((other, position) => ({
            weekStart: other.weekStart,
            mark: getWeekMark(other, flags(position)),
            current: position === currentIndex,
          }))}
          value={week.weekStart}
          disabled={pending}
          onChange={choose}
        />
      </div>

      <div
        data-testid="week-swipe"
        className={SWIPE_ZONE}
        {...swipe.handlers}
        onPointerDown={(event) => {
          // A new gesture forgets the last entrance: a cancelled one would play it again.
          setEntering(undefined);
          swipe.handlers.onPointerDown?.(event);
        }}
      >
        <div
          className={cn(
            SWIPE_CONTENT,
            swipe.offset ? FOLLOWING : "transition-[translate] duration-200",
            !swipe.target && entering && [ENTERING, ENTER_FROM[entering]],
          )}
          style={swipe.offset ? ({ "--swipe-x": `${swipe.offset}px` } as CSSProperties) : undefined}
        >
          <div className={cn("w-full min-w-0", CALENDAR_AREA)}>
            <WeekCalendar
              ref={calendar}
              weekStart={week.weekStart}
              schedule={schedule}
              onChange={change}
              onOpen={(opened, options) => setEditor({ block: opened, focusStart: options?.focusEditor ?? false })}
              readOnly={!editing}
              disabled={pending}
              fullDay={fullDay}
              emptyHint={
                editing && week.status === "none"
                  ? {
                      touch: `Toca un espacio ${firstTurn}`,
                      pointer: `Haz clic en un espacio o pulsa «Agregar» ${firstTurn}`,
                    }
                  : undefined
              }
            />
          </div>
        </div>
        {swipe.target && (
          <p
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 z-40 rounded-md border bg-popover px-3 py-2 text-sm font-medium shadow-popover",
              swipe.target === "next" ? "right-0" : "left-0",
            )}
          >
            {destinationText}
          </p>
        )}
      </div>

      {editing && editor && (
        <BlockEditor
          schedule={schedule}
          block={editor.block}
          weekStart={week.weekStart}
          focusStart={editor.focusStart}
          onChange={(next, edited) => {
            changeOutside(next);
            setEditor(undefined);
            calendar.current?.focusBlock(edited);
          }}
          onRemove={(next) => {
            changeOutside(next);
            setEditor(undefined);
            calendar.current?.focusAdd(editor.block.weekday);
          }}
          onClose={() => {
            setEditor(undefined);
            calendar.current?.focusBlock(editor.block);
          }}
        />
      )}

      {sending && (
        <SendDialog
          title={sending.title}
          weeks={sending.weeks}
          schedule={sending.schedule}
          sent={sending.sent}
          isOwn={isOwn}
          onConfirm={() => confirmSend(sending)}
          onClose={closeSend}
        />
      )}

      <AlertDialog open={discarding} onOpenChange={setDiscarding}>
        <AlertDialogContent finalFocus={() => editButton.current ?? true}>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Descartar los cambios?</AlertDialogTitle>
            <AlertDialogDescription>
              {`La semana del ${range} volverá a mostrar el horario enviado.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Seguir editando</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="h-11"
              onClick={() => {
                setDiscarding(false);
                stopEditing();
              }}
            >
              Descartar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
  const [menuSlot, setMenuSlot] = useState<HTMLDivElement | null>(null);
  const planned = professional !== null && weeks.length > 0;

  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3", PHONE_SCREEN)}>
      {/* One row on a phone; from 640px its parts share the row of the main action. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:contents">
        <h1 className="text-page-title max-sm:text-title">{professionals ? "Disponibilidad" : "Mi horario"}</h1>
        {planned && <div ref={setMenuSlot} className="size-11" />}
        {professional && (
          <Link
            href={`/dashboard/availability/template${professionals ? `?professional=${professional.id}` : ""}`}
            className={buttonVariants({ variant: "ghost", className: "h-11 px-4 max-sm:ml-auto" })}
          >
            {isOwn ? "Mi plantilla" : "Plantilla"}
          </Link>
        )}
        {professionals &&
          (professionals.length === 0 ? (
            <p className="w-full text-sm text-muted-foreground">No hay profesionales registrados.</p>
          ) : (
            <ProfessionalSelect professionals={professionals} value={professional?.id ?? null} />
          ))}
      </div>
      {planned && (
        // The key starts over for another professional or another week asked for.
        <WeekPlanner
          key={`${professional.id} ${initialWeek ?? ""}`}
          professionalId={professional.id}
          weeks={weeks}
          initialWeek={initialWeek}
          isOwn={isOwn}
          menuSlot={menuSlot}
        />
      )}
    </div>
  );
}
