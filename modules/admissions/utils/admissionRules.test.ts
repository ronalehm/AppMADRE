import { describe, expect, it } from "vitest";
import type { AdmissionContext, AdmissionInput, AdmissionService, AdmissionTherapy } from "../types/admissions.types";
import { evaluateAdmission, isPreviouslyRegistered } from "./admissionRules";

const TODAY = "2026-12-29";
const ID = "3f2b8c1e-9a4d-4e7b-8f21-5c6d7e8f9a0b";

function service(overrides: Partial<AdmissionService> = {}): AdmissionService {
  return { id: 10, admissionRoute: "therapeutic", participants: "single", active: true, ...overrides };
}

const consultationService = service({ id: 1, admissionRoute: "consultation" });

function context(overrides: Partial<AdmissionContext> = {}): AdmissionContext {
  return { today: TODAY, previouslyRegistered: true, service: service(), consultationService: null, ...overrides };
}

function therapy(overrides: Partial<AdmissionTherapy> = {}): AdmissionTherapy {
  return {
    activeTreatment: true,
    lastAttention: { known: false },
    hasSupport: true,
    supportReference: "Informe",
    indicationValid: true,
    ...overrides,
  };
}

const newPatientTherapy = (overrides: Partial<AdmissionTherapy> = {}) =>
  therapy({ activeTreatment: null, lastAttention: null, ...overrides });

const noSupport = { hasSupport: false, supportReference: null, indicationValid: null };

function input(overrides: Partial<AdmissionInput> = {}): AdmissionInput {
  return {
    requestId: ID,
    patientIds: [ID],
    serviceId: 10,
    isTherapy: null,
    reason: null,
    therapy: therapy(),
    consultation: null,
    ...overrides,
  };
}

function record(data: AdmissionInput, ctx: AdmissionContext) {
  const result = evaluateAdmission(data, ctx);
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.admission;
}

function failure(data: AdmissionInput, ctx: AdmissionContext) {
  const result = evaluateAdmission(data, ctx);
  if (result.ok) throw new Error(`Expected a failure, got ${result.admission.outcome}`);
  return result;
}

const fields = (data: AdmissionInput, ctx: AdmissionContext) => Object.keys(failure(data, ctx).fieldErrors ?? {});

const direct = context({ service: service({ admissionRoute: "direct" }) });
const directInput = (overrides: Partial<AdmissionInput> = {}) => input({ reason: "Motivo", therapy: null, ...overrides });

describe("isPreviouslyRegistered (RN-05)", () => {
  it.each([
    ["2026-12-28", true],
    [TODAY, false],
    ["2026-12-30", false],
  ])("created on %s → %s", (createdOn, expected) => {
    expect(isPreviouslyRegistered(createdOn, TODAY)).toBe(expected);
  });
});

describe("routes without therapy validation (RN-02, RN-04)", () => {
  it.each(["consultation", "direct"] as const)("%s with a reason is enabled", (admissionRoute) => {
    expect(record(directInput(), context({ service: service({ admissionRoute }) }))).toEqual({
      serviceId: 10,
      previouslyRegistered: true,
      therapyCheck: false,
      activeTreatment: null,
      lastAttentionOn: null,
      hasSupport: null,
      supportReference: null,
      indicationValid: null,
      reason: "Motivo",
      outcome: "enabled",
    });
  });

  it("requires the reason", () => {
    expect(fields(directInput({ reason: null }), direct)).toEqual(["reason"]);
  });

  it.each([
    ["therapy", { therapy: therapy() }],
    ["consultation", { consultation: { accepted: false as const } }],
    ["isTherapy", { isTherapy: false }],
  ])("rejects the field %s", (field, overrides) => {
    expect(fields(directInput(overrides), direct)).toEqual([field]);
  });
});

describe("online (RN-03)", () => {
  const online = context({ service: service({ admissionRoute: "online" }) });

  it("requires to say whether it is therapy", () => {
    expect(fields(directInput(), online)).toEqual(["isTherapy"]);
  });

  it("asks only for the reason when it is not therapy", () => {
    expect(record(directInput({ isTherapy: false }), online)).toMatchObject({ therapyCheck: false, outcome: "enabled" });
    expect(fields(directInput({ isTherapy: false, therapy: therapy() }), online)).toEqual(["therapy"]);
  });

  it("validates therapy when it is therapy", () => {
    expect(record(input({ isTherapy: true }), online)).toMatchObject({ therapyCheck: true, outcome: "enabled" });
    expect(fields(input({ isTherapy: true, therapy: null }), online)).toEqual(["therapy"]);
  });
});

