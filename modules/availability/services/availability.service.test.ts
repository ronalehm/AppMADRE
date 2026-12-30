// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.hoisted(() => Object.assign(vi.fn(), { unsafe: (text: string) => text }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import { AvailabilityError, getProfessional, getSchedule, listProfessionals, saveSchedule } from "./availability.service";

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

describe("saveSchedule", () => {
  const input = { professionalId: ID, intervals: after, expected: before };
  const result = (row: object) => sqlMock.mockResolvedValue([{ professional: true, saved: false, unchanged: false, ...row }]);

  it("AC-08: writes the week and its history in one statement", async () => {
    result({ saved: true });

    await expect(saveSchedule(input, ACTOR)).resolves.toBeUndefined();

    expect(sqlMock).toHaveBeenCalledTimes(1);
    const { text, values } = statement();
    expect(text).toContain("insert into availability_schedules (professional_id, intervals)");
    expect(text).toContain("insert into availability_changes (professional_id, entity, actor_id, before, after)");
    expect(text).toContain("select saved.professional_id, 'schedule', $, $::jsonb, $::jsonb from saved");
    const actor = values.indexOf(ACTOR);
    expect(values.slice(actor, actor + 3)).toEqual([ACTOR, JSON.stringify(before), JSON.stringify(after)]);
  });

  it("AC-05: writes only for a professional", async () => {
    result({ saved: true });

    await saveSchedule(input, ACTOR);

    const { text } = statement();
    expect(text).toContain(`from app_users where id = $ and ${PROFESSIONAL}`);
    expect(text).toContain("select professional.id, $::jsonb from professional");
  });

  it("AC-07: conditions both the insert and the update on the week the screen loaded", async () => {
    result({ saved: true });

    await saveSchedule(input, ACTOR);

    const { text } = statement();
    expect(text).toContain("where coalesce((select intervals from previous), '[]'::jsonb) = $::jsonb");
    expect(text).toContain("do update set intervals = excluded.intervals, updated_at = now()");
    expect(text).toContain("where availability_schedules.intervals = $::jsonb");
  });

  it("AC-08: an unchanged save is excluded from the write and succeeds", async () => {
    result({ unchanged: true });

    await expect(saveSchedule({ ...input, intervals: before }, ACTOR)).resolves.toBeUndefined();
    expect(statement().text).toContain("and $::jsonb <> $::jsonb");
  });

  it("AC-07: rejects a week that changed after it was loaded", async () => {
    result({});

    await expect(saveSchedule(input, ACTOR)).rejects.toThrow(new AvailabilityError(STALE));
  });

  it("AC-05: rejects an account that is not a professional", async () => {
    result({ professional: false });

    await expect(saveSchedule(input, ACTOR)).rejects.toThrow(new AvailabilityError(GENERIC));
  });

  it("rejects when the database returns no rows", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(saveSchedule(input, ACTOR)).rejects.toThrow(GENERIC);
  });

  it("lets a database error through", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));

    await expect(saveSchedule(input, ACTOR)).rejects.toThrow("boom");
  });
});
