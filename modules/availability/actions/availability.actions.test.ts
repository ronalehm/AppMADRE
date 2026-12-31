// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActor: vi.fn(),
  revalidatePath: vi.fn(),
  saveSchedule: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ getActor: mocks.getActor }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
// Real AvailabilityError (instanceof must hold), mocked write; real `can` and schemas.
vi.mock("../services/availability.service", async (importOriginal) => ({
  AvailabilityError: (await importOriginal<typeof import("../services/availability.service")>()).AvailabilityError,
  saveSchedule: mocks.saveSchedule,
}));

import { AvailabilityError } from "../services/availability.service";
import { saveScheduleAction } from "./availability.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const OWN = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const monday = { weekday: 1, start: "09:00", end: "10:00" };
const tuesday = { weekday: 2, start: "09:00", end: "10:00" };
const input = (professionalId: string = OWN) => ({ professionalId, intervals: [tuesday, monday], expected: [] });
const signIn = (role: string, isPsychologist = false) =>
  mocks.getActor.mockResolvedValue({ id: OWN, role, isPsychologist });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.saveSchedule.mockReset();
  signIn("psychologist");
});

describe("saveScheduleAction", () => {
  it("AC-01: saves the own week sorted and refreshes the screen", async () => {
    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: true });
    expect(mocks.saveSchedule).toHaveBeenCalledWith(
      { professionalId: OWN, intervals: [monday, tuesday], expected: [] },
      OWN,
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard/availability");
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["reception", true],
    ["admin", true],
    ["superadmin", true],
  ] as const)("AC-02: %s (marked: %s) saves the own and another's week", async (role, marked) => {
    signIn(role, marked);

    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: true });
    await expect(saveScheduleAction(input(OTHER))).resolves.toEqual({ ok: true });
    expect(mocks.saveSchedule).toHaveBeenLastCalledWith(expect.objectContaining({ professionalId: OTHER }), OWN);
  });

  it.each([false, true])("AC-03: rejects a psychologist writing another's week (mark: %s)", async (marked) => {
    signIn("psychologist", marked);

    await expect(saveScheduleAction(input(OTHER))).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.saveSchedule).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each([false, true])("AC-04: rejects a user, marked: %s", async (marked) => {
    signIn("user", marked);

    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.saveSchedule).not.toHaveBeenCalled();
  });

  it("AC-04: rejects a caller without a session", async () => {
    mocks.getActor.mockResolvedValue(null);

    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.saveSchedule).not.toHaveBeenCalled();
  });

  it("AC-05: shows the rejection of an account that is not a professional", async () => {
    signIn("reception");
    mocks.saveSchedule.mockRejectedValue(new AvailabilityError(GENERIC));

    await expect(saveScheduleAction(input(OTHER))).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ["end not after start", [{ weekday: 1, start: "10:00", end: "10:00" }], "La hora de fin debe ser posterior a la de inicio."],
    ["overlap", [monday, { weekday: 1, start: "09:30", end: "11:00" }], "Hay horarios que se superponen."],
    ["malformed time", [{ weekday: 1, start: "9:00", end: "10:00" }], GENERIC],
    ["weekday out of range", [{ weekday: 8, start: "09:00", end: "10:00" }], GENERIC],
  ])("AC-06: rejects %s without writing", async (_name, intervals, error) => {
    await expect(saveScheduleAction({ ...input(), intervals })).resolves.toEqual({ ok: false, error });
    expect(mocks.saveSchedule).not.toHaveBeenCalled();
  });

  it("AC-07: shows the stale data message", async () => {
    const stale = "El horario cambió mientras tanto. Recarga la página.";
    mocks.saveSchedule.mockRejectedValue(new AvailabilityError(stale));

    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: false, error: stale });
  });

  it("hides an unexpected error and logs only its code", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.saveSchedule.mockRejectedValue(Object.assign(new Error("secret detail"), { code: "23505" }));

    await expect(saveScheduleAction(input())).resolves.toEqual({ ok: false, error: GENERIC });
    expect(log).toHaveBeenCalledWith("saveScheduleAction failed", { code: "23505" });
    log.mockRestore();
  });
});
