import { beforeEach, describe, expect, it, vi } from "vitest";

const { sqlMock } = vi.hoisted(() => ({ sqlMock: Object.assign(vi.fn(), { transaction: vi.fn() }) }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import type { ScheduleSession, SessionStatus } from "../types/patients.types";
import { createPackage, getPatientSchedule, listPatientPackages, updatePackage } from "./packages.service";

const PATIENT_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PATIENT_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

// Tagged-template call -> SQL text with parameters as `$`.
const sqlText = (call: unknown[]) => (call[0] as string[]).join("$").replace(/\s+/g, " ").trim();
const params = (call: unknown[]) => call.slice(1);
const calls = () => sqlMock.mock.calls as unknown[][];

const sessions = (therapy: string | null, ...statuses: SessionStatus[]) =>
  statuses.map((status) => ({ status, therapy }));

const summaryRow = (overrides: object = {}) => ({
  id: "package-1",
  patient_id: PATIENT_A,
  imported: true,
  billing: "package",
  total_sessions: 8,
  sessions: [],
  ...overrides,
});

beforeEach(() => {
  sqlMock.mockReset();
  sqlMock.mockResolvedValue([]);
  sqlMock.transaction.mockReset();
});

describe("listPatientPackages (AC-09)", () => {
  it("summarizes used sessions and distinct therapies of a package", async () => {
    sqlMock.mockResolvedValue([
      summaryRow({
        sessions: [
          ...sessions("Terapia inventada", "attended", "attended", "missed", "rescheduled"),
          ...sessions("Otra terapia", "pending"),
          ...sessions(null, "pending"),
        ],
      }),
    ]);

    const result = await listPatientPackages([PATIENT_A]);

    expect(result.get(PATIENT_A)).toEqual({
      hasPackages: true,
      packages: [
        {
          id: "package-1",
          billing: "package",
          totalSessions: 8,
          used: 3,
          therapies: ["Terapia inventada", "Otra terapia"],
        },
      ],
    });
  });

  it("keeps two packages in progress apart and leaves the finished one out", async () => {
    sqlMock.mockResolvedValue([
      summaryRow({ id: "one", sessions: sessions("Terapia", "attended", "pending") }),
      summaryRow({ id: "two", sessions: sessions("Terapia", "attended") }),
      summaryRow({ id: "three", billing: "per_session", total_sessions: null, sessions: sessions("Terapia", "missed", "pending") }),
    ]);

    const packages = (await listPatientPackages([PATIENT_A])).get(PATIENT_A)?.packages;

    expect(packages).toMatchObject([
      { id: "one", used: 1, totalSessions: 8 },
      { id: "three", used: 1, billing: "per_session", totalSessions: null },
    ]);
  });

  it("decides what is in progress per patient, and reports a patient without packages", async () => {
    const withoutPackages = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    sqlMock.mockResolvedValue([
      summaryRow({ id: "a-1", sessions: sessions("Terapia", "attended") }),
      summaryRow({ id: "b-1", patient_id: PATIENT_B, sessions: sessions("Terapia", "pending") }),
      summaryRow({ id: "a-2", sessions: sessions("Terapia", "attended") }),
    ]);

    const result = await listPatientPackages([PATIENT_A, PATIENT_B, withoutPackages]);

    expect(result.get(PATIENT_A)?.packages.map(({ id }) => id)).toEqual(["a-2"]);
    expect(result.get(PATIENT_B)?.packages.map(({ id }) => id)).toEqual(["b-1"]);
    expect(result.get(withoutPackages)).toEqual({ packages: [], hasPackages: false });
  });

  it("keeps an app package without appointments in progress next to an imported one (AC-42)", async () => {
    sqlMock.mockResolvedValue([
      summaryRow({ id: "imported", sessions: sessions("Terapia", "pending") }),
      summaryRow({ id: "new", imported: false }),
    ]);

    const packages = (await listPatientPackages([PATIENT_A])).get(PATIENT_A)?.packages;

    expect(packages?.map(({ id }) => id)).toEqual(["imported", "new"]);
  });

  it("drops a full app package without pending ones, unless there is no other (AC-42)", async () => {
    const full = summaryRow({ id: "full", imported: false, sessions: sessions("Terapia", ...Array<SessionStatus>(8).fill("attended")) });
    sqlMock.mockResolvedValue([full, summaryRow({ id: "open", sessions: sessions("Terapia", "pending") })]);
    expect((await listPatientPackages([PATIENT_A])).get(PATIENT_A)?.packages.map(({ id }) => id)).toEqual(["open"]);

    sqlMock.mockResolvedValue([full]);
    expect((await listPatientPackages([PATIENT_A])).get(PATIENT_A)?.packages.map(({ id }) => id)).toEqual(["full"]);
  });

  it("reads all patients in one read-only query, in creation order and without notes", async () => {
    await listPatientPackages([PATIENT_A, PATIENT_B]);

    expect(calls()).toHaveLength(1);
    const text = sqlText(calls()[0]);
    expect(text).toContain("where p.patient_id = any($::uuid[])");
    expect(text).toContain("left join package_sessions");
    expect(text).toContain("p.source is not null as imported");
    expect(text).toMatch(/order by p\.created_at, p\.id$/);
    expect(text).not.toContain("notes");
    expect(text).not.toMatch(/\b(insert|update|delete)\b/);
    expect(params(calls()[0])).toEqual([[PATIENT_A, PATIENT_B]]);
  });

  it("does not query without patients", async () => {
    await expect(listPatientPackages([])).resolves.toEqual(new Map());
    expect(sqlMock).not.toHaveBeenCalled();
  });

  it("propagates database errors", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));
    await expect(listPatientPackages([PATIENT_A])).rejects.toThrow("boom");
  });
});

