import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  sql: vi.fn(),
  find: vi.fn(),
  register: vi.fn(),
  list: vi.fn(),
  complete: vi.fn(),
  schedule: vi.fn(),
  createPackage: vi.fn(),
  updatePackage: vi.fn(),
}));

// Real getActor and `can` over mocked Clerk and database; real schemas; mocked services.
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth, currentUser: mocks.currentUser }));
vi.mock("@/lib/db", () => ({ getDb: () => mocks.sql }));
vi.mock("../services/patients.service", () => ({
  findPatient: mocks.find,
  registerPatient: mocks.register,
  listPatients: mocks.list,
  completeBirthDate: mocks.complete,
}));
vi.mock("../services/packages.service", () => ({
  getPatientSchedule: mocks.schedule,
  createPackage: mocks.createPackage,
  updatePackage: mocks.updatePackage,
}));

import {
  completeBirthDateAction,
  createPackageAction,
  findPatientAction,
  getPatientScheduleAction,
  listPatientsAction,
  registerPatientAction,
  updatePackageAction,
} from "./patients.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const ACTOR_ID = "actor-1";
const DOCUMENT = { docType: "DNI", docNumber: "00000001" };
const REGISTRATION = { ...DOCUMENT, firstNames: "Prueba Uno", lastNames: "Ejemplo", birthDate: "2015-03-02" };
const PATIENT = { id: "person-1", ...REGISTRATION, age: 11, classification: "minor" };

const PAGE = { rows: [PATIENT], total: 1, page: 1, pageCount: 1 };

const PATIENT_ID = "22222222-2222-4222-8222-222222222222";
const COMPLETION = { patientId: PATIENT_ID, birthDate: "2015-03-02" };
const SCHEDULE = [
  { id: "package-1", imported: true, billing: "package", totalSessions: 8, frequencyPerWeek: null, sessions: [] },
];

