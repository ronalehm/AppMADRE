// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.hoisted(() => Object.assign(vi.fn(), { unsafe: (text: string) => text }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import {
  AvailabilityError,
  getPlanningWeeks,
  getProfessional,
  getSchedule,
  getTemplateSet,
  getTemplateSuggestion,
  listProfessionals,
  saveTemplates,
  saveWeeks,
} from "./availability.service";

const ID = "11111111-1111-4111-8111-111111111111";
const ACTOR = "22222222-2222-4222-8222-222222222222";
const STALE = "El horario cambió mientras tanto. Recarga la página.";
const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

const before = [{ weekday: 1, start: "09:00", end: "10:00" }];
const after = [...before, { weekday: 2, start: "09:00", end: "10:00" }];

// The query text with each parameter replaced: fragments inline, values as `$`.
function statement(call = 0) {
  const [strings, ...values] = sqlMock.mock.calls[call] as [TemplateStringsArray, ...unknown[]];
  const text = strings.reduce((sql, part, i) => {
    const value = values[i - 1];
    return sql + (typeof value === "string" && value.startsWith("status <>") ? value : "$") + part;
  });
  return { text: text.replace(/\s+/g, " "), values };
}

const PROFESSIONAL =
  "status <> 'revoked' and (role = 'psychologist' or (is_psychologist and role in ('reception', 'admin', 'superadmin')))";

// Braces matter: Vitest would call a returned mock as a cleanup.
beforeEach(() => {
  sqlMock.mockReset();
});

describe("listProfessionals", () => {
  it("AC-02: reads only non revoked psychologists and marked staff", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(listProfessionals()).resolves.toEqual([]);
    expect(statement().text).toContain(`from app_users where ${PROFESSIONAL}`);
  });

  it("names each one by first and last name, else the email, sorted by name and exposing nothing else", async () => {
    sqlMock.mockResolvedValue([
      { id: "b", first_name: "Zoe", last_name: "Paz", email: "zoe@x.com" },
      { id: "a", first_name: null, last_name: null, email: "invited@x.com" },
      { id: "c", first_name: "Ana", last_name: null, email: "ana@x.com" },
    ]);

    await expect(listProfessionals()).resolves.toEqual([
      { id: "c", name: "Ana" },
      { id: "a", name: "invited@x.com" },
      { id: "b", name: "Zoe Paz" },
    ]);
  });
});

describe("getProfessional", () => {
  it("returns the professional with that id", async () => {
    sqlMock.mockResolvedValue([{ id: ID, first_name: "Ana", last_name: "Paz", email: "ana@x.com" }]);

    await expect(getProfessional(ID)).resolves.toEqual({ id: ID, name: "Ana Paz" });
    expect(statement().text).toContain(`where id = $ and ${PROFESSIONAL}`);
    expect(statement().values).toContain(ID);
  });

  it("AC-05: returns null for an account that is not a professional", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(getProfessional(ID)).resolves.toBeNull();
  });

  it("returns null for a malformed id without querying", async () => {
    await expect(getProfessional("abc")).resolves.toBeNull();
    expect(sqlMock).not.toHaveBeenCalled();
  });
});

describe("getSchedule", () => {
  it("returns the stored week", async () => {
    sqlMock.mockResolvedValue([{ intervals: before }]);

    await expect(getSchedule(ID)).resolves.toEqual(before);
    expect(statement().values).toEqual([ID]);
  });

  it("returns an empty week when nothing was saved", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(getSchedule(ID)).resolves.toEqual([]);
  });

  it("rejects stored data that is not a valid week", async () => {
    sqlMock.mockResolvedValue([{ intervals: [{ weekday: 9, start: "09:00", end: "10:00" }] }]);

    await expect(getSchedule(ID)).rejects.toThrow();
  });
});

