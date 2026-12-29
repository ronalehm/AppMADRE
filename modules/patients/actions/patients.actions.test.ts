import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  sql: vi.fn(),
  find: vi.fn(),
  register: vi.fn(),
  list: vi.fn(),
}));

// Real getActor and `can` over mocked Clerk and database; real schemas; mocked service.
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth, currentUser: mocks.currentUser }));
vi.mock("@/lib/db", () => ({ getDb: () => mocks.sql }));
vi.mock("../services/patients.service", () => ({
  findPatient: mocks.find,
  registerPatient: mocks.register,
  listPatients: mocks.list,
}));

import { findPatientAction, listPatientsAction, registerPatientAction } from "./patients.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const ACTOR_ID = "actor-1";
const DOCUMENT = { docType: "DNI", docNumber: "00000001" };
const REGISTRATION = { ...DOCUMENT, firstNames: "Prueba Uno", lastNames: "Ejemplo", birthDate: "2015-03-02" };
const PATIENT = { id: "person-1", ...REGISTRATION, age: 11, classification: "minor" };

const PAGE = { rows: [PATIENT], total: 1, page: 1, pageCount: 1 };

const DOCUMENT_ERROR = { docNumber: "El DNI tiene 8 dígitos." };

const ACTIONS = [
  {
    name: "findPatientAction",
    action: findPatientAction,
    input: DOCUMENT,
    service: mocks.find,
    invalid: { ...DOCUMENT, docNumber: "1234567" },
    fieldErrors: DOCUMENT_ERROR,
  },
  {
    name: "registerPatientAction",
    action: registerPatientAction,
    input: REGISTRATION,
    service: mocks.register,
    invalid: { ...REGISTRATION, docNumber: "1234567" },
    fieldErrors: DOCUMENT_ERROR,
  },
  {
    name: "listPatientsAction",
    action: listPatientsAction,
    input: { q: "Ejemplo", page: 1 },
    service: mocks.list,
    invalid: { q: "a".repeat(101), page: 1 },
    fieldErrors: { q: "Máximo 100 caracteres." },
  },
];

function signInAs(role: string, { status = "active", isPsychologist = false } = {}) {
  mocks.auth.mockResolvedValue({ userId: "clerk-1" });
  mocks.sql.mockResolvedValue([
    { id: ACTOR_ID, clerk_user_id: "clerk-1", email: "actor@example.com", role, status, is_psychologist: isPsychologist },
  ]);
}

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
  signInAs("reception");
  mocks.find.mockResolvedValue(PATIENT);
  mocks.register.mockResolvedValue({ patient: PATIENT, existed: false });
  mocks.list.mockResolvedValue(PAGE);
});

afterEach(() => logged.mockRestore());

describe.each(ACTIONS)("$name access (AC-12, AC-18)", ({ action, input, invalid, service }) => {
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

  it("does not reveal field errors to an actor without permission", async () => {
    signInAs("user");

    expect(await action(invalid)).toEqual({ ok: false, error: GENERIC });
  });
});

describe.each(ACTIONS)("$name input (AC-07, AC-08)", ({ action, input, invalid, fieldErrors, service }) => {
  it.each([
    ["phone", "999999999"],
    ["email", "prueba@example.com"],
    ["createdBy", "someone-else"],
  ])("rejects the extra field %s without calling the service", async (key, value) => {
    expect(await action({ ...input, [key]: value })).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it.each([undefined, null, "00000001"])("rejects %s", async (value) => {
    expect(await action(value)).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });

  it("returns the field error of an invalid value without calling the service", async () => {
    expect(await action(invalid)).toEqual({ ok: false, error: GENERIC, fieldErrors });
    expect(service).not.toHaveBeenCalled();
  });
});

describe("findPatientAction", () => {
  it("passes the normalized document and returns the patient", async () => {
    expect(await findPatientAction({ docType: "CE", docNumber: " 00 abc1234 " })).toEqual({
      ok: true,
      patient: PATIENT,
    });
    expect(mocks.find).toHaveBeenCalledWith({ docType: "CE", docNumber: "00ABC1234" });
  });

  it("returns null when there is no patient", async () => {
    mocks.find.mockResolvedValue(null);

    expect(await findPatientAction(DOCUMENT)).toEqual({ ok: true, patient: null });
  });
});

describe("registerPatientAction", () => {
  it("takes createdBy from the actor, not from the input", async () => {
    expect(await registerPatientAction(REGISTRATION)).toEqual({ ok: true, patient: PATIENT, existed: false });
    expect(mocks.register).toHaveBeenCalledWith(REGISTRATION, ACTOR_ID);
  });

  it("returns the existing patient", async () => {
    mocks.register.mockResolvedValue({ patient: PATIENT, existed: true });

    expect(await registerPatientAction(REGISTRATION)).toEqual({ ok: true, patient: PATIENT, existed: true });
  });

  it("returns one error per invalid field", async () => {
    const result = await registerPatientAction({ ...REGISTRATION, firstNames: " ", birthDate: "2999-01-01" });

    expect(result).toEqual({
      ok: false,
      error: GENERIC,
      fieldErrors: { firstNames: "Este campo es obligatorio.", birthDate: "La fecha no puede ser futura." },
    });
    expect(mocks.register).not.toHaveBeenCalled();
  });
});

describe("listPatientsAction", () => {
  it("passes the normalized input and returns the page", async () => {
    expect(await listPatientsAction({ q: "  Prueba   Uno ", page: 2 })).toEqual({ ok: true, ...PAGE });
    expect(mocks.list).toHaveBeenCalledWith({ q: "Prueba Uno", page: 2 });
  });

  it.each([
    { q: "Ejemplo" },
    { page: 1 },
    { q: "Ejemplo", page: 0 },
    { q: "Ejemplo", page: 1.5 },
    { q: "Ejemplo", page: "1" },
    { q: null, page: 1 },
  ])("rejects %o without calling the service", async (input) => {
    expect(await listPatientsAction(input)).toMatchObject({ ok: false, error: GENERIC });
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it("never logs the search term (AC-20)", async () => {
    const term = "Ejemplo Secreto";
    const others = (["log", "info", "warn", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );
    mocks.list.mockRejectedValue(Object.assign(new Error(term), { code: "XX000", detail: term }));

    await listPatientsAction({ q: term, page: 1 });
    await listPatientsAction({ q: term, page: 0 });

    expect(logged.mock.calls).toEqual([["listPatientsAction failed", { code: "XX000" }]]);
    for (const spy of others) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe.each(ACTIONS)("$name failures (AC-14)", ({ name, action, input, service }) => {
  const personalData = "Prueba Uno Ejemplo 00000001 2015-03-02";

  it.each([
    ["23505", "23505"],
    ["08P01", "08P01"],
    ["00000001", undefined],
    ["ab 12", undefined],
    [undefined, undefined],
  ])("returns the generic message and logs only the SQLSTATE (%s)", async (code, loggedCode) => {
    service.mockRejectedValue(Object.assign(new Error(personalData), { code, detail: personalData }));

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(logged.mock.calls).toEqual([[`${name} failed`, { code: loggedCode }]]);
  });

  it("handles a failure while resolving the actor", async () => {
    mocks.sql.mockRejectedValue(Object.assign(new Error(personalData), { code: "57P01" }));

    expect(await action(input)).toEqual({ ok: false, error: GENERIC });
    expect(logged.mock.calls).toEqual([[`${name} failed`, { code: "57P01" }]]);
    expect(service).not.toHaveBeenCalled();
  });
});
