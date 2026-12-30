// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActor: vi.fn(),
  revalidatePath: vi.fn(),
  saveWeeks: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ getActor: mocks.getActor }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
// Real AvailabilityError (instanceof must hold), mocked write; real `can`, schemas and week rules.
vi.mock("../services/availability.service", async (importOriginal) => ({
  AvailabilityError: (await importOriginal<typeof import("../services/availability.service")>()).AvailabilityError,
  saveWeeks: mocks.saveWeeks,
}));

import { AvailabilityError } from "../services/availability.service";
import { saveWeeksAction } from "./availability.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const EXPIRED = (range: string) => `El plazo de la semana del ${range} venció. Pide a recepción que lo cargue.`;
const OWN = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const monday = { weekday: 1, start: "09:00", end: "10:00" };
const tuesday = { weekday: 2, start: "09:00", end: "10:00" };
// Tuesday 5 January 2027, 10:00 in Lima: the open weeks start on 11, 18, 25 January and 1 February.
const NOW = "2027-01-05T15:00:00Z";
const OPEN = ["2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01"];

const input = (professionalId: string = OWN, weeks: string[] = ["2027-01-11"], intent = "submit") => ({
  professionalId,
  intent,
  intervals: [tuesday, monday],
  weeks: weeks.map((weekStart) => ({ weekStart, revision: 0 })),
});
const signIn = (role: string, isPsychologist = false) =>
  mocks.getActor.mockResolvedValue({ id: OWN, role, isPsychologist });

function expectNothingWritten() {
  expect(mocks.saveWeeks).not.toHaveBeenCalled();
  expect(mocks.revalidatePath).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
  vi.clearAllMocks();
  mocks.saveWeeks.mockReset();
  signIn("psychologist");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("saveWeeksAction", () => {
  it("AC-01: saves the own week sorted and refreshes the screen", async () => {
    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: true });
    expect(mocks.saveWeeks).toHaveBeenCalledWith({ ...input(), intervals: [monday, tuesday] }, OWN);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard/availability");
  });

  it("AC-02: saves the four open weeks in one call", async () => {
    await expect(saveWeeksAction(input(OWN, OPEN))).resolves.toEqual({ ok: true });
    expect(mocks.saveWeeks).toHaveBeenCalledTimes(1);
    expect(mocks.saveWeeks.mock.lastCall?.[0].weeks).toHaveLength(4);
  });

  it("AC-06: saves a draft", async () => {
    await expect(saveWeeksAction(input(OWN, ["2027-01-11"], "draft"))).resolves.toEqual({ ok: true });
    expect(mocks.saveWeeks).toHaveBeenCalledWith(expect.objectContaining({ intent: "draft" }), OWN);
  });

  it("AC-06: shows the rejection of a draft over a submitted week", async () => {
    mocks.saveWeeks.mockRejectedValue(new AvailabilityError(GENERIC));

    await expect(saveWeeksAction(input(OWN, ["2027-01-11"], "draft"))).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("AC-07: accepts the Friday at 17:59:59 of Lima", async () => {
    vi.setSystemTime(new Date("2027-01-08T22:59:59Z"));

    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: true });
  });

  it("AC-07: rejects the Friday at 18:00:00 of Lima, also with other open weeks", async () => {
    vi.setSystemTime(new Date("2027-01-08T23:00:00Z"));

    await expect(saveWeeksAction(input(OWN, ["2027-01-18", "2027-01-11"]))).resolves.toEqual({
      ok: false,
      error: EXPIRED("11 al 17 ene"),
    });
    expectNothingWritten();
  });

  it("AC-07: rejects the week in course for a psychologist, across months", async () => {
    vi.setSystemTime(new Date("2026-12-29T15:00:00Z"));

    await expect(saveWeeksAction(input(OWN, ["2026-12-28"]))).resolves.toEqual({
      ok: false,
      error: EXPIRED("28 dic al 3 ene"),
    });
    expectNothingWritten();
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["admin", true],
  ] as const)("AC-08: %s (marked: %s) loads the week in course and an expired one", async (role, marked) => {
    signIn(role, marked);
    vi.setSystemTime(new Date("2027-01-08T23:00:00Z"));

    await expect(saveWeeksAction(input(OTHER, ["2027-01-04", "2027-01-11"]))).resolves.toEqual({ ok: true });
    expect(mocks.saveWeeks).toHaveBeenCalledWith(expect.objectContaining({ professionalId: OTHER }), OWN);
  });

  it.each([false, true])("AC-10: rejects a psychologist writing another's week (mark: %s)", async (marked) => {
    signIn("psychologist", marked);

    await expect(saveWeeksAction(input(OTHER))).resolves.toEqual({ ok: false, error: GENERIC });
    expectNothingWritten();
  });

  it.each([false, true])("AC-10: rejects a user, marked: %s", async (marked) => {
    signIn("user", marked);

    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expectNothingWritten();
  });

  it("AC-10: rejects a caller without a session", async () => {
    mocks.getActor.mockResolvedValue(null);

    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expectNothingWritten();
  });

  it("AC-10: shows the rejection of an account that is not a professional", async () => {
    signIn("reception");
    mocks.saveWeeks.mockRejectedValue(new AvailabilityError(GENERIC));

    await expect(saveWeeksAction(input(OTHER))).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ["psychologist", "2026-12-28"],
    ["psychologist", "2027-02-08"],
    ["admin", "2026-12-28"],
    ["admin", "2027-02-08"],
  ])("AC-10: rejects %s on %s, outside the window", async (role, weekStart) => {
    signIn(role);

    await expect(saveWeeksAction(input(OWN, [weekStart]))).resolves.toEqual({ ok: false, error: GENERIC });
    expectNothingWritten();
  });

  it.each([
    ["end not after start", [{ weekday: 1, start: "10:00", end: "10:00" }], "La hora de fin debe ser posterior a la de inicio."],
    ["overlap", [monday, { weekday: 1, start: "09:30", end: "11:00" }], "Hay horarios que se superponen."],
    ["malformed time", [{ weekday: 1, start: "", end: "10:00" }], GENERIC],
  ])("AC-03: rejects %s without writing", async (_name, intervals, error) => {
    await expect(saveWeeksAction({ ...input(), intervals })).resolves.toEqual({ ok: false, error });
    expectNothingWritten();
  });

  it("AC-03: rejects a week that does not start on Monday", async () => {
    await expect(saveWeeksAction(input(OWN, ["2027-01-12"]))).resolves.toEqual({
      ok: false,
      error: "La semana debe empezar en lunes.",
    });
    expectNothingWritten();
  });

  it("AC-09: shows the stale data message", async () => {
    const stale = "El horario cambió mientras tanto. Recarga la página.";
    mocks.saveWeeks.mockRejectedValue(new AvailabilityError(stale));

    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: false, error: stale });
  });

  it("hides an unexpected error and logs only its code", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.saveWeeks.mockRejectedValue(Object.assign(new Error("secret detail"), { code: "23505" }));

    await expect(saveWeeksAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expect(log).toHaveBeenCalledWith("saveWeeksAction failed", { code: "23505" });
    log.mockRestore();
  });
});
