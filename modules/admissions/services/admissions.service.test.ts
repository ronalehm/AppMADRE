import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sqlMock, catalogMock } = vi.hoisted(() => ({ sqlMock: vi.fn(), catalogMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));
vi.mock("@/modules/catalog/server", () => ({ listAdmissionCatalog: catalogMock }));

import type { AdmissionInput } from "../types/admissions.types";
import { getAdmissionContext, registerAdmission } from "./admissions.service";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const PATIENT_ID = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "33333333-3333-4333-8333-333333333333";
const CREATED_AT = "2026-12-29T17:00:00.000Z";
const UNAVAILABLE = "Ese servicio ya no está disponible. Actualiza la página.";

const service = (id: number, admissionRoute: string, participants = "single") => ({
  id,
  code: `00${id}-ConAdu`,
  name: `Servicio ${id}`,
  admissionRoute,
  participants,
});

const DIRECT = service(1, "direct");
const THERAPY = service(2, "therapeutic");
const CONSULTATION = service(3, "consultation");
const COUPLE = service(4, "direct", "couple");

type Saved = { id: string; outcome: string; created_at: Date; patientId: string };

// In-memory stand-ins: the patient's registration day and the admissions by request_id.
let createdOn: string | null;
let admissions: Map<string, Saved>;

// Tagged-template call -> SQL text with parameters as `$`.
const sqlText = (call: unknown[]) => (call[0] as string[]).join("$").replace(/\s+/g, " ").trim();
const calls = () => sqlMock.mock.calls as unknown[][];
const writes = () => calls().filter((call) => /\binsert into\b/.test(sqlText(call)));
const writtenValues = () => writes()[0].slice(1);

async function fakeSql(strings: string[], ...values: unknown[]) {
  const text = strings.join("$");
  if (text.includes("insert into")) {
    const requestId = values[0] as string;
    if (admissions.has(requestId)) return [];
    const saved = {
      id: `admission-${admissions.size + 1}`,
      outcome: values[13] as string,
      created_at: new Date(CREATED_AT),
      patientId: values[15] as string,
    };
    admissions.set(requestId, saved);
    return [saved];
  }
  if (text.includes("from admissions")) {
    const saved = admissions.get(values[0] as string);
    return saved && saved.patientId === values[1] ? [saved] : [];
  }
  return createdOn ? [{ created_on: createdOn }] : [];
}

const input = (overrides: Partial<AdmissionInput> = {}): AdmissionInput => ({
  requestId: REQUEST_ID,
  patientIds: [PATIENT_ID],
  serviceId: DIRECT.id,
  isTherapy: null,
  reason: "Motivo de prueba",
  therapy: null,
  consultation: null,
  ...overrides,
});

const therapyInput = (consultation: AdmissionInput["consultation"]) =>
  input({
    serviceId: THERAPY.id,
    reason: null,
    therapy: {
      activeTreatment: null,
      lastAttention: null,
      hasSupport: false,
      supportReference: null,
      indicationValid: null,
    },
    consultation,
  });

beforeEach(() => {
  vi.useFakeTimers();
  // 29 December 22:00 in Lima, already 30 December in UTC.
  vi.setSystemTime(new Date("2026-12-30T03:00:00Z"));
  createdOn = "2026-12-29";
  admissions = new Map();
  sqlMock.mockReset();
  sqlMock.mockImplementation(fakeSql);
  catalogMock.mockReset();
  catalogMock.mockResolvedValue([DIRECT, THERAPY, CONSULTATION, COUPLE]);
});

afterEach(() => vi.useRealTimers());

describe("getAdmissionContext", () => {
  it.each([
    ["2026-12-29", false],
    ["2026-12-28", true],
  ])("decides previously registered from the Lima day %s (AC-07)", async (day, previouslyRegistered) => {
    createdOn = day;

    await expect(getAdmissionContext({ patientIds: [PATIENT_ID] })).resolves.toEqual({
      ok: true,
      previouslyRegistered,
    });
    expect(sqlText(calls()[0])).toContain("at time zone 'America/Lima'");
    expect(calls()[0].slice(1)).toEqual([PATIENT_ID]);
    expect(writes()).toEqual([]);
  });

  it("fails for an unknown patient", async () => {
    createdOn = null;

    await expect(getAdmissionContext({ patientIds: [PATIENT_ID] })).resolves.toMatchObject({ ok: false });
  });
});

describe("registerAdmission", () => {
  it("saves admission, patient and history in a single statement (AC-09)", async () => {
    await expect(registerAdmission(input(), ACTOR_ID)).resolves.toEqual({
      ok: true,
      admissionId: "admission-1",
      outcome: "enabled",
      createdAt: CREATED_AT,
    });

    expect(writes()).toHaveLength(1);
    const text = sqlText(writes()[0]);
    expect(text).toMatch(/^with .*insert into admissions .*on conflict \(request_id\) do nothing/);
    expect(text).toContain("insert into admission_patients");
    expect(text).toContain("insert into admission_changes (admission_id, action, actor_id, after)");
    expect(text).toContain("'create'");
    expect(text).not.toMatch(/\b(update|delete)\b/);
    expect(writtenValues()).toEqual([
      REQUEST_ID,
      DIRECT.id,
      DIRECT.id,
      "001-ConAdu Servicio 1",
      "001-ConAdu Servicio 1",
      false,
      false,
      null,
      null,
      null,
      null,
      null,
      "Motivo de prueba",
      "enabled",
      ACTOR_ID,
      PATIENT_ID,
      ACTOR_ID,
    ]);
  });

  it("recomputes previously registered at save time (AC-07)", async () => {
    createdOn = "2026-12-28";

    await registerAdmission(input(), ACTOR_ID);

    expect(writtenValues()[5]).toBe(true);
  });

  it("saves an accepted prior consultation keeping the requested therapy (AC-08)", async () => {
    const consultation = { accepted: true, serviceId: CONSULTATION.id, reason: "Consulta previa" } as const;

    await expect(registerAdmission(therapyInput(consultation), ACTOR_ID)).resolves.toMatchObject({
      outcome: "prior_consultation",
    });
    expect(writtenValues().slice(1, 5)).toEqual([
      THERAPY.id,
      CONSULTATION.id,
      "002-ConAdu Servicio 2",
      "003-ConAdu Servicio 3",
    ]);
    expect(writtenValues()[12]).toBe("Consulta previa");
  });

  it("saves a declined consultation as no_contract (AC-08)", async () => {
    await expect(registerAdmission(therapyInput({ accepted: false }), ACTOR_ID)).resolves.toMatchObject({
      outcome: "no_contract",
    });
    expect(writtenValues().slice(1, 3)).toEqual([THERAPY.id, THERAPY.id]);
  });

  it("rejects a prior consultation of another route without writing (AC-08)", async () => {
    const consultation = { accepted: true, serviceId: DIRECT.id, reason: "Consulta previa" } as const;

    await expect(registerAdmission(therapyInput(consultation), ACTOR_ID)).resolves.toMatchObject({
      ok: false,
      fieldErrors: { "consultation.serviceId": "Elige un servicio de consulta psicológica." },
    });
    expect(writes()).toEqual([]);
  });

  it.each([
    ["inactive or unknown", 99, UNAVAILABLE],
    ["couple", COUPLE.id, "Disponible más adelante."],
  ])("rereads the catalog and rejects a %s service without writing (AC-10)", async (_, serviceId, error) => {
    await expect(registerAdmission(input({ serviceId }), ACTOR_ID)).resolves.toEqual({ ok: false, error });
    expect(catalogMock).toHaveBeenCalledOnce();
    expect(writes()).toEqual([]);
  });

  it("writes nothing for an unknown patient", async () => {
    createdOn = null;

    await expect(registerAdmission(input(), ACTOR_ID)).resolves.toMatchObject({ ok: false });
    expect(writes()).toEqual([]);
  });

  it("returns the saved admission for a repeated request_id, even if the service is gone", async () => {
    const first = await registerAdmission(input(), ACTOR_ID);
    catalogMock.mockResolvedValue([]);

    await expect(registerAdmission(input(), ACTOR_ID)).resolves.toEqual(first);
    expect(writes()).toHaveLength(1);
  });

  it("returns the saved admission when a simultaneous request wins the insert", async () => {
    const saved = { id: "admission-9", outcome: "enabled", created_at: new Date(CREATED_AT), patientId: PATIENT_ID };
    catalogMock.mockImplementation(async () => {
      admissions.set(REQUEST_ID, saved);
      return [DIRECT];
    });

    await expect(registerAdmission(input(), ACTOR_ID)).resolves.toMatchObject({ ok: true, admissionId: "admission-9" });
  });

  it("does not return the admission of another patient", async () => {
    await registerAdmission(input(), ACTOR_ID);

    await expect(
      registerAdmission(input({ patientIds: ["44444444-4444-4444-8444-444444444444"] }), ACTOR_ID),
    ).resolves.toMatchObject({ ok: false });
  });

  it("propagates database errors", async () => {
    sqlMock.mockImplementation(async (strings: string[], ...values: unknown[]) => {
      if (strings.join("").includes("insert into")) throw new Error("boom");
      return fakeSql(strings, ...values);
    });

    await expect(registerAdmission(input(), ACTOR_ID)).rejects.toThrow("boom");
  });
});