describe("getPatientSchedule (AC-10)", () => {
  const session: ScheduleSession = {
    id: "session-1",
    sessionDate: "2026-01-05",
    startTime: null,
    timeText: "4 y algo",
    therapy: "Terapia inventada",
    status: "attended",
    therapist: "Terapeuta Inventado",
    professionalId: null,
    notes: "Nota inventada",
  };

  it("returns every package, in progress or not, with its sessions", async () => {
    const version = "0123456789abcdef0123456789abcdef";
    const row = { billing: "package", total_sessions: 8, frequency_per_week: 2, version, sessions: [session] };
    sqlMock.mockResolvedValue([
      { ...row, id: "finished", imported: true },
      { id: "empty", imported: false, billing: "per_session", total_sessions: null, frequency_per_week: null, version, sessions: [] },
    ]);

    await expect(getPatientSchedule({ patientId: PATIENT_A, includeNotes: true })).resolves.toEqual([
      { id: "finished", imported: true, billing: "package", totalSessions: 8, frequencyPerWeek: 2, version, sessions: [session] },
      { id: "empty", imported: false, billing: "per_session", totalSessions: null, frequencyPerWeek: null, version, sessions: [] },
    ]);
  });

  it("reads one patient in one read-only query, sorting packages by creation and sessions by date", async () => {
    await getPatientSchedule({ patientId: PATIENT_A, includeNotes: true });

    expect(calls()).toHaveLength(1);
    const text = sqlText(calls()[0]);
    expect(text).toContain("where p.patient_id = $::uuid");
    expect(text).toContain("p.source is not null as imported");
    expect(text).toContain("md5(p::text) as version");
    expect(text).toContain("s.session_date::text");
    expect(text).toContain("to_char(s.start_time, 'HH24:MI')");
    expect(text).toContain("order by s.session_date, s.start_time, s.position");
    expect(text).toMatch(/order by p\.created_at, p\.id$/);
    expect(text).not.toMatch(/\b(insert|update|delete)\b/);
  });

  it.each([true, false])("lets notes leave the database only on request: includeNotes %s (RN-39, AC-35)", async (includeNotes) => {
    await getPatientSchedule({ patientId: PATIENT_A, includeNotes });

    const text = sqlText(calls()[0]);
    expect(text).toContain("'notes', case when $::boolean then s.notes end");
    expect(text.match(/s\.notes/g)).toHaveLength(1);
    expect(text).not.toContain("s.*");
    expect(params(calls()[0])).toEqual([includeNotes, PATIENT_A]);
  });

  it("is empty for a patient without packages", async () => {
    await expect(getPatientSchedule({ patientId: PATIENT_A, includeNotes: true })).resolves.toEqual([]);
  });

  it("propagates database errors", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));
    await expect(getPatientSchedule({ patientId: PATIENT_A, includeNotes: true })).rejects.toThrow("boom");
  });
});

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const PACKAGE_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const VERSION = "0123456789abcdef0123456789abcdef";
const READ_COMMITTED = { isolationLevel: "ReadCommitted" };
const isWrite = (call: unknown[]) => /\b(insert into|update patient)/.test(sqlText(call));