describe("getPlanningWeeks", () => {
  // Friday before the deadline: the current week and the 4 open ones.
  const now = new Date("2027-01-01T17:59:59-05:00");
  const stored = (week_start: string, status: string, intervals: unknown = before, revision = 1) => ({
    week_start,
    status,
    intervals,
    revision,
    submitted_at: status === "submitted" ? new Date("2026-12-18T16:05:00-05:00") : null,
  });
  const PAST = 8;
  const database = (weeks: object[], recurring?: unknown) =>
    sqlMock.mockResolvedValueOnce(weeks).mockResolvedValueOnce(recurring ? [{ intervals: recurring }] : []);

  it("reads the weeks of that professional up to the last shown one, with dates as text", async () => {
    database([]);

    await getPlanningWeeks(ID, now, false);

    const { text, values } = statement();
    expect(text).toContain(
      "select week_start::text as week_start, intervals, status, revision, submitted_at from availability_weeks",
    );
    expect(text).toContain("where professional_id = $ and week_start <= $");
    expect(values).toEqual([ID, "2027-01-25"]);
  });

  it("returns every shown week after the past ones, empty and unsent without records", async () => {
    database([]);

    const weeks = (await getPlanningWeeks(ID, now, false)).slice(PAST);

    expect(weeks.map((week) => week.weekStart)).toEqual([
      "2026-12-28",
      "2027-01-04",
      "2027-01-11",
      "2027-01-18",
      "2027-01-25",
    ]);
    expect(weeks[1]).toEqual({
      weekStart: "2027-01-04",
      deadline: "2027-01-01T23:00:00.000Z",
      status: "none",
      revision: 0,
      intervals: [],
      usual: null,
      previous: null,
      locked: false,
      submittedAt: null,
      past: false,
    });
  });

  it("AC-112: returns the 8 weeks before the current one first, with what is stored", async () => {
    database([stored("2026-12-21", "submitted", after, 2), stored("2026-12-14", "draft")]);

    const weeks = await getPlanningWeeks(ID, now, false);

    expect(weeks.map((week) => week.past)).toEqual([...Array(PAST).fill(true), ...Array(5).fill(false)]);
    expect(weeks[0].weekStart).toBe("2026-11-02");
    expect(weeks[6]).toMatchObject({ weekStart: "2026-12-14", status: "draft", intervals: before, submittedAt: null });
    expect(weeks[7]).toMatchObject({
      weekStart: "2026-12-21",
      status: "submitted",
      revision: 2,
      intervals: after,
      submittedAt: "2026-12-18T21:05:00.000Z",
    });
  });

  it("AC-113: suggests nothing in a past week, even with earlier submitted weeks and a recurring schedule", async () => {
    database([stored("2026-11-02", "submitted")], before);

    const weeks = await getPlanningWeeks(ID, now, true);

    expect(weeks[1]).toMatchObject({ status: "none", revision: 0, intervals: [], submittedAt: null });
    expect(weeks.slice(0, PAST).every((week) => week.usual === null && week.previous === null)).toBe(true);
    expect(weeks[PAST].usual).toEqual({ intervals: before, from: "2026-11-02" });
  });

  it.each([false, true])("AC-112, AC-114: locks every past week (late load: %s)", async (canLoadLate) => {
    database([]);

    const weeks = await getPlanningWeeks(ID, now, canLoadLate);

    expect(weeks.slice(0, PAST).every((week) => week.locked)).toBe(true);
  });

  it("AC-95, AC-104: gives the stored sending date as an ISO instant, only for a submitted week", async () => {
    database([stored("2027-01-04", "submitted"), stored("2027-01-11", "draft")]);

    const [, submitted, draft, none] = (await getPlanningWeeks(ID, now, false)).slice(PAST);

    expect(submitted.submittedAt).toBe("2026-12-18T21:05:00.000Z");
    expect(draft.submittedAt).toBeNull();
    expect(none.submittedAt).toBeNull();
  });

  it("returns what is stored and suggests from the submitted weeks, older ones included", async () => {
    database([stored("2027-01-04", "draft", after, 3), stored("2026-12-21", "submitted")], after);

    const [current, draft] = (await getPlanningWeeks(ID, now, false)).slice(PAST);

    expect(draft).toMatchObject({
      status: "draft",
      revision: 3,
      intervals: after,
      usual: { intervals: before, from: "2026-12-21" },
      previous: { intervals: before, from: "2026-12-21" },
    });
    expect(current.previous).toEqual({ intervals: before, from: "2026-12-21" });
  });

  it("AC-04: uses the recurring schedule without submitted weeks", async () => {
    database([], before);

    const [first] = (await getPlanningWeeks(ID, now, false)).slice(PAST);

    expect(first.usual).toEqual({ intervals: before, from: "recurring" });
    expect(first.previous).toBeNull();
  });

  it("AC-07, AC-08: locks the expired week unless the actor can load late", async () => {
    database([]);
    const own = (await getPlanningWeeks(ID, now, false)).slice(PAST);
    database([]);
    const staff = (await getPlanningWeeks(ID, now, true)).slice(PAST);

    expect(own.map((week) => week.locked)).toEqual([true, false, false, false, false]);
    expect(staff.every((week) => !week.locked)).toBe(true);
  });

  it("rejects stored data that is not a valid week", async () => {
    database([stored("2027-01-04", "draft", [{ weekday: 9, start: "09:00", end: "10:00" }])]);

    await expect(getPlanningWeeks(ID, now, false)).rejects.toThrow();
  });
});

