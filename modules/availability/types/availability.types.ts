import type { z } from "zod";
import type {
  intervalSchema,
  saveTemplatesSchema,
  saveWeeksSchema,
  scheduleSchema,
  templateSchema,
} from "../schemas/availability.schema";

export type Interval = z.output<typeof intervalSchema>;
export type Schedule = z.output<typeof scheduleSchema>;
export type SaveWeeksInput = z.output<typeof saveWeeksSchema>;

export type Template = z.output<typeof templateSchema>;
export type SaveTemplatesInput = z.output<typeof saveTemplatesSchema>;

// Stored set of a professional: the latest revision.
export type TemplateSet = Pick<SaveTemplatesInput, "revision" | "templates" | "principalId">;

export type WeekStatus = "none" | "draft" | "submitted";

// A week with a record. `weekStart` is its Monday as YYYY-MM-DD.
export type StoredWeek = { weekStart: string; status: Exclude<WeekStatus, "none">; intervals: Schedule };

export type Suggestion<From extends string> = { intervals: Schedule; from: From };

export type WeekState = {
  weekStart: string;
  deadline: string; // ISO instant
  status: WeekStatus;
  revision: number;
  intervals: Schedule; // stored ones; empty when status is "none"
  usual: Suggestion<string | "recurring"> | null; // from: weekStart of its most recent occurrence
  previous: Suggestion<string> | null; // latest earlier submitted week
  locked: boolean; // read-only for this actor
  submittedAt: string | null; // ISO instant from the server, only when "submitted"
  past: boolean; // before the current week: always locked, usual and previous null
};

export type ActionResult = { ok: true } | { ok: false; error: string };

// `name` is first + last name, else the email.
export type Professional = { id: string; name: string };