describe("createPackage (AC-36, AC-38)", () => {
  const input = {
    patientId: PATIENT_A,
    billing: "package" as const,
    totalSessions: 8,
    frequencyPerWeek: 2,
    paymentVerified: true,
  };

  beforeEach(() => {
    sqlMock.transaction.mockResolvedValue([[], [{ patient_id: PATIENT_A }]]);
  });

  it("locks the patient, then inserts package and history in one statement", async () => {
    await expect(createPackage(input, ACTOR_ID)).resolves.toBeNull();

    expect(sqlMock.transaction).toHaveBeenCalledOnce();
    expect(sqlMock.transaction.mock.calls[0][0]).toHaveLength(2);
    expect(sqlMock.transaction.mock.calls[0][1]).toEqual(READ_COMMITTED);
    expect(calls()).toHaveLength(2);
    expect(sqlText(calls()[0])).toBe("select pg_advisory_xact_lock(hashtextextended($::uuid::text, 0))");
    expect(params(calls()[0])).toEqual([PATIENT_A]);

    const text = sqlText(calls()[1]);
    expect(text).toContain("insert into patient_packages (patient_id, billing, total_sessions, frequency_per_week)");
    expect(text).not.toContain("source");
    expect(text).toContain("insert into patient_changes (patient_id, actor_id, before, after)");
    expect(text).toContain("jsonb_build_object('entity', 'package', 'row', to_jsonb(c), 'paymentVerified', true)");
    expect(text).toMatch(/select c\.patient_id, \$, null, .* from created c/);
    expect(params(calls()[1])).toEqual(["package", 8, 2, PATIENT_A, ACTOR_ID]);
  });

  it("asks for the payment confirmation without touching the database (AC-38)", async () => {
    await expect(createPackage({ ...input, paymentVerified: false }, ACTOR_ID)).resolves.toBe("paymentRequired");
    expect(sqlMock).not.toHaveBeenCalled();
    expect(sqlMock.transaction).not.toHaveBeenCalled();
  });

  it("fails for an unknown patient", async () => {
    sqlMock.transaction.mockResolvedValue([[], []]);
    await expect(createPackage(input, ACTOR_ID)).rejects.toThrow("Patient not found");
  });

  it("propagates database errors, such as a failed history insert", async () => {
    sqlMock.transaction.mockRejectedValue(new Error("boom"));
    await expect(createPackage(input, ACTOR_ID)).rejects.toThrow("boom");
  });
});