describe("saveWeeks", () => {
  const weeks = [
    { weekStart: "2027-01-04", revision: 0 },
    { weekStart: "2027-01-11", revision: 2 },
  ];
  const input = { professionalId: ID, intent: "submit" as const, intervals: after, weeks };
  const result = (row: object = {}) =>
    sqlMock.mockResolvedValue([{ professional: true, fresh: true, allowed: true, complete: 1, ...row }]);

  async function saved(overrides: object = {}) {
    result();
    await saveWeeks({ ...input, ...overrides }, ACTOR);
    return statement();
  }

  it("AC-01, AC-02: writes all the weeks and their history in one statement", async () => {
    const { text, values } = await saved();

    expect(sqlMock).toHaveBeenCalledTimes(1);
    expect(text).toContain("insert into availability_weeks");
    expect(text).toContain("insert into availability_week_changes");
    expect(values).toContain(JSON.stringify(weeks));
    expect(values).toContain(JSON.stringify(after));
    expect(values).toContain("submitted");
  });

  it("AC-06: saves a draft as draft, never over a submitted week", async () => {
    const { text, values } = await saved({ intent: "draft", weeks: [weeks[0]] });

    expect(values).toContain("draft");
    expect(values).not.toContain("submitted");
    expect(text).toContain("not ($::text = 'draft' and exists (select 1 from previous where status = 'submitted')) as allowed");
    expect(text).toContain("where checked.fresh and checked.allowed");
  });

  it("writes only for a professional", async () => {
    const { text } = await saved();

    expect(text).toContain(`from app_users where id = $ and ${PROFESSIONAL}`);
    expect(text).toContain("from professional, requested, checked");
  });

  it("AC-09: writes nothing if a week is not at the loaded revision", async () => {
    const { text } = await saved();

    expect(text).toContain("where coalesce(previous.revision, 0) <> requested.revision) as fresh");
    expect(text).toContain("where availability_weeks.revision = excluded.revision - 1");
  });

  it("AC-09: aborts the whole statement if a simultaneous save left a week out", async () => {
    const { text } = await saved();

    expect(text).toContain(
      "1 / (not (professional and fresh and allowed) or (select count(*) from saved) = (select count(*) from requested))::int",
    );
  });

  it("AC-11: logs who, action, before and after, only for weeks that change", async () => {
    const { text, values } = await saved();

    expect(values).toContain(ACTOR);
    expect(values).toContain("submit");
    expect(text).toContain("jsonb_build_object('status', previous.status, 'intervals', previous.intervals)");
    expect(text).toContain("jsonb_build_object('status', saved.status, 'intervals', saved.intervals)");
    expect(text).toContain(
      "where previous.week_start is null or previous.intervals <> saved.intervals or previous.status <> saved.status",
    );
  });

  it("AC-11: keeps revision and author of a week that does not change", async () => {
    const { text } = await saved();
    const changed =
      "case when (availability_weeks.intervals, availability_weeks.status) is distinct from (excluded.intervals, excluded.status)";

    for (const column of ["revision", "updated_at", "submitted_at", "submitted_by"]) {
      expect(text).toContain(`${column} = ${changed}`);
    }
  });

  it("AC-09: reports a stale week", async () => {
    result({ fresh: false });

    await expect(saveWeeks(input, ACTOR)).rejects.toThrow(new AvailabilityError(STALE));
  });

  it("AC-09: reports the abort of a simultaneous save as stale", async () => {
    sqlMock.mockRejectedValue(Object.assign(new Error("division by zero"), { code: "22012" }));

    await expect(saveWeeks(input, ACTOR)).rejects.toThrow(new AvailabilityError(STALE));
  });

  it.each([
    ["not a professional", { professional: false }],
    ["a draft over a submitted week", { allowed: false }],
  ])("rejects %s", async (_, row) => {
    result(row);

    await expect(saveWeeks(input, ACTOR)).rejects.toThrow(new AvailabilityError(GENERIC));
  });

  it("rejects when the database returns no rows", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(saveWeeks(input, ACTOR)).rejects.toThrow(GENERIC);
  });

  it("lets another database error through", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));

    await expect(saveWeeks(input, ACTOR)).rejects.toThrow("boom");
  });
});

const TEMPLATE = "33333333-3333-4333-8333-333333333333";
const templates = [{ id: TEMPLATE, name: "Lu-Mi-Vi", intervals: before }];

