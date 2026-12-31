import type { z } from "zod";
import type { intervalSchema, saveScheduleSchema, scheduleSchema } from "../schemas/availability.schema";

export type Interval = z.output<typeof intervalSchema>;
export type Schedule = z.output<typeof scheduleSchema>;
export type SaveScheduleInput = z.output<typeof saveScheduleSchema>;

export type ActionResult = { ok: true } | { ok: false; error: string };

// `name` is first + last name, else the email.
export type Professional = { id: string; name: string };