describe("updatePackage (AC-38 to AC-41)", () => {
  const stored = { billing: "package", total_sessions: 8, frequency_per_week: 2, version: VERSION };
  const input = {
    packageId: PACKAGE_ID,
    version: VERSION,
    billing: "package" as const,
    totalSessions: 6 as number | null,
    frequencyPerWeek: 2 as number | null,
    paymentVerified: false,
  };
  const update = (overrides: Partial<Parameters<typeof updatePackage>[0]> = {}) =>
    updatePackage({ ...input, ...overrides }, ACTOR_ID);
  const written = (current: boolean, saved: boolean) =>
    sqlMock.transaction.mockResolvedValue([[], [{ current, saved }]]);

  beforeEach(() => {
    sqlMock.mockResolvedValue([stored]);
    written(true, true);
  });

  it("locks the package's patient and runs everything in one ReadCommitted transaction", async () => {
    await expect(update()).resolves.toBeNull();

    expect(sqlMock.transaction).toHaveBeenCalledOnce();
    expect(sqlMock.transaction.mock.calls[0][0]).toHaveLength(2);
    expect(sqlMock.transaction.mock.calls[0][1]).toEqual(READ_COMMITTED);
    expect(calls()).toHaveLength(3);
    expect(isWrite(calls()[0])).toBe(false);
    expect(sqlText(calls()[1])).toBe(
      "select pg_advisory_xact_lock(hashtextextended(patient_id::text, 0)) from patient_packages where id = $::uuid",
    );
    expect(params(calls()[1])).toEqual([PACKAGE_ID]);
  });

  it("checks, writes and records in one statement, keeping id, source and created_at (AC-39)", async () => {
    await update();

    const text = sqlText(calls()[2]);
    expect(text).toContain("where p.id = $::uuid and md5(p::text) = $ for update");
    expect(text).toContain("set billing = $, total_sessions = $::int, frequency_per_week = $::int from");
    expect(text).not.toMatch(/(source|created_at|patient_id) = /);
    expect(text).toContain("status <> 'rescheduled'");
    expect(text).toContain("$::int is null or $::int >= s.total");
    expect(text).toContain("insert into patient_changes (patient_id, actor_id, before, after)");
    expect(text).toContain("jsonb_build_object('entity', 'package', 'row', to_jsonb(b))");
    expect(text).toContain("jsonb_build_object('entity', 'package', 'row', to_jsonb(u), 'paymentVerified', $::boolean)");
    expect(text).toContain("from updated u join previous b on b.id = u.id");
    expect(params(calls()[2])).toEqual([
      PACKAGE_ID, VERSION, PACKAGE_ID, "package", 6, 2, 6, 6, ACTOR_ID, false,
    ]);
  });

  it("writes and records nothing when nothing changes (AC-39)", async () => {
    await expect(update({ totalSessions: 8 })).resolves.toBeNull();
    expect(sqlMock.transaction).not.toHaveBeenCalled();
    expect(calls().some(isWrite)).toBe(false);
  });

  it.each([
    ["raising the total", { totalSessions: 9 }],
    ["changing the billing", { billing: "per_session" as const, totalSessions: null }],
  ])("requires the payment confirmation when %s (AC-38)", async (_case, change) => {
    await expect(update(change)).resolves.toBe("paymentRequired");
    expect(sqlMock.transaction).not.toHaveBeenCalled();

    await expect(update({ ...change, paymentVerified: true })).resolves.toBeNull();
    expect(sqlMock.transaction).toHaveBeenCalledOnce();
  });

  it.each([{ totalSessions: 6 }, { totalSessions: 8, frequencyPerWeek: null }])(
    "does not require it for %o (AC-38)",
    async (change) => {
      await expect(update(change)).resolves.toBeNull();
      expect(sqlMock.transaction).toHaveBeenCalledOnce();
    },
  );

  it("is stale when the loaded version is not the stored one (AC-41)", async () => {
    sqlMock.mockResolvedValue([{ ...stored, version: "f".repeat(32) }]);
    await expect(update()).resolves.toBe("stale");
    expect(sqlMock.transaction).not.toHaveBeenCalled();
  });

  it("is stale when the row changes before the write (AC-41)", async () => {
    written(false, false);
    await expect(update()).resolves.toBe("stale");
  });

  it("rejects a total below the appointments that are not rescheduled (AC-40)", async () => {
    written(true, false);
    await expect(update({ totalSessions: 5 })).resolves.toBe("totalBelowSessions");
  });

  it("fails for an unknown package", async () => {
    sqlMock.mockResolvedValue([]);
    await expect(update()).rejects.toThrow("Package not found");
    expect(sqlMock.transaction).not.toHaveBeenCalled();
  });

  it("propagates database errors, such as a failed history insert", async () => {
    sqlMock.transaction.mockRejectedValue(new Error("boom"));
    await expect(update()).rejects.toThrow("boom");
  });
});