describe("getTemplateSet", () => {
  it("AC-01, AC-05: reads the set with the highest revision of that professional", async () => {
    sqlMock.mockResolvedValue([{ revision: 3, templates, principal_id: TEMPLATE }]);

    await expect(getTemplateSet(ID)).resolves.toEqual({ revision: 3, templates, principalId: TEMPLATE });
    const { text, values } = statement();
    expect(text).toContain("from availability_template_sets where professional_id = $ order by revision desc limit 1");
    expect(values).toEqual([ID]);
  });

  it("returns null without templates", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(getTemplateSet(ID)).resolves.toBeNull();
  });

  it("rejects stored data that is not a valid template", async () => {
    sqlMock.mockResolvedValue([{ revision: 1, templates: [{ ...templates[0], intervals: [] }], principal_id: TEMPLATE }]);

    await expect(getTemplateSet(ID)).rejects.toThrow();
  });
});

describe("getTemplateSuggestion", () => {
  const sunday = { weekday: 7, start: "09:00", end: "10:00" };
  const database = (weeks: unknown[][], recurring?: unknown) =>
    sqlMock
      .mockResolvedValueOnce(weeks.map((intervals, i) => ({ week_start: `2026-12-${String(28 - i * 7).padStart(2, "0")}`, intervals })))
      .mockResolvedValueOnce(recurring ? [{ intervals: recurring }] : []);

  it("AC-04: reads the last 4 submitted weeks of that professional", async () => {
    database([]);

    await getTemplateSuggestion(ID);

    const { text, values } = statement();
    expect(text).toContain(
      "from availability_weeks where professional_id = $ and status = 'submitted' order by week_start desc limit 4",
    );
    expect(values).toEqual([ID]);
  });

  it("AC-04: suggests the most repeated pattern, ignoring Sundays, without writing", async () => {
    database([after, [...before, sunday], before, after.slice(1)], after);

    await expect(getTemplateSuggestion(ID)).resolves.toEqual(before);
    expect(sqlMock).toHaveBeenCalledTimes(2);
    expect(statement(0).text).not.toContain("insert");
    expect(statement(1).text).not.toContain("insert");
  });

  it("uses the recurring schedule, without Sunday, when no submitted week has weekday hours", async () => {
    database([[], [sunday]], [...before, sunday]);

    await expect(getTemplateSuggestion(ID)).resolves.toEqual(before);
  });

  it.each([
    ["nothing is stored", undefined],
    ["only Sunday is stored", [sunday]],
  ])("suggests nothing when %s", async (_, recurring) => {
    database([], recurring);

    await expect(getTemplateSuggestion(ID)).resolves.toBeNull();
  });
});

describe("saveTemplates", () => {
  const input = { professionalId: ID, revision: 2, templates, principalId: TEMPLATE };
  const result = (row: object = {}) => sqlMock.mockResolvedValue([{ professional: true, fresh: true, ...row }]);

  async function saved() {
    result();
    await saveTemplates(input, ACTOR);
    return statement();
  }

  it("AC-05: inserts the next revision with the whole content and the author, keeping the previous ones", async () => {
    const { text, values } = await saved();

    expect(sqlMock).toHaveBeenCalledTimes(1);
    expect(text).toContain(
      "insert into availability_template_sets (professional_id, revision, templates, principal_id, actor_id)",
    );
    // changed_at is the column default: the database clock.
    expect(text).not.toMatch(/\b(update|delete)\b/);
    expect(values).toContain(JSON.stringify(templates));
    expect(values).toContain(TEMPLATE);
    expect(values).toContain(ACTOR);
  });

  it("AC-07: writes nothing unless the loaded revision is still the last one", async () => {
    const { text, values } = await saved();

    expect(text).toContain("select coalesce(max(revision), 0) as revision from availability_template_sets");
    expect(text).toContain("where previous.revision = $::int");
    expect(values).toContain(2);
  });

  it("writes only for a professional", async () => {
    const { text } = await saved();

    expect(text).toContain(`from app_users where id = $ and ${PROFESSIONAL}`);
    expect(text).toContain("from professional, previous");
  });

  it("AC-07: reports a stale revision", async () => {
    result({ fresh: false });

    await expect(saveTemplates(input, ACTOR)).rejects.toThrow(new AvailabilityError(STALE));
  });

  it("AC-07: reports a simultaneous save of the same revision as stale", async () => {
    sqlMock.mockRejectedValue(Object.assign(new Error("duplicate key"), { code: "23505" }));

    await expect(saveTemplates(input, ACTOR)).rejects.toThrow(new AvailabilityError(STALE));
  });

  it("rejects an account that is not a professional", async () => {
    result({ professional: false });

    await expect(saveTemplates(input, ACTOR)).rejects.toThrow(new AvailabilityError(GENERIC));
  });

  it("rejects when the database returns no rows", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(saveTemplates(input, ACTOR)).rejects.toThrow(GENERIC);
  });

  it("lets another database error through", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));

    await expect(saveTemplates(input, ACTOR)).rejects.toThrow("boom");
  });
});