const TERMS = { billing: "package", totalSessions: 8, frequencyPerWeek: null, paymentVerified: true };
const CREATION = { patientId: PATIENT_ID, ...TERMS };
const UPDATE = { packageId: "33333333-3333-4333-8333-333333333333", version: "0123456789abcdef0123456789abcdef", ...TERMS };
const TOTAL_ERROR = { totalSessions: "El total debe ser un número entero de 1 a 999." };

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
  {
    name: "getPatientScheduleAction",
    action: getPatientScheduleAction,
    input: { patientId: PATIENT_ID },
    service: mocks.schedule,
    invalid: { patientId: "1" },
    fieldErrors: { patientId: "El paciente no es válido." },
  },
  {
    name: "completeBirthDateAction",
    action: completeBirthDateAction,
    input: COMPLETION,
    service: mocks.complete,
    invalid: { ...COMPLETION, birthDate: "2999-01-01" },
    fieldErrors: { birthDate: "La fecha no puede ser futura." },
  },
  {
    name: "createPackageAction",
    action: createPackageAction,
    input: CREATION,
    service: mocks.createPackage,
    invalid: { ...CREATION, totalSessions: 1000 },
    fieldErrors: TOTAL_ERROR,
  },
  {
    name: "updatePackageAction",
    action: updatePackageAction,
    input: UPDATE,
    service: mocks.updatePackage,
    invalid: { ...UPDATE, totalSessions: 1000 },
    fieldErrors: TOTAL_ERROR,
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
  mocks.complete.mockResolvedValue(PATIENT);
  mocks.schedule.mockResolvedValue(SCHEDULE);
  mocks.createPackage.mockResolvedValue(null);
  mocks.updatePackage.mockResolvedValue(null);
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

describe("getPatientScheduleAction", () => {
  it.each(["reception", "admin", "superadmin"])("returns the packages with notes to %s", async (role) => {
    signInAs(role);

    expect(await getPatientScheduleAction({ patientId: PATIENT_ID })).toEqual({
      ok: true,
      packages: SCHEDULE,
      notesHidden: false,
    });
    expect(mocks.schedule).toHaveBeenCalledWith({ patientId: PATIENT_ID, includeNotes: true });
  });

  it.each(["reception", "admin", "superadmin"])(
    "never asks for the notes when %s has the psychologist mark (AC-35)",
    async (role) => {
      signInAs(role, { isPsychologist: true });

      expect(await getPatientScheduleAction({ patientId: PATIENT_ID })).toEqual({
        ok: true,
        packages: SCHEDULE,
        notesHidden: true,
      });
      expect(mocks.schedule).toHaveBeenCalledWith({ patientId: PATIENT_ID, includeNotes: false });
    },
  );

  it.each(["includeNotes", "notesHidden"])("does not let the client send %s (AC-35)", async (key) => {
    signInAs("reception", { isPsychologist: true });

    expect(await getPatientScheduleAction({ patientId: PATIENT_ID, [key]: true })).toEqual({ ok: false, error: GENERIC });
    expect(mocks.schedule).not.toHaveBeenCalled();
  });
});

describe("completeBirthDateAction", () => {
  it("takes the actor from the session and returns the patient (AC-11)", async () => {
    expect(await completeBirthDateAction(COMPLETION)).toEqual({ ok: true, patient: PATIENT });
    expect(mocks.complete).toHaveBeenCalledWith(COMPLETION, ACTOR_ID);
  });

  it.each([
    ["", "Escribe una fecha válida."],
    [null, "Escribe una fecha válida."],
    ["02/03/2015", "Escribe una fecha válida."],
    ["2015-02-30", "Escribe una fecha válida."],
    ["1899-12-31", "La fecha no puede ser anterior a 1900."],
    ["2999-01-01", "La fecha no puede ser futura."],
  ])("rejects the date %j without calling the service (AC-34)", async (birthDate, message) => {
    expect(await completeBirthDateAction({ ...COMPLETION, birthDate })).toEqual({
      ok: false,
      error: GENERIC,
      fieldErrors: { birthDate: message },
    });
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("tells that someone else already completed the date (AC-34)", async () => {
    mocks.complete.mockResolvedValue(null);

    expect(await completeBirthDateAction(COMPLETION)).toEqual({
      ok: false,
      error: "El paciente ya tiene fecha de nacimiento. Vuelve a cargar el listado.",
    });
    expect(logged).not.toHaveBeenCalled();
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

describe.each([
  { name: "createPackageAction", action: createPackageAction, input: CREATION, service: mocks.createPackage },
  { name: "updatePackageAction", action: updatePackageAction, input: UPDATE, service: mocks.updatePackage },
])("$name (AC-36, AC-38 to AC-41)", ({ action, input, service }) => {
  it("passes the input with the actor of the session", async () => {
    expect(await action(input)).toEqual({ ok: true });
    expect(service).toHaveBeenCalledWith(input, ACTOR_ID);
  });

  it("sends a missing payment confirmation as not given", async () => {
    await action({ ...input, paymentVerified: undefined });
    expect(service).toHaveBeenCalledWith({ ...input, paymentVerified: false }, ACTOR_ID);
  });

  it.each([
    ["stale", "El registro cambió mientras tanto. Vuelve a abrir el cronograma."],
    ["paymentRequired", "Confirma que el pago fue verificado en recepción."],
    ["totalBelowSessions", "El total no puede ser menor que las citas no reprogramadas del paquete."],
  ])("returns the reason %s with its message", async (reason, error) => {
    service.mockResolvedValue(reason);
    expect(await action(input)).toEqual({ ok: false, error, reason });
    expect(logged).not.toHaveBeenCalled();
  });

  it("does not accept source (AC-37)", async () => {
    expect(await action({ ...input, source: "hoja#1" })).toEqual({ ok: false, error: GENERIC });
    expect(service).not.toHaveBeenCalled();
  });
});
