import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  sql: vi.fn(),
  context: vi.fn(),
  register: vi.fn(),
}));

// Real getActor and `can` over mocked Clerk and database; real schemas; mocked service.
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth, currentUser: mocks.currentUser }));
vi.mock("@/lib/db", () => ({ getDb: () => mocks.sql }));
vi.mock("../services/admissions.service", () => ({
  getAdmissionContext: mocks.context,
  registerAdmission: mocks.register,
}));

import { getAdmissionContextAction, registerAdmissionAction } from "./admissions.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const ACTOR_ID = "actor-1";
const PATIENT_ID = "11111111-1111-4111-8111-111111111111";
const CONTEXT = { patientIds: [PATIENT_ID] };
const REGISTRATION = {
  requestId: "22222222-2222-4222-8222-222222222222",
  patientIds: [PATIENT_ID],
  serviceId: 5,
  isTherapy: null,
  reason: "Motivo de prueba",
  therapy: null,
  consultation: null,
};
const THERAPY = {
  activeTreatment: true,
  lastAttention: { known: false },
  hasSupport: true,
  supportReference: "Sustento de prueba",
  indicationValid: true,
};
const PREVIOUS = { ok: true, previouslyRegistered: true };
const SAVED = { ok: true, admissionId: "admission-1", outcome: "enabled", createdAt: "2026-05-04T15:00:00.000Z" };

const ACTIONS = [
  { name: "getAdmissionContextAction", action: getAdmissionContextAction, input: CONTEXT, service: mocks.context },
  { name: "registerAdmissionAction", action: registerAdmissionAction, input: REGISTRATION, service: mocks.register },
];

function signInAs(role: string, { status = "active", isPsychologist = false } = {}) {
  mocks.auth.mockResolvedValue({ userId: "clerk-1" });
  mocks.sql.mockResolvedValue([
    { id: ACTOR_ID, clerk_user_id: "clerk-1", email: "actor@example.com", role, status, is_psychologist: isPsychologist },
  ]);
}

const CONSOLE_METHODS = ["error", "log", "info", "warn", "debug"] as const;
let spies: ReturnType<typeof vi.spyOn>[];
let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  spies = CONSOLE_METHODS.map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
  logged = spies[0];
  signInAs("reception");
  mocks.context.mockResolvedValue(PREVIOUS);
  mocks.register.mockResolvedValue(SAVED);
});

afterEach(() => spies.forEach((spy) => spy.mockRestore()));

describe.each(ACTIONS)("$name access (AC-10)", ({ action, input, service }) => {
  it.each(["reception", "admin", "superadmin"])("allows %s", async (role) => {
    signInAs(role);

    expect(await action(input)).toMatchObject({ ok: true });
    expect(service).toHaveBeenCalledOnce();
  });

  it.each([
    ["psychologist", false],
    ["psychologist", true],
    ["user", false],
    ["user", true],
  ])("rejects %s (psychologist mark: %s)", async (role, isPsychologist) => {
    signInAs(role, { isPsychologist });

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it.each(["revoked", "invited"])("rejects a %s row", async (status) => {
    signInAs("admin", { status });

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it("rejects a request without a session", async () => {
    mocks.auth.mockResolvedValue({ userId: null });

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(mocks.sql).not.toHaveBeenCalled();
    expect(service).not.toHaveBeenCalled();
  });

  it("verifies the actor on every call", async () => {
    await action(input);
    signInAs("reception", { status: "revoked" });

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(service).toHaveBeenCalledOnce();
  });

  it("does not reveal field errors to an actor without permission", async () => {
    signInAs("user");

    expect(await action({ patientIds: [] })).toEqual({ ok: false, error: GENERIC });
  });
});

describe.each(ACTIONS)("$name input (AC-07, AC-10)", ({ action, input, service }) => {
  it.each([
    ["previouslyRegistered", true],
    ["outcome", "enabled"],
    ["actorId", "someone-else"],
  ])("rejects the extra field %s without calling the service", async (key, value) => {
    expect(await action({ ...input, [key]: value })).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it.each([undefined, null, PATIENT_ID])("rejects %s", async (value) => {
    expect(await action(value)).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it("returns the field error of an invalid value without calling the service", async () => {
    expect(await action({ ...input, patientIds: [] })).toEqual({
      ok: false,
      error: GENERIC,
      fieldErrors: { patientIds: "Identifica a un paciente." },
    });
    expect(service).not.toHaveBeenCalled();
  });
});

describe("getAdmissionContextAction (AC-07)", () => {
  it("returns what the server decided", async () => {
    expect(await getAdmissionContextAction(CONTEXT)).toEqual(PREVIOUS);
    expect(mocks.context).toHaveBeenCalledWith(CONTEXT);
  });
});

describe("registerAdmissionAction", () => {
  it("takes the author from the actor and returns the saved admission (AC-09)", async () => {
    expect(await registerAdmissionAction(REGISTRATION)).toEqual(SAVED);
    expect(mocks.register).toHaveBeenCalledWith(REGISTRATION, ACTOR_ID);
  });

  it("returns the rejection of the service as it is (AC-10)", async () => {
    const failure = { ok: false, error: "Ese servicio ya no está disponible. Actualiza la página." };
    mocks.register.mockResolvedValue(failure);

    expect(await registerAdmissionAction(REGISTRATION)).toEqual(failure);
  });

  it("keys each field error by its dotted path", async () => {
    const result = await registerAdmissionAction({
      ...REGISTRATION,
      reason: null,
      therapy: { ...THERAPY, supportReference: " " },
    });

    expect(result).toEqual({
      ok: false,
      error: GENERIC,
      fieldErrors: { "therapy.supportReference": "Anota en qué se basa el sustento." },
    });
    expect(mocks.register).not.toHaveBeenCalled();
  });

  it("rejects an extra nested field without echoing it", async () => {
    const result = await registerAdmissionAction({ ...REGISTRATION, therapy: { ...THERAPY, outcome: "enabled" } });

    expect(result).toEqual({ ok: false, error: GENERIC });
    expect(mocks.register).not.toHaveBeenCalled();
  });
});

describe.each(ACTIONS)("$name failures (AC-09, AC-10)", ({ name, action, input, service }) => {
  const personalData = "Motivo de prueba Sustento de prueba DNI 00000001";

  it.each([
    ["23505", "23505"],
    ["08P01", "08P01"],
    ["00000001", undefined],
    ["ab 12", undefined],
    [undefined, undefined],
  ])("returns the generic message and logs only the SQLSTATE (%s)", async (code, loggedCode) => {
    service.mockRejectedValue(Object.assign(new Error(personalData), { code, detail: personalData }));

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(spies.flatMap((spy) => spy.mock.calls)).toEqual([[`${name} failed`, { code: loggedCode }]]);
  });

  it("handles a failure while resolving the actor", async () => {
    mocks.sql.mockRejectedValue(Object.assign(new Error(personalData), { code: "57P01" }));

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(logged.mock.calls).toEqual([[`${name} failed`, { code: "57P01" }]]);
    expect(service).not.toHaveBeenCalled();
  });
});
