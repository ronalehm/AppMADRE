import { describe, expect, it } from "vitest";

import type { WeekState } from "../types/availability.types";
import { getStatusLine, getWeekMark, WEEK_MARK_LABELS } from "./weekStatus";

// 21:05 UTC of 2 January is 16:05 in Lima.
const SENT_AT = "2027-01-02T21:05:00.000Z";
// The week of 11 January closes on Friday 8 January at 18:00.
const week = (over: Partial<WeekState> = {}): WeekState => ({
  weekStart: "2027-01-11",
  deadline: "2027-01-08T23:00:00.000Z",
  status: "none",
  revision: 0,
  intervals: [],
  usual: null,
  previous: null,
  locked: false,
  submittedAt: null,
  past: false,
  ...over,
});

const draft = (over: Partial<WeekState> = {}) => week({ status: "draft", revision: 1, ...over });
const submitted = (over: Partial<WeekState> = {}) =>
  week({ status: "submitted", revision: 1, submittedAt: SENT_AT, ...over });
const past = { past: true, locked: true };

const flags = (over: Partial<{ expired: boolean; firstOpen: boolean; dirty: boolean }> = {}) => ({
  expired: false,
  firstOpen: false,
  dirty: false,
  ...over,
});

describe("getWeekMark (RN-45, AC-138)", () => {
  it.each([
    ["a sent week", submitted(), {}, "submitted"],
    ["a sent week past its deadline", submitted(), { expired: true }, "submitted"],
    ["a sent past week", submitted(past), {}, "submitted"],
    ["a past draft", draft(past), {}, "draft"],
    ["a past week without a record", week(past), {}, "unrecorded"],
    ["an expired week without a record", week(), { expired: true }, "expired"],
    ["an expired draft", draft(), { expired: true }, "expired"],
    ["an open draft after the first one", draft(), {}, "pending"],
    ["the first open week without a record", week(), { firstOpen: true }, "pending"],
    ["a later open week without a record", week(), {}, "empty"],
  ] as const)("marks %s", (_, state, over, mark) => {
    expect(getWeekMark(state, flags(over))).toBe(mark);
  });

  it("has the word of each mark", () => {
    expect(WEEK_MARK_LABELS).toEqual({
      submitted: "Enviada",
      draft: "Borrador",
      unrecorded: "Sin registro",
      expired: "Plazo vencido",
      pending: "Falta enviar",
      empty: "Sin armar",
    });
  });
});

describe("getStatusLine (RN-22, AC-34)", () => {
  const lineFlags = (over: Partial<Parameters<typeof getStatusLine>[1]> = {}) => ({
    ...flags(),
    reopened: false,
    ...over,
  });
  const muted = (text: string) => ({ tone: "muted", text });
  const expired = { tone: "destructive", text: "Plazo vencido" };
  const blocked = muted("Plazo vencido. Pide a recepción que lo cargue.");

  it.each([
    ["unsent, first open", week(), { firstOpen: true }, muted("Vence vie 18:00")],
    ["draft, first open", draft(), { firstOpen: true, dirty: true }, muted("Vence vie 18:00")],
    ["unsent, later", week({ weekStart: "2027-01-18" }), {}, muted("Vence vie 15 ene")],
    ["draft, later", draft({ weekStart: "2027-01-18" }), {}, muted("Vence vie 15 ene")],
    ["expired, loadable", week(), { expired: true }, expired],
    ["expired draft, loadable", draft(), { expired: true }, expired],
    ["expired, blocked", week({ locked: true }), { expired: true }, blocked],
    ["expired draft, blocked", draft({ locked: true }), { expired: true }, blocked],
    ["sent", submitted(), {}, null],
    ["sent and expired", submitted(), { expired: true }, null],
    ["sent and locked", submitted({ locked: true }), { expired: true }, null],
    ["sent, editing without changes", submitted(), { reopened: true }, null],
    ["sent, editing with changes", submitted(), { reopened: true, dirty: true }, muted("Recepción aún ve lo anterior")],
    ["sent, editing past the deadline", submitted(), { reopened: true, expired: true }, expired],
    ["sent, changed past the deadline", submitted(), { reopened: true, expired: true, dirty: true }, expired],
    ["past draft", draft(past), {}, muted("No se envió")],
    ["past sent", submitted(past), {}, null],
    ["past without a record", week(past), {}, null],
  ])("says the line of a week %s", (_, state, over, line) => {
    expect(getStatusLine(state, lineFlags(over))).toEqual(line);
  });

  // The deadline is the Friday before the week, whatever the zone of the machine.
  it.each([
    ["2027-01-04", "Vence vie 1 ene"], // previous year
    ["2026-03-02", "Vence vie 27 feb"], // previous month
  ])("names the Friday of the deadline of %s", (weekStart, text) => {
    expect(getStatusLine(week({ weekStart }), lineFlags())?.text).toBe(text);
  });
});
