import { describe, expect, it, vi } from "vitest";

import { SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import { findPeople } from "./findPeople";

vi.mock("server-only", () => ({}));

describe("findPeople", () => {
  it("returns a patient with a different client", () => {
    const people = findPeople("patient-1", SAMPLE_PATIENTS, SAMPLE_CLIENTS);

    expect(people?.patient.fullName).toBe("Álvaro Ejemplo");
    expect(people?.client.fullName).toBe("Rosa Ejemplo");
  });

  it("returns a patient who is their own client", () => {
    const people = findPeople("patient-2", SAMPLE_PATIENTS, SAMPLE_CLIENTS);

    expect(people?.patient.fullName).toBe("José Prueba");
    expect(people?.client.fullName).toBe("José Prueba");
  });

  it("returns null for an unknown id", () => {
    expect(findPeople("patient-unknown", SAMPLE_PATIENTS, SAMPLE_CLIENTS)).toBeNull();
  });
});
