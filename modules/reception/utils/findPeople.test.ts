import { describe, expect, it } from "vitest";

import { findPeople } from "./findPeople";

describe("findPeople", () => {
  it("returns a patient with a different client", () => {
    const people = findPeople("patient-1");

    expect(people?.patient.fullName).toBe("Álvaro Ejemplo");
    expect(people?.client.fullName).toBe("Rosa Ejemplo");
  });

  it("returns a patient who is their own client", () => {
    const people = findPeople("patient-2");

    expect(people?.patient.fullName).toBe("José Prueba");
    expect(people?.client.fullName).toBe("José Prueba");
  });

  it("returns null for an unknown id", () => {
    expect(findPeople("patient-unknown")).toBeNull();
  });
});
