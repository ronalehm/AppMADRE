import { describe, expect, it } from "vitest";
import type { Client, Patient } from "../types/reception.types";
import { searchPatients } from "./searchPatients";

const clients: Client[] = [
  { id: "c1", fullName: "Rosa Ejemplo", phone: "000 000 001" },
  { id: "c2", fullName: "José Prueba", phone: "000 000 002" },
];

const patients: Patient[] = [
  { id: "p1", fullName: "Álvaro Ejemplo", docType: "DNI", docNumber: "00000001", clientId: "c1" },
  { id: "p2", fullName: "José Prueba", docType: "CE", docNumber: "000000102", clientId: "c2" },
];

const idsFor = (query: string) =>
  searchPatients(query, patients, clients).map(({ patient }) => patient.id);

describe("searchPatients", () => {
  it("matches part of a name and returns the paying client", () => {
    expect(searchPatients("lvar", patients, clients)).toEqual([
      { patient: patients[0], client: clients[0] },
    ]);
  });

  it("ignores accents in both directions", () => {
    expect(idsFor("alvaro")).toEqual(["p1"]);
    expect(idsFor("josé")).toEqual(["p2"]);
    expect(idsFor("Ejémplo")).toEqual(["p1"]);
  });

  it("ignores letter case", () => {
    expect(idsFor("JOSE PRUEBA")).toEqual(["p2"]);
  });

  it("matches a DNI number", () => {
    expect(idsFor("00000001")).toEqual(["p1"]);
  });

  it("matches a CE number", () => {
    expect(idsFor("000000102")).toEqual(["p2"]);
  });

  it("ignores surrounding spaces", () => {
    expect(idsFor("  alvaro ")).toEqual(["p1"]);
  });

  it("returns nothing for an empty or blank query", () => {
    expect(idsFor("")).toEqual([]);
    expect(idsFor("   ")).toEqual([]);
  });

  it("returns nothing when there is no match", () => {
    expect(idsFor("zzz")).toEqual([]);
  });

  it("does not match by the client name", () => {
    expect(idsFor("Rosa")).toEqual([]);
  });
});
