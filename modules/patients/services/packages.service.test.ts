import { beforeEach, describe, expect, it, vi } from "vitest";

const { sqlMock } = vi.hoisted(() => ({ sqlMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import type { ScheduleSession, SessionStatus } from "../types/patients.types";
import { getPatientSchedule, listPatientPackages } from "./packages.service";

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
  billing: "package",
  total_sessions: 8,
  sessions: [],
  ...overrides,
});

beforeEach(() => {
  sqlMock.mockReset();
  sqlMock.mockResolvedValue([]);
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

  it("reads all patients in one read-only query, in creation order and without notes", async () => {
    await listPatientPackages([PATIENT_A, PATIENT_B]);

    expect(calls()).toHaveLength(1);
    const text = sqlText(calls()[0]);
    expect(text).toContain("where p.patient_id = any($::uuid[])");
    expect(text).toContain("left join package_sessions");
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
    const row = { billing: "package", total_sessions: 8, frequency_per_week: 2, sessions: [session] };
    sqlMock.mockResolvedValue([
      { ...row, id: "finished", imported: true },
      { id: "empty", imported: false, billing: "per_session", total_sessions: null, frequency_per_week: null, sessions: [] },
    ]);

    await expect(getPatientSchedule({ patientId: PATIENT_A, includeNotes: true })).resolves.toEqual([
      { id: "finished", imported: true, billing: "package", totalSessions: 8, frequencyPerWeek: 2, sessions: [session] },
      { id: "empty", imported: false, billing: "per_session", totalSessions: null, frequencyPerWeek: null, sessions: [] },
    ]);
  });

  it("reads one patient in one read-only query, sorting packages by creation and sessions by date", async () => {
    await getPatientSchedule({ patientId: PATIENT_A, includeNotes: true });

    expect(calls()).toHaveLength(1);
    const text = sqlText(calls()[0]);
    expect(text).toContain("where p.patient_id = $::uuid");
    expect(text).toContain("p.source is not null as imported");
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