describe("therapy of a previously registered patient (RN-06, RN-09, RN-10)", () => {
  const notEnabled = { consultation: { accepted: false as const } };
  const outcomeOf = (overrides: Partial<AdmissionTherapy>, today = TODAY) => {
    const enabled = evaluateAdmission(input({ therapy: therapy(overrides) }), context({ today }));
    if (enabled.ok) return enabled.admission.outcome;
    return record(input({ therapy: therapy(overrides), ...notEnabled }), context({ today })).outcome;
  };
  const withoutTreatment = (date: string, today = TODAY) =>
    outcomeOf({ activeTreatment: false, lastAttention: { known: true, date } }, today);

  it("is enabled with treatment, support and a valid indication, without a reason", () => {
    expect(record(input(), context())).toEqual({
      serviceId: 10,
      previouslyRegistered: true,
      therapyCheck: true,
      activeTreatment: true,
      lastAttentionOn: null,
      hasSupport: true,
      supportReference: "Informe",
      indicationValid: true,
      reason: null,
      outcome: "enabled",
    });
  });

  it.each([
    ["today", TODAY, TODAY, "enabled"],
    ["the exact limit", "2025-12-29", TODAY, "enabled"],
    ["one day before the limit", "2025-12-28", TODAY, "no_contract"],
    ["28 February seen from 29 February", "2027-02-28", "2028-02-29", "no_contract"],
    ["1 March seen from 29 February", "2027-03-01", "2028-02-29", "enabled"],
    ["29 February seen from 28 February", "2028-02-29", "2029-02-28", "enabled"],
    ["29 February seen from 1 March", "2028-02-29", "2029-03-01", "no_contract"],
  ])("without treatment, last attention %s", (_, date, today, expected) => {
    expect(withoutTreatment(date, today)).toBe(expected);
  });

  it("stores the declared last attention", () => {
    const data = input({ therapy: therapy({ activeTreatment: false, lastAttention: { known: true, date: "2026-01-15" } }) });
    expect(record(data, context()).lastAttentionOn).toBe("2026-01-15");
  });

  it("is never enabled without treatment and with an unknown last attention", () => {
    expect(outcomeOf({ activeTreatment: false, lastAttention: { known: false } })).toBe("no_contract");
  });

  it.each([
    ["no support", noSupport],
    ["an invalid indication", { indicationValid: false }],
  ])("is not enabled with %s", (_, overrides) => {
    expect(outcomeOf(overrides)).toBe("no_contract");
  });

  it("rejects a future last attention", () => {
    const data = input({ therapy: therapy({ lastAttention: { known: true, date: "2026-12-30" } }) });
    expect(fields(data, context())).toEqual(["therapy.lastAttention.date"]);
  });

  it("requires the three answers", () => {
    const data = input({ therapy: therapy({ activeTreatment: null, lastAttention: null }) });
    expect(fields(data, context())).toEqual(["therapy.activeTreatment", "therapy.lastAttention"]);
  });

  it("requires the therapy answers", () => {
    expect(fields(input({ therapy: null }), context())).toEqual(["therapy"]);
  });

  it("rejects a reason (RN-10)", () => {
    expect(fields(input({ reason: "Motivo" }), context())).toEqual(["reason"]);
  });

  it("rejects a consultation when therapy is enabled", () => {
    const data = input({ consultation: { accepted: false } });
    expect(fields(data, context())).toEqual(["consultation"]);
  });
});

describe("therapy of a new patient (RN-07, RN-09)", () => {
  const fresh = context({ previouslyRegistered: false });

  it("is enabled with support and a valid indication", () => {
    expect(record(input({ therapy: newPatientTherapy() }), fresh)).toMatchObject({
      previouslyRegistered: false,
      activeTreatment: null,
      lastAttentionOn: null,
      outcome: "enabled",
    });
  });

  it.each([
    ["no support", noSupport],
    ["an invalid indication", { indicationValid: false }],
  ])("is not enabled with %s", (_, overrides) => {
    const data = input({ therapy: newPatientTherapy(overrides), consultation: { accepted: false } });
    expect(record(data, fresh).outcome).toBe("no_contract");
  });

  it("rejects treatment and last attention", () => {
    expect(fields(input(), fresh)).toEqual(["therapy.activeTreatment", "therapy.lastAttention"]);
  });
});

describe("prior consultation (RN-11)", () => {
  const blocked = therapy(noSupport);
  const accepted = { accepted: true as const, serviceId: 1, reason: "Evaluar" };

  it("has to be accepted or declined", () => {
    expect(fields(input({ therapy: blocked }), context())).toEqual(["consultation"]);
  });

  it("stores the consultation service and reason when accepted", () => {
    const data = input({ therapy: blocked, consultation: accepted });
    expect(record(data, context({ consultationService }))).toMatchObject({
      serviceId: 1,
      reason: "Evaluar",
      therapyCheck: true,
      hasSupport: false,
      outcome: "prior_consultation",
    });
  });

  it("ends without contract and without a reason when declined", () => {
    const data = input({ therapy: blocked, consultation: { accepted: false } });
    expect(record(data, context())).toMatchObject({ serviceId: 10, reason: null, outcome: "no_contract" });
  });

  it.each([
    ["missing", null],
    ["inactive", { ...consultationService, active: false }],
    ["of another route", { ...consultationService, admissionRoute: "direct" as const }],
    ["for couples", { ...consultationService, participants: "couple" as const }],
  ])("rejects a consultation service that is %s", (_, chosen) => {
    const data = input({ therapy: blocked, consultation: accepted });
    expect(fields(data, context({ consultationService: chosen }))).toEqual(["consultation.serviceId"]);
  });
});

describe("requested service (RN-01, RN-16)", () => {
  it.each([
    ["missing", null],
    ["inactive", service({ active: false })],
  ])("rejects a service that is %s", (_, requested) => {
    expect(failure(input(), context({ service: requested }))).toMatchObject({
      error: "Ese servicio ya no está disponible. Actualiza la página.",
    });
  });

  it.each(["couple", "family"] as const)("rejects a %s service until phase 4", (participants) => {
    expect(failure(input(), context({ service: service({ participants }) }))).toMatchObject({
      error: "Disponible más adelante.",
    });
  });
});
