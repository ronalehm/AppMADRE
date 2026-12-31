import type { WeekState } from "../types/availability.types";
import { addDays, dayLabel } from "./weeks";

export type WeekMark = "submitted" | "draft" | "unrecorded" | "expired" | "pending" | "empty";

export const WEEK_MARK_LABELS: Record<WeekMark, string> = {
  submitted: "Enviada",
  draft: "Borrador",
  unrecorded: "Sin registro",
  expired: "Plazo vencido",
  pending: "Falta enviar",
  empty: "Sin armar",
};

// `expired`: not past and its deadline passed. `firstOpen`: the week has the next deadline.
type MarkFlags = { expired: boolean; firstOpen: boolean };

// RN-45: what is stored, never what is on screen.
export function getWeekMark({ status, past }: WeekState, { expired, firstOpen }: MarkFlags): WeekMark {
  if (status === "submitted") return "submitted";
  if (past) return status === "draft" ? "draft" : "unrecorded";
  if (expired) return "expired";
  return status === "draft" || firstOpen ? "pending" : "empty";
}

export type StatusLine = { tone: "muted" | "destructive"; text: string };

const muted = (text: string): StatusLine => ({ tone: "muted", text });
const EXPIRED_LINE: StatusLine = { tone: "destructive", text: "Plazo vencido" };

// RN-22: the one line next to the button, or nothing. `reopened`: a sent week that is being edited.
export function getStatusLine(
  { weekStart, status, locked, past }: WeekState,
  { expired, firstOpen, dirty, reopened }: MarkFlags & { dirty: boolean; reopened: boolean },
): StatusLine | null {
  if (past) return status === "draft" ? muted("No se envió") : null;
  if (status === "submitted") {
    if (!reopened) return null;
    if (expired) return EXPIRED_LINE;
    return dirty ? muted("Recepción aún ve lo anterior") : null;
  }
  if (expired) return locked ? muted("Plazo vencido. Pide a recepción que lo cargue.") : EXPIRED_LINE;
  // The deadline is the Friday before the week (RN-02).
  return muted(`Vence vie ${firstOpen ? "18:00" : dayLabel(addDays(weekStart, -3))}`);
}
