// @vitest-environment node
// All names, documents and schedules below are invented.
import { describe, expect, it } from "vitest";
import { applyReview, mapStatus, parseDate, parseTime, parseWorkbook, proposeName } from "./rules.mjs";

const BASE_HEADER = ["N°", "APELLIDOS Y NOMBRES", "DNI", "ESTADO", "CRONOGRAMA", "PAQUETE"];
const HEADER = ["FECHA", "HORA", "TERAPIA", "ESTADO", "TERAPEUTA", "OBSERVACIONES"];

const link = (sheet) => ({ value: "VER", link: `#'${sheet}'!A1` });
// The sheet of a patient is called like its N°.
const baseRow = (name, dni, status, sheet, pack = "8 SESIONES") => [sheet ?? 1, name, dni, status, sheet ? link(sheet) : null, pack];
const session = (date, time, status, therapist = "Lic. Prueba Uno", therapy = "Lenguaje", notes = null) => [
  date,
  time,
  therapy,
  status,
  therapist,
  notes,
];

function workbook(baseRows, sheets = {}) {
  return {
    sheets: [
      { name: "BASE ", hidden: false, rows: [["MATRIZ DE PRUEBA"], BASE_HEADER, ...baseRows] },
      ...Object.entries(sheets).map(([name, rows]) => ({ name, hidden: false, rows })),
    ],
  };
}

const onePatient = (...sessions) =>
  workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], {
    "Ficticio Alex": [["PAQUETE DE 8 SESIONES"], HEADER, ...sessions],
  });

const run = (extracted, review = {}, ids = []) => applyReview(parseWorkbook(extracted), review, ids);
const codes = (issues) => issues.map((issue) => issue.code);

describe("mapStatus (RN-07)", () => {
  it.each([
    ["ASISTIO", "attended"],
    [" asistió ", "attended"],
    ["Asitio", "attended"],
    ["INASISTENCIA", "missed"],
    ["FALTO", "missed"],
    ["FALTÓ", "missed"],
    ["reprogramado", "rescheduled"],
    ["Recuperó", "made_up"],
    ["ADELANTO", "advanced"],
    ["   ", "pending"],
    [null, "pending"],
  ])("maps %j to %s", (input, expected) => {
    expect(mapStatus(input)).toBe(expected);
  });

  it("returns null for an unknown value", () => {
    expect(mapStatus("CANCELADO")).toBeNull();
    expect(mapStatus("constructor")).toBeNull();
  });
});

describe("parseDate", () => {
  it("reads ISO and day-first dates", () => {
    expect(parseDate("2026-03-05T00:00:00")).toBe("2026-03-05");
    expect(parseDate(" 5/3/2026 ")).toBe("2026-03-05");
    expect(parseDate("05-03-26")).toBe("2026-03-05");
    expect(parseDate("05//01/2026")).toBe("2026-01-05");
  });

  it("returns null for impossible or incomplete dates", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("12/03")).toBeNull();
    expect(parseDate("pendiente")).toBeNull();
    expect(parseDate(45000)).toBeNull();
  });
});

describe("parseTime (RN-15)", () => {
  it.each([
    ["3:00 pm", "15:00"],
    ["9 a.m.", "09:00"],
    ["12:30 p. m.", "12:30"],
    ["12 am", "00:00"],
    ["4 de la tarde", "16:00"],
    ["12 m", "12:00"],
    ["15:30", "15:30"],
    ["3:00 - 4:00 pm", "15:00"],
    ["11:00 am a 1:00 pm", "11:00"],
    ["15 - 16 h", "15:00"],
    ["09:00:00", "09:00"],
    ["4;20PM", "16:20"],
    ["4::20 PM", "16:20"],
    ["4 : 20 PM", "16:20"],
    ["4:20P.M.", "16:20"],
    ["0420 P. M.", "16:20"],
    ["0420 - 0520 pm", "16:20"],
    ["1620", "16:20"],
  ])("reads %j as unambiguous %s", (input, startTime) => {
    expect(parseTime(input)).toEqual({ startTime, proposal: null });
  });

  it.each([
    ["3:00", "15:00"],
    ["9:30", "09:30"],
    ["12", "12:00"],
    ["4 - 5", "16:00"],
    ["11 - 12 pm", "11:00"],
    ["03:00:00", "15:00"],
    ["0420", "16:20"],
    ["4;20", "16:20"],
    ["0:500 P.M.", "17:00"],
    ["050:0 pm", "17:00"],
    ["1:030 a.m.", "10:30"],
    ["0:500", "17:00"],
  ])("does not guess %j and proposes %s", (input, proposal) => {
    expect(parseTime(input)).toEqual({ startTime: null, proposal });
  });

  it.each(["por coordinar", "25:00", "3:75 pm", "15:00 pm", "2560", "4:200 pm", "04200 pm", ""])("cannot read %j", (input) => {
    expect(parseTime(input)).toEqual({ startTime: null, proposal: null });
  });
});

describe("proposeName", () => {
  it.each([
    ["Ficticio Uno, Alex Beto", "Ficticio Uno", "Alex Beto"],
    ["FICTICIO INVENTADO ALEX BETO", "FICTICIO INVENTADO", "ALEX BETO"],
    ["Ficticio Inventado Alex", "Ficticio Inventado", "Alex"],
    ["De la Prueba Inventado Alex", "De la Prueba Inventado", "Alex"],
    ["Ficticio  Alex", "Ficticio", "Alex"],
    ["Ficticio", "Ficticio", ""],
  ])("splits %j", (full, lastNames, firstNames) => {
    expect(proposeName(full)).toEqual({ lastNames, firstNames });
  });
});

describe("parseWorkbook: BASE sheet (AC-01, RN-01)", () => {
  it("keeps only active rows with their linked sheet", () => {
    const parsed = parseWorkbook(
      workbook(
        [
          baseRow("Ficticio Uno, Alex", "00000001", " activo ", "Ficticio Alex"),
          baseRow("Inventado Dos, Beto", "00000002", "INACTIVO", "Inventado Beto"),
          baseRow("Supuesto Tres, Cata", "00000003", "ACTIVO", null),
          [null, null, null, null, null],
        ],
        { "Ficticio Alex": [], "Inventado Beto": [] },
      ),
    );

    expect(parsed.patients.map(({ row, sheet, docNumber }) => ({ row, sheet, docNumber }))).toEqual([
      { row: 3, sheet: "Ficticio Alex", docNumber: "00000001" },
      { row: 5, sheet: null, docNumber: "00000003" },
    ]);
    expect(parsed.errors).toEqual([]);
    expect(codes(parsed.warnings)).toEqual(["noPackages", "noSchedule"]);
  });

  it("reports a missing BASE sheet or header", () => {
    expect(codes(parseWorkbook({ sheets: [] }).errors)).toEqual(["baseNotFound"]);
    expect(codes(parseWorkbook({ sheets: [{ name: "BASE", rows: [["x"]] }] }).errors)).toEqual(["baseNotFound"]);
  });

  it("reports a link to a sheet that does not exist and a sheet used twice", () => {
    const { errors } = parseWorkbook(
      workbook(
        [
          baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex"),
          baseRow("Ficticio Dos, Beto", "00000002", "ACTIVO", "Ficticio Alex"),
          baseRow("Supuesto Tres, Cata", "00000003", "ACTIVO", "No existe"),
        ],
        { "Ficticio Alex": [] },
      ),
    );

    expect(errors).toEqual([
      { code: "duplicateSheet", row: 4 },
      { code: "sheetNotFound", row: 5 },
    ]);
  });

  describe("sheet of another person (AC-27, RN-23)", () => {
    const mismatch = (number, sheet, title) => {
      const row = baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", sheet);
      row[0] = number;
      const { errors, warnings } = parseWorkbook(workbook([row], { [sheet]: [[title], HEADER, [null, null, null, "ASISTIO"]] }));
      expect(codes(errors)).toEqual(["sessionOutsidePackage"]);
      return codes(warnings).includes("sheetNameMismatch");
    };

    it.each([
      [12, "12", null],
      [12, "12.", null],
      ["12.", " 12 ", null],
      [12, "15", "Paciente: ALEX FICTICIO UNO"],
    ])("accepts N° %j with the sheet %j and the title %j", (number, sheet, title) => {
      expect(mismatch(number, sheet, title)).toBe(false);
    });

    it.each([
      [12, "15", null],
      [12, "15", "INVENTADO DOS BETO"],
      [12, "15", "FICTICIO DOS BETO"],
      [null, "15", null],
    ])("lists N° %j with the sheet %j and the title %j", (number, sheet, title) => {
      expect(mismatch(number, sheet, title)).toBe(true);
    });
  });

  it("lists once each missing title of BASE and skips its comparison (AC-30, RN-26)", () => {
    const book = workbook(
      [
        baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "15"),
        baseRow("Inventado Dos, Beto", "00000002", "ACTIVO", "16"),
      ],
      { 15: [["POR SESIÓN"], HEADER], 16: [["POR SESIÓN"], HEADER] },
    );
    book.sheets[0].rows[1] = [null, "APELLIDOS Y NOMBRES", "DNI", "ESTADO", "CRONOGRAMA", null];
    const { errors, warnings } = run(book);

    expect(errors).toEqual([]);
    expect(warnings).toEqual([
      { code: "baseColumnMissing", value: "N°" },
      { code: "baseColumnMissing", value: "PAQUETE" },
    ]);
  });

  describe("sheets without link (AC-30, RN-26)", () => {
    const rows = (title) => [[title], HEADER, session("05/01/2026", "3:00 pm", "ASISTIO")];
    const unlinked = (sheets, hidden = false) => {
      const book = workbook(
        [
          baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "15"),
          baseRow("Ficticio Uno, Beto", "00000002", "ACTIVO", null),
          baseRow("Supuesto Tres, Cata", "00000003", "INACTIVO", "16"),
        ],
        { 15: [TITLE, HEADER], 16: [TITLE, ...rows(null)], ...sheets },
      );
      for (const sheet of book.sheets.slice(3)) sheet.hidden = hidden;
      const parsed = parseWorkbook(book);
      expect(parsed.errors).toEqual([]);
      expect(parsed.patients.flatMap((patient) => patient.packages.flatMap((pack) => pack.sessions))).toEqual([]);
      return parsed.warnings.filter(({ code }) => code === "unlinkedSheet");
    };

    it("lists a hidden sheet with sessions, with the active patient its title names, and does not import it", () => {
      expect(unlinked({ 20: [["FICTICIO UNO BETO"], ...rows("PAQUETE DE 8 SESIONES")] }, true)).toEqual([
        { code: "unlinkedSheet", sheet: "20", position: 4, hidden: true, row: 4 },
      ]);
    });

    it.each(["FICTICIO DOS CATA", "SUPUESTO TRES CATA", "FICTICIO UNO"])("gives no patient for the title %j", (title) => {
      expect(unlinked({ 20: rows(title) })).toEqual([{ code: "unlinkedSheet", sheet: "20", position: 4, hidden: false }]);
    });

    it.each([
      ["a title but no header", [TITLE, realRow(1)]],
      ["neither title nor header", [realRow(1)]],
      ["no header, in another column order", [session("05/01/2026", "3:00 pm", "ASISTIO")]],
      ["ASIST. as title", [TITLE, realHeader({ 5: "ASIST." }), realRow(1)]],
      ["ASIST. as title and nothing in it", [TITLE, realHeader({ 5: "ASIST." }), realRow(1, { 5: null })]],
      ["FECHAS as title", [TITLE, realHeader({ 1: "FECHAS" }), realRow(1)]],
    ])("lists, without blocking, a sheet whose sessions cannot be read: %s", (_, rows) => {
      expect(unlinked({ 20: rows })).toEqual([{ code: "unlinkedSheet", sheet: "20", position: 4, hidden: false }]);
    });

    it.each([
      ["prices", [["PAQUETE DE 8 SESIONES", 400], ["PAQUETE DE 4 SESIONES", 200]]],
      ["prices with other text", [["PAQUETE DE 8 SESIONES", 400], [1, "Incluye evaluación", 200]]],
      ["an empty schedule", [TITLE, REAL_HEADER, only(1, "Inventado Beto")]],
    ])("ignores a sheet without sessions: %s", (_, rows) => {
      expect(unlinked({ PRECIOS: rows })).toEqual([]);
    });
  });
});

describe("parseWorkbook: schedule sheet (AC-02, RN-06 to RN-08)", () => {
  it("returns one package per block, with its sessions and states", () => {
    const parsed = parseWorkbook(
      workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], {
        "Ficticio Alex": [
          ["CRONOGRAMA - PAQUETE DE 4 SESIONES (2 VECES POR SEMANA)"],
          HEADER,
          session("2026-01-05T00:00:00", "3:00 pm", "ASISTIO", "  Lic.  Prueba Uno ", " terapia de  lenguaje ", " llegó tarde "),
          session("2026-01-07T00:00:00", "3:00 pm", "FALTÓ"),
          [null, null, null, null, null, null],
          ["Por sesión"],
          HEADER,
          session("12/01/2026", "3:00 pm", "ADELANTO", null, null),
          session(null, "3:00 pm", null),
        ],
      }),
    );
    const [first, second] = parsed.patients[0].packages;

    expect(parsed.errors).toEqual([]);
    expect(first).toMatchObject({
      billing: "package",
      totalSessions: 4,
      frequencyPerWeek: 2,
      source: "Ficticio Alex#1",
    });
    expect(first.sessions.map((s) => s.status)).toEqual(["attended", "missed"]);
    expect(first.sessions[0]).toEqual({
      position: 1,
      sheetRow: 3,
      sessionDate: "2026-01-05",
      timeText: "3:00 pm",
      therapy: "TERAPIA DE LENGUAJE",
      status: "attended",
      therapist: "Lic. Prueba Uno",
      notes: "llegó tarde",
    });
    expect(second).toMatchObject({
      billing: "per_session",
      totalSessions: null,
      frequencyPerWeek: null,
      source: "Ficticio Alex#2",
    });
    expect(second.sessions.map((s) => [s.position, s.status])).toEqual([
      [1, "advanced"],
      [2, "pending"],
    ]);
    expect(second.sessions[0]).toMatchObject({ sessionDate: "2026-01-12", therapist: null, therapy: null });
    expect(parsed.therapists).toEqual(["Lic. Prueba Uno"]);
  });

  it("locates columns by their titles, in any order", () => {
    const parsed = parseWorkbook(
      workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], {
        "Ficticio Alex": [
          ["N°", "Asistencia", "Fecha", "Psicóloga"],
          ["PAQUETE DE 8 SESIONES"],
          [1, "Asistió", "05/01/2026", "Lic. Prueba Dos"],
          [2, null, null, null],
        ],
      }),
    );

    expect(parsed.patients[0].packages[0].sessions).toEqual([
      expect.objectContaining({ status: "attended", sessionDate: "2026-01-05", therapist: "Lic. Prueba Dos" }),
      expect.objectContaining({ position: 2, status: "pending", sessionDate: null, therapist: null }),
    ]);
  });

  it("does not split a block because of a note that mentions a package", () => {
    const parsed = parseWorkbook(
      onePatient(session("05/01/2026", "3:00 pm", "ASISTIO", undefined, undefined, "Renueva PAQUETE DE 8 SESIONES")),
    );

    expect(parsed.patients[0].packages).toHaveLength(1);
    expect(parsed.patients[0].packages[0].sessions).toHaveLength(1);
  });

  it("lists impossible dates (left empty) and dates out of order", () => {
    const parsed = parseWorkbook(
      onePatient(
        session("10/01/2026", "3:00 pm", "ASISTIO"),
        session("31/02/2026", "3:00 pm", "ASISTIO"),
        session("05/01/2026", "3:00 pm", "ASISTIO"),
      ),
    );

    expect(parsed.patients[0].packages[0].sessions[1].sessionDate).toBeNull();
    expect(parsed.warnings).toEqual([
      { code: "invalidDate", row: 3, sheetRow: 4, value: "31/02/2026" },
      { code: "dateOutOfOrder", row: 3, sheetRow: 5, value: "05/01/2026" },
    ]);
    expect(parsed.errors).toEqual([]);
  });

  it("blocks sessions under a block without the date or status column", () => {
    const parsed = parseWorkbook(
      workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], {
        "Ficticio Alex": [["PAQUETE DE 8 SESIONES"], ["FECHA", "HORA"], ["05/01/2026", "3 pm"]],
      }),
    );

    expect(codes(parsed.errors)).toEqual(["missingHeader"]);
  });

  it("blocks session rows that belong to no block", () => {
    const parsed = parseWorkbook(
      workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], {
        "Ficticio Alex": [HEADER, session("05/01/2026", "3:00 pm", "ASISTIO")],
      }),
    );

    expect(codes(parsed.errors)).toEqual(["sessionOutsidePackage"]);
    expect(codes(parsed.warnings)).toEqual(["noPackages"]);
  });

  it("lists an unknown status as a blocking error (AC-03)", () => {
    const { errors, warnings } = run(onePatient(session("05/01/2026", "3:00 pm", "CANCELADO")));

    expect(errors).toEqual([{ code: "unknownStatus", row: 3, sheetRow: 3, value: "CANCELADO" }]);
    expect(warnings).toEqual([]);
  });
});

// The real layout: A to H are the session, I to L the payments.
const REAL_HEADER = [
  "SESIÓN", "FECHA", "DIA", "HORA", "TIPO DE TERAPIA", "ASISTENCIA", "NOTAS", "TERAPEUTA", "PAGOS", "MEDIO", "FECHA", null,
];
const realHeader = (changes) => Object.assign([...REAL_HEADER], changes);
const realRow = (number, changes = {}) =>
  Object.assign([number, "05/01/2026", "LUNES", "3:00 pm", "Lenguaje", "ASISTIO", "Nota", "Lic. Prueba Uno"], changes);
const numbered = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => realRow(from + i));
const only = (column, value) => Object.assign(Array(12).fill(null), { [column]: value });

function readRows(...rows) {
  const parsed = parseWorkbook(
    workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex")], { "Ficticio Alex": rows }),
  );
  return { ...parsed, patient: parsed.patients[0], packages: parsed.patients[0].packages };
}
const TITLE = ["PAQUETE DE 8 SESIONES"];
const summary = (packages) => packages.map((pack) => [pack.billing, pack.totalSessions, pack.sessions.length]);

describe("parseWorkbook: blocks without title (AC-19, RN-18)", () => {
  it("opens a package when the numbering restarts at 1 under a repeated header, proposing its highest number", () => {
    const { packages, errors, warnings } = readRows(TITLE, REAL_HEADER, ...numbered(1, 8), REAL_HEADER, ...numbered(1, 8));

    expect(summary(packages)).toEqual([["package", 8, 8], [null, null, 8]]);
    expect(packages[1]).toMatchObject({ proposedTotal: 8, frequencyPerWeek: null, source: "Ficticio Alex#2" });
    expect(packages[0]).not.toHaveProperty("proposedTotal");
    expect([errors, warnings]).toEqual([[], []]);
  });

  it("opens the first package of a sheet without any title", () => {
    const { packages, errors } = readRows(["FICTICIO UNO ALEX"], REAL_HEADER, ...numbered(1, 3));

    expect(packages).toMatchObject([{ billing: null, proposedTotal: 3, source: "Ficticio Alex#1" }]);
    expect(errors).toEqual([]);
  });

  it("keeps the package when the numbering continues, also in the proposed total", () => {
    const titled = readRows(TITLE, REAL_HEADER, ...numbered(1, 8), REAL_HEADER, ...numbered(9, 10));
    const untitled = readRows(REAL_HEADER, ...numbered(1, 8), REAL_HEADER, ...numbered(9, 10));

    expect(summary(titled.packages)).toEqual([["package", 8, 10]]);
    expect(untitled.packages).toMatchObject([{ proposedTotal: 10 }]);
    expect(codes([...titled.warnings, ...untitled.warnings])).toEqual([]);
  });

  it("lets a title win, before or after the header", () => {
    const { packages, warnings } = readRows(
      TITLE, REAL_HEADER, ...numbered(1, 2), REAL_HEADER, ["POR SESIÓN"], ...numbered(1, 3), TITLE, REAL_HEADER, ...numbered(1, 1),
    );

    expect(summary(packages)).toEqual([["package", 8, 2], ["per_session", null, 3], ["package", 8, 1]]);
    expect(warnings).toEqual([]);
  });

  it("puts the unnumbered rows above the first number in the new package", () => {
    const { packages } = readRows(TITLE, REAL_HEADER, ...numbered(1, 2), REAL_HEADER, realRow(null), ...numbered(1, 2));

    expect(packages.map((pack) => pack.sessions.length)).toEqual([2, 3]);
  });

  it.each([
    ["restarts without a header", [...numbered(1, 3), ...numbered(1, 2)], 6],
    ["skips under a repeated header", [...numbered(1, 3), REAL_HEADER, ...numbered(6, 7)], 7],
    ["is missing under a repeated header", [...numbered(1, 3), REAL_HEADER, realRow(null)], 7],
  ])("lists the numbering once and opens nothing when it %s", (_, rows, sheetRow) => {
    const { packages, errors, warnings } = readRows(TITLE, REAL_HEADER, ...rows);

    expect(packages).toHaveLength(1);
    expect(warnings).toEqual([{ code: "numberingUnexpected", row: 3, sheetRow }]);
    expect(errors).toEqual([]);
  });
});

describe("parseWorkbook: titles (AC-21, RN-19)", () => {
  it('opens a package with "8 SESIONES" only in column A', () => {
    const inA = readRows(["8 SESIONES"], REAL_HEADER, realRow(1), ["4 sesiones - 2 por semana"], realRow(1));
    const inC = readRows(TITLE, REAL_HEADER, realRow(1), only(2, "8 SESIONES"), realRow(2));

    expect(summary(inA.packages)).toEqual([["package", 8, 1], ["package", 4, 1]]);
    expect(inA.packages[1].frequencyPerWeek).toBe(2);
    expect(summary(inC.packages)).toEqual([["package", 8, 2]]);
  });

  it.each([
    ["2 POR SEMANA", 2],
    ["2 VECES POR SEMANA", 2],
    ["3 X SEMANA", 3],
    ["2 SEMANAS", null],
  ])("reads the frequency of %j as %j", (text, frequency) => {
    expect(readRows([...TITLE, text], REAL_HEADER).packages[0].frequencyPerWeek).toBe(frequency);
  });

  it("looks for no title or frequency from column I on", () => {
    const { packages } = readRows(
      Object.assign(only(0, "8 SESIONES"), { 8: "2 POR SEMANA" }),
      REAL_HEADER,
      realRow(1, { 8: "PAQUETE DE 4 SESIONES" }),
      only(8, "POR SESIÓN"),
    );

    expect(packages).toMatchObject([{ totalSessions: 8, frequencyPerWeek: null, sessions: [{ position: 1 }] }]);
  });
});

describe("parseWorkbook: columns A to H (AC-22, AC-23, RN-20)", () => {
  const expected = {
    position: 1,
    sheetRow: 3,
    sessionDate: "2026-01-05",
    timeText: "3:00 pm",
    therapy: "LENGUAJE",
    status: "attended",
    therapist: "Lic. Prueba Uno",
    notes: "Nota",
  };

  it("reads the real header, keeping the payments and DIA out of the sessions", () => {
    const { patient, packages, errors, warnings } = readRows(
      TITLE,
      REAL_HEADER,
      realRow(1, { 8: 120, 9: "YAPE", 10: "28/02/2026", 11: "pagado" }),
    );

    expect(packages[0].sessions).toEqual([expected]);
    expect(patient.days).toEqual({ 3: "LUNES" });
    expect([errors, warnings]).toEqual([[], []]);
  });

  it.each([
    ["D", { 3: null }],
    ["F", { 5: " " }],
    ["H", { 7: null }],
    ["H", { 7: "#REF!" }],
    ["H", { 7: "#N/A" }],
    ["B", { 1: "#NAME?" }],
  ])("deduces column %s from its position when its title is %j", (column, title) => {
    const { packages, errors, warnings } = readRows(TITLE, realHeader(title), realRow(1));

    expect(packages[0].sessions).toEqual([expected]);
    expect(errors).toEqual([]);
    expect(warnings).toEqual([{ code: "columnInferred", row: 3, sheet: "Ficticio Alex", sheetRow: 2, column }]);
  });

  it("deduces several empty titles of one header", () => {
    const { packages, warnings } = readRows(TITLE, realHeader({ 3: null, 5: null, 7: null }), realRow(1));

    expect(packages[0].sessions).toEqual([expected]);
    expect(warnings.map((warning) => warning.column)).toEqual(["D", "F", "H"]);
  });

  it.each(["LUNES", "3:00 pm", "ASISTIO", 7, "2026-01-05"])("never blocks DIA without title (%j)", (day) => {
    const { patient, packages, errors, warnings } = readRows(TITLE, realHeader({ 2: null }), realRow(1, { 2: day }));

    expect(packages[0].sessions).toEqual([expected]);
    expect(patient.days).toEqual({ 3: day });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([expect.objectContaining({ code: "columnInferred", column: "C" })]);
  });

  it.each([
    ["D", "text in the time column", { 3: null }, { 3: "por definir" }],
    ["F", "an unknown status", { 5: null }, { 5: "Lic. Prueba Uno" }],
    ["H", "a status in the therapist column", { 7: null }, { 7: "ASISTIO" }],
    ["H", "a time in the therapist column", { 7: null }, { 7: "3:00 pm" }],
    ["G", "a date in the notes column", { 6: null }, { 6: "05/01/2026" }],
    ["H", "another column out of place", { 7: null, 3: "NOTAS", 6: "HORA" }, {}],
    ["E", "an unknown title with data", { 4: "OTRA" }, {}],
    ["G", "a repeated title with data", { 6: "FECHA" }, {}],
  ])("blocks column %s with %s", (column, _, title, cells) => {
    const { errors } = readRows(TITLE, realHeader(title), realRow(1), realRow(2, cells));

    expect(errors).toEqual([{ code: "unknownColumn", row: 3, sheet: "Ficticio Alex", sheetRow: 2, column }]);
  });

  it("does not deduce an empty title next to an unknown one", () => {
    const { errors } = readRows(TITLE, realHeader({ 4: "OTRA", 7: null }), realRow(1, { 4: null }));

    expect(errors).toEqual([expect.objectContaining({ code: "unknownColumn", column: "H" })]);
  });

  it("ignores an unknown or empty title without data", () => {
    const { errors, warnings } = readRows(TITLE, realHeader({ 6: "OTRA", 7: null }), realRow(1, { 6: null, 7: null }));

    expect([errors, warnings]).toEqual([[], []]);
  });

  it("blocks the rows under an unusable header even if a good one follows", () => {
    const { errors } = readRows(TITLE, ["FECHA", "HORA"], ["05/01/2026", "3 pm"], REAL_HEADER, realRow(1));

    expect(errors).toEqual([{ code: "missingHeader", row: 3, sheetRow: 3 }]);
  });
});

describe("parseWorkbook: which rows are sessions (AC-24, RN-21)", () => {
  it.each([0, 1, 2, 3, 4, 6, 7])("creates no session from a row with only a name in column %i", (column) => {
    const { patient, packages, errors } = readRows(TITLE, REAL_HEADER, realRow(1), only(column, "Inventado Beto"));

    expect(packages[0].sessions).toHaveLength(1);
    expect(patient.sheetRows.withoutSession).toEqual([4]);
    expect(errors).toEqual([]);
  });

  it.each([
    ["number", 0, 2],
    ["date", 1, "07/01/2026"],
    ["time", 3, "3:00 pm"],
    ["status", 5, "FALTO"],
  ])("creates a session from only its %s", (_, column, value) => {
    expect(readRows(TITLE, REAL_HEADER, realRow(1), only(column, value)).packages[0].sessions).toHaveLength(2);
  });

  it("leaves a row with only the number pending and without date", () => {
    const { packages } = readRows(TITLE, REAL_HEADER, only(0, 1));

    expect(packages[0].sessions).toEqual([
      { position: 1, sheetRow: 3, sessionDate: null, timeText: null, therapy: null, status: "pending", therapist: null, notes: null },
    ]);
  });

  it.each([0, -1, 1.5])("does not take %j as a session number", (value) => {
    expect(readRows(TITLE, REAL_HEADER, only(0, value)).packages[0].sessions).toEqual([]);
  });

  it("only counts the rows with data from column I on", () => {
    const { patient, packages, errors } = readRows(
      only(10, "28/02/2026"), REAL_HEADER, only(8, 120), TITLE, only(10, "28/02/2026"), realRow(1),
    );
    const withoutHeader = readRows(TITLE, only(10, "28/02/2026"));

    expect(packages[0].sessions).toHaveLength(1);
    expect(patient.sheetRows.paymentsOnly).toEqual([1, 3, 5]);
    expect([errors, withoutHeader.errors]).toEqual([[], []]);
  });

  it("assigns every row with data to one group", () => {
    const { patient } = readRows(["FICTICIO UNO ALEX"], TITLE, [null], REAL_HEADER, realRow(1), only(8, 120), only(2, "MARTES"));

    expect(patient.sheetRows).toEqual({ titles: [2], headers: [4], sessions: [5], withoutSession: [1, 7], paymentsOnly: [6] });
  });
});

describe("parseWorkbook: title text next to session data (AC-24, RN-19 to RN-21)", () => {
  const listed = (sheetRow) => ({ code: "titleWithSessionData", row: 3, sheetRow });

  it("reads a session whose therapy says POR SESIÓN", () => {
    const { packages, errors, warnings } = readRows(TITLE, REAL_HEADER, realRow(1), realRow(2, { 4: "POR SESIÓN" }), realRow(3));

    expect(summary(packages)).toEqual([["package", 8, 3]]);
    expect(packages[0].sessions[1]).toMatchObject({ sheetRow: 4, therapy: "POR SESIÓN", status: "attended" });
    expect([errors, warnings]).toEqual([[], []]);
  });

  it("reads a block whose rows all say POR SESION", () => {
    const { packages, errors } = readRows(
      ["POR SESIÓN"], REAL_HEADER, ...[1, 2, 3].map((number) => realRow(number, { 4: "POR SESION" })),
    );

    expect(summary(packages)).toEqual([["per_session", null, 3]]);
    expect(errors).toEqual([]);
  });

  it("reads and lists the sessions that say POR SESION instead of their number", () => {
    const { packages, warnings } = readRows(["POR SESIÓN"], REAL_HEADER, realRow("POR SESION"), realRow("POR SESION"));

    expect(summary(packages)).toEqual([["per_session", null, 2]]);
    expect(warnings).toEqual([listed(3), listed(4)]);
  });

  it("blocks an unknown notes title instead of opening a package from the note", () => {
    const { packages, errors } = readRows(
      TITLE, realHeader({ 6: "NOTA" }), realRow(1, { 6: null }), realRow(2, { 6: "PAQUETE DE 8 SESIONES PAGADO" }),
    );

    expect(packages).toHaveLength(1);
    expect(errors).toEqual([{ code: "unknownColumn", row: 3, sheet: "Ficticio Alex", sheetRow: 2, column: "G" }]);
  });

  it.each([
    ["number", { 0: 2 }],
    ["date", { 1: "07/01/2026" }],
    ["time", { 3: "3:00 pm" }],
    ["status", { 5: "FALTO" }],
  ])("reads a session with title text and only its %s", (_, cells) => {
    const { packages } = readRows(TITLE, REAL_HEADER, realRow(1), Object.assign(only(4, "POR SESIÓN"), cells));

    expect(summary(packages)).toEqual([["package", 8, 2]]);
  });

  it.each([
    ["beside it", ["PAQUETE DE 4 SESIONES", "12/01/2026"]],
    ["in another column", only(2, "PAQUETE DE 4 SESIONES").with(5, "12/01/2026")],
    ["and the frequency", ["PAQUETE DE 4 SESIONES", "12/01/2026", null, "2 VECES POR SEMANA"]],
  ])("keeps a title with a date %s, listing its row", (_, title) => {
    const { packages, errors, warnings } = readRows(TITLE, REAL_HEADER, realRow(1), title, REAL_HEADER, realRow(1));

    expect(summary(packages)).toEqual([["package", 8, 1], ["package", 4, 1]]);
    expect(errors).toEqual([]);
    expect(warnings).toEqual([listed(4)]);
  });

  it("keeps the first title of the sheet with a date", () => {
    const { packages, errors } = readRows([...TITLE, "05/01/2026"], REAL_HEADER, realRow(1));

    expect(summary(packages)).toEqual([["package", 8, 1]]);
    expect(errors).toEqual([]);
  });

  it("does not list a title with only its frequency", () => {
    const { warnings } = readRows(TITLE, REAL_HEADER, realRow(1), [...TITLE, null, null, "2 VECES POR SEMANA"], realRow(1));

    expect(warnings).toEqual([]);
  });

  it("does not take the sessions of a block without header as titles", () => {
    const { packages, errors } = readRows(TITLE, realRow(1, { 4: "POR SESION" }), realRow(2, { 4: "POR SESION" }));

    expect(packages).toHaveLength(1);
    expect(errors).toEqual([{ code: "missingHeader", row: 3, sheetRow: 2 }]);
  });
});

describe("types accepted under an empty title (RN-20, RN-22)", () => {
  it.each([
    ["D", 3, "4;20PM"],
    ["D", 3, "0420 P. M."],
    ["D", 3, "0:500 P.M."],
    ["B", 1, "05//01/2026"],
    ["B", 1, "2016-01-05"],
  ])("deduces column %s with the badly written %s", (column, index, value) => {
    const { errors, warnings } = readRows(TITLE, realHeader({ [index]: null }), realRow(1, { [index]: value }));

    expect(errors).toEqual([]);
    expect(warnings).toEqual([expect.objectContaining({ code: "columnInferred", column })]);
  });

  it.each(["4;20PM", "0420 P. M.", "05//01/2026"])("blocks an untitled therapist column with %j", (value) => {
    const { errors } = readRows(TITLE, realHeader({ 7: null }), realRow(1, { 7: value }));

    expect(errors).toEqual([expect.objectContaining({ code: "unknownColumn", column: "H" })]);
  });
});

const reviewRows = (...rows) => {
  const parsed = readRows(TITLE, REAL_HEADER, ...rows);
  const result = applyReview(parsed, {}, []);
  return { ...result, dateProposals: parsed.dateProposals, sessions: result.patients[0].packages[0].sessions };
};
const dated = (date, day) => realRow(null, { 1: date, 2: day });

describe("dates of 2016 (AC-26, RN-22)", () => {
  it("proposes 2026, leaving the date empty and listed until it is confirmed", () => {
    const { dateProposals, sessions, warnings, errors } = reviewRows(
      dated("05/01/2026", "LUNES"),
      dated("2016-01-07T00:00:00", "miércoles"),
      dated("09/01/2026", "VIERNES"),
    );

    expect(dateProposals).toEqual({ "Ficticio Alex!4": "2026-01-07" });
    expect(sessions.map((s) => s.sessionDate)).toEqual(["2026-01-05", null, "2026-01-09"]);
    expect(warnings).toEqual([{ code: "suspectYear", row: 3, sheetRow: 4 }]);
    expect(errors).toEqual([]);
  });

  it.each([
    ["DIA is empty", "07/01/2016", null],
    ["DIA is another day", "07/01/2016", "JUEVES"],
    ["DIA is calculated from the date", "07/01/2016", "2016-01-07"],
    ["it falls before the previous date", "02/01/2016", "VIERNES"],
    ["it falls after the next date", "12/01/2016", "LUNES"],
    ["it does not exist in 2026", "29/02/2016", "LUNES"],
  ])("proposes nothing when %s", (_, date, day) => {
    const { dateProposals, sessions, warnings } = reviewRows(
      dated("05/01/2026", "LUNES"),
      dated(date, day),
      dated("09/01/2026", "VIERNES"),
    );

    expect(dateProposals).toEqual({ "Ficticio Alex!4": null });
    expect(sessions[1].sessionDate).toBeNull();
    expect(codes(warnings)).toEqual(["suspectYear"]);
  });

  it("orders consecutive proposals and compares only inside the package", () => {
    const { dateProposals } = readRows(
      TITLE, REAL_HEADER, dated("20/01/2026", "MARTES"), TITLE, dated("07/01/2016", "MIE"), dated("05/01/2016", "LUN"),
    );

    expect(dateProposals).toEqual({ "Ficticio Alex!5": "2026-01-07", "Ficticio Alex!6": null });
  });
});

describe("contrast with DIA (AC-26, RN-22)", () => {
  it.each(["LUNES", " lun. ", "2026-01-12", null])("accepts %j for a Monday", (day) => {
    expect(reviewRows(dated("05/01/2026", day)).warnings).toEqual([]);
  });

  it.each(["MARTES", "xx", 7, "2026-01-06"])("lists %j for a Monday, keeping the date and without blocking", (day) => {
    const { sessions, warnings, errors } = reviewRows(dated("05/01/2026", day));

    expect(sessions[0].sessionDate).toBe("2026-01-05");
    expect(warnings).toEqual([{ code: "weekdayMismatch", row: 3, sheetRow: 3, value: day }]);
    expect(errors).toEqual([]);
  });

  it("reads the accented days and ignores a session without date", () => {
    expect(reviewRows(dated("07/01/2026", "Miércoles"), dated("10/01/2026", "SÁBADO"), dated(null, "LUNES")).warnings).toEqual([]);
  });
});

describe("applyReview: reconciliation (AC-24, AC-28, AC-32, RN-24)", () => {
  const pending = (number, date) => only(0, number).with(1, date);

  it("splits every row with data and describes the packages", () => {
    const { patients, reconciliation, errors } = applyReview(
      readRows(
        ["FICTICIO UNO ALEX"], TITLE, [null, " "], REAL_HEADER, realRow(1), pending(2, null), only(8, 120), only(2, "MARTES"),
        ["POR SESIÓN"], pending(1, "05/01/2026"),
      ),
      {},
      [],
    );

    expect(patients).toHaveLength(1);
    expect(errors).toEqual([]);
    expect(reconciliation).toEqual([
      {
        row: 3,
        rowsWithData: 9,
        titles: 2,
        headers: 1,
        sessions: 3,
        withoutSession: [1, 8],
        paymentsOnly: 1,
        packages: [
          { block: 1, sessions: 2, inCourse: true, pendingWithoutDate: 1 },
          { block: 2, sessions: 1, inCourse: true, pendingWithoutDate: 0 },
        ],
      },
    ]);
  });

  it("takes only the last package as in course when nothing is pending", () => {
    const { reconciliation } = applyReview(readRows(TITLE, REAL_HEADER, realRow(1), TITLE, realRow(1)), {}, []);

    expect(reconciliation[0].packages.map((pack) => pack.inCourse)).toEqual([false, true]);
  });

  it("does not take the last package as in course when only an earlier one is pending", () => {
    const { reconciliation } = applyReview(readRows(TITLE, REAL_HEADER, pending(1, null), TITLE, realRow(1)), {}, []);

    expect(reconciliation[0].packages.map((pack) => pack.inCourse)).toEqual([true, false]);
  });

  it("describes a patient without sheet as empty", () => {
    const { reconciliation, errors } = run(workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", null)]));

    expect(reconciliation).toEqual([
      { row: 3, rowsWithData: 0, titles: 0, headers: 0, sessions: 0, withoutSession: [], paymentsOnly: 0, packages: [] },
    ]);
    expect(errors).toEqual([]);
  });

  it.each([
    ["a row left out", (patient) => patient.sheetRows.withoutSession.pop()],
    ["a session lost", (patient) => patient.packages[0].sessions.pop()],
  ])("blocks a split with %s", (_, tamper) => {
    const parsed = readRows(TITLE, REAL_HEADER, realRow(1), only(2, "MARTES"));
    tamper(parsed.patient);

    expect(applyReview(parsed, {}, []).errors).toEqual([{ code: "unreconciled", row: 3 }]);
  });
});

describe("applyReview: PAQUETE of BASE (AC-30, RN-26)", () => {
  const compare = (basePackage, ...rows) => {
    const { errors, warnings } = run(
      workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "15", basePackage)], { 15: rows }),
    );
    expect(errors).toEqual([]);
    return warnings;
  };
  const eight = [TITLE, REAL_HEADER, only(0, 1)];
  const perSession = [["POR SESIÓN"], REAL_HEADER, only(0, 1)];

  it.each([
    ["8 SESIONES", eight],
    [" 8  sesiones ", eight],
    ["POR SESION", perSession],
    ["Por sesión", [...eight, ...perSession]],
    ["8 SESIONES", [...eight, ...perSession]],
  ])("accepts %j when a package in course matches", (basePackage, rows) => {
    expect(compare(basePackage, ...rows)).toEqual([]);
  });

  it.each([
    ["4 SESIONES", eight],
    ["POR SESION", eight],
    ["8 SESIONES", perSession],
    [null, eight],
    ["8", eight],
    ["8 SESIONES", [TITLE, REAL_HEADER, realRow(1), ...perSession]],
  ])("lists %j without blocking when none does", (basePackage, rows) => {
    expect(compare(basePackage, ...rows)).toEqual([{ code: "basePackageMismatch", row: 3, value: basePackage ?? "" }]);
  });
});

describe("applyReview: packages without title (AC-20, RN-18)", () => {
  const SOURCE = "15#2";
  const book = workbook([baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "15", "3 SESIONES")], {
    15: [TITLE, REAL_HEADER, realRow(1), REAL_HEADER, only(0, 1), only(0, 2), only(0, 3)],
  });
  const review = (entry) => run(book, { confirmed: true, packages: { [SOURCE]: { proposedTotal: 3, ...entry } } });

  it.each([
    ["without review", {}],
    ["with another block confirmed", { packages: { "15#1": { billing: "package", totalSessions: 3 } } }],
    ["with an empty entry", { packages: { [SOURCE]: null } }],
  ])("blocks it %s", (_, value) => {
    const { errors, patients } = run(book, value);

    expect(errors).toEqual([{ code: "packageUnconfirmed", row: 3, block: 2 }]);
    expect(patients[0].packages.map((pack) => pack.totalSessions)).toEqual([8, null]);
  });

  it.each([
    [null, null],
    [null, 3],
    ["package", null],
    ["package", 0],
    ["package", 2.5],
    ["package", "3"],
    ["per_session", 3],
    ["otro", 3],
  ])("does not take billing %j with total %j as confirmed", (billing, totalSessions) => {
    const { errors, patients } = review({ billing, totalSessions });

    expect(codes(errors)).toEqual(["packageUnconfirmed"]);
    expect(patients[0].packages[1]).toMatchObject({ billing: null, totalSessions: null });
  });

  it.each([
    ["package", 3, []],
    ["package", 2, ["packageExceeded", "basePackageMismatch"]],
    ["per_session", null, ["basePackageMismatch"]],
  ])("applies billing %j with total %j before the checks", (billing, totalSessions, warnings) => {
    const result = review({ billing, totalSessions });

    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(warnings);
    expect(result.patients[0].packages[1]).toMatchObject({ billing, totalSessions });
  });

  it("does not change a block with title", () => {
    const { patients } = run(book, { packages: { "15#1": { billing: "per_session", totalSessions: null } } });

    expect(patients[0].packages[0]).toMatchObject({ billing: "package", totalSessions: 8 });
  });
});

describe("applyReview: dates of 2016 (AC-26, RN-22)", () => {
  const KEY = "Ficticio Alex!3";
  const parsed = readRows(TITLE, REAL_HEADER, dated("07/01/2016", "MIÉRCOLES"), dated("09/01/2026", "VIERNES"));
  const review = (dates) => {
    const { patients, errors, warnings } = applyReview(parsed, { dates }, []);
    expect(errors).toEqual([]);
    return { date: patients[0].packages[0].sessions[0].sessionDate, warnings };
  };

  it("stores the confirmed proposal", () => {
    expect(review(parsed.dateProposals)).toEqual({ date: "2026-01-07", warnings: [] });
  });

  it.each([[null], [""], ["07/01/2026"], ["2026-02-30"], [20260107]])("leaves %j without date and lists it", (value) => {
    expect(review({ [KEY]: value })).toEqual({ date: null, warnings: [{ code: "suspectYear", row: 3, sheetRow: 3 }] });
  });

  it.each(["2016-01-07", "2026-01-08"])("contrasts the written date %s with DIA, keeping it", (value) => {
    expect(review({ [KEY]: value })).toEqual({
      date: value,
      warnings: [{ code: "weekdayMismatch", row: 3, sheetRow: 3, value: "MIÉRCOLES" }],
    });
  });

  it("does not replace a date that was not in doubt", () => {
    const { patients } = applyReview(parsed, { dates: { "Ficticio Alex!4": "2026-01-10" } }, []);

    expect(patients[0].packages[0].sessions[1].sessionDate).toBe("2026-01-09");
  });
});

describe("applyReview: people (RN-03)", () => {
  const extracted = workbook([baseRow("Ficticio Uno Alex", "1234567", "ACTIVO", null)]);

  it("proposes from the workbook and blocks an invalid document", () => {
    const { patients, errors } = run(extracted);

    expect(patients[0]).toMatchObject({ lastNames: "Ficticio Uno", firstNames: "Alex", docType: null });
    expect(errors).toEqual([{ code: "invalidDocument", row: 3 }]);
  });

  it("takes names and document from the review file", () => {
    const { patients, errors } = run(extracted, {
      patients: { 3: { firstNames: "Alex", lastNames: "Ficticio", docType: "DNI", docNumber: "01234567" } },
    });

    expect(patients[0]).toMatchObject({ firstNames: "Alex", lastNames: "Ficticio", docNumber: "01234567" });
    expect(errors).toEqual([]);
  });

  it("proposes a CE and blocks duplicated documents and missing names", () => {
    const { patients, errors } = run(
      workbook([
        baseRow("Ficticio Uno, Alex", "ab 1234567", "ACTIVO", null),
        baseRow("Inventado", "AB1234567", "ACTIVO", null),
      ]),
    );

    expect(patients[0]).toMatchObject({ docType: "CE", docNumber: "AB1234567" });
    expect(errors).toEqual([
      { code: "missingName", row: 4 },
      { code: "duplicateDocument", row: 4 },
    ]);
  });
});

describe("applyReview: therapist link (AC-13, AC-14, RN-14)", () => {
  const extracted = onePatient(
    session("05/01/2026", "3:00 pm", "ASISTIO", "Lic. Prueba Uno"),
    session("07/01/2026", "3:00 pm", "ASISTIO", "Lic. Prueba Dos"),
    session("09/01/2026", "3:00 pm", "ASISTIO", null),
  );

  it("keeps the text and sets the linked account; counts unlinked sessions", () => {
    const review = { therapists: { "Lic. Prueba Uno": "id-1", "Lic. Prueba Dos": null } };
    const { patients, errors, unlinkedSessions } = run(extracted, review, ["id-1"]);

    expect(patients[0].packages[0].sessions.map((s) => [s.therapist, s.professionalId])).toEqual([
      ["Lic. Prueba Uno", "id-1"],
      ["Lic. Prueba Dos", null],
      [null, null],
    ]);
    expect(unlinkedSessions).toBe(2);
    expect(errors).toEqual([]);
  });

  it("blocks an account that is not an available professional", () => {
    const { errors } = run(extracted, { therapists: { "Lic. Prueba Uno": "id-9" } }, ["id-1"]);

    expect(errors).toEqual([{ code: "invalidProfessional", value: "Lic. Prueba Uno" }]);
  });

  it("takes the links as written when the accounts were not read (RN-27)", () => {
    const { errors, unlinkedSessions } = run(extracted, { therapists: { "Lic. Prueba Uno": "id-9" } }, null);

    expect(errors).toEqual([]);
    expect(unlinkedSessions).toBe(2);
  });
});

describe("applyReview: start time (AC-15, RN-15)", () => {
  const extracted = onePatient(
    session("05/01/2026", "3:00 pm", "ASISTIO"),
    session("07/01/2026", "4:00", "ASISTIO"),
    session("09/01/2026", "por coordinar", "ASISTIO"),
    session("12/01/2026", "0:500 P.M.", "ASISTIO"),
    session("14/01/2026", "0420 P. M.", "ASISTIO"),
  );
  const times = (review) =>
    run(extracted, review).patients[0].packages[0].sessions.map((s) => [s.timeText, s.startTime]);

  it("proposes doubtful hours once per text", () => {
    expect(parseWorkbook(extracted).timeProposals).toEqual({ "4:00": "16:00", "0:500 P.M.": "17:00" });
  });

  it("keeps the text and leaves unconfirmed hours empty, listed without blocking", () => {
    const { warnings, errors } = run(extracted);

    expect(times({})).toEqual([
      ["3:00 pm", "15:00"],
      ["4:00", null],
      ["por coordinar", null],
      ["0:500 P.M.", null],
      ["0420 P. M.", "16:20"],
    ]);
    expect(warnings).toEqual([
      { code: "unresolvedTime", row: 3, sheetRow: 4, value: "4:00" },
      { code: "unresolvedTime", row: 3, sheetRow: 5, value: "por coordinar" },
      { code: "unresolvedTime", row: 3, sheetRow: 6, value: "0:500 P.M." },
    ]);
    expect(errors).toEqual([]);
  });

  it("uses the value confirmed in the review, ignoring an invalid one", () => {
    expect(times({ times: { "4:00": "16:00", "por coordinar": "tarde", "0:500 P.M.": "17:00" } })).toEqual([
      ["3:00 pm", "15:00"],
      ["4:00", "16:00"],
      ["por coordinar", null],
      ["0:500 P.M.", "17:00"],
      ["0420 P. M.", "16:20"],
    ]);
  });
});

describe("applyReview: warnings (AC-16, RN-16)", () => {
  const people = [
    baseRow("Ficticio Uno, Alex", "00000001", "ACTIVO", "Ficticio Alex", "1 SESIONES"),
    baseRow("Inventado Dos, Beto", "00000002", "ACTIVO", "Inventado Beto", "1 SESIONES"),
  ];
  const schedule = (...sessions) => [["PAQUETE DE 1 SESIONES"], HEADER, ...sessions];

  it("lists an exceeded package and a therapist clash without blocking", () => {
    const { warnings, errors } = run(
      workbook(people, {
        "Ficticio Alex": schedule(
          session("05/01/2026", "3:00 pm", "ASISTIO", "Lic. Prueba Uno"),
          session("07/01/2026", "3:00 pm", null),
        ),
        "Inventado Beto": schedule(session("05/01/2026", "15:00", "ASISTIO", "LIC. PRUEBA UNO")),
      }),
    );

    expect(warnings).toEqual([
      { code: "packageExceeded", row: 3, block: 1, value: "2/1" },
      {
        code: "therapistClash",
        sessions: [
          { row: 3, sheetRow: 3 },
          { row: 4, sheetRow: 3 },
        ],
      },
    ]);
    expect(errors).toEqual([]);
  });

  it("matches by linked account even when the texts differ", () => {
    const { warnings } = run(
      workbook(people, {
        "Ficticio Alex": schedule(session("05/01/2026", "3:00 pm", "ASISTIO", "Prueba")),
        "Inventado Beto": schedule(session("05/01/2026", "3:00 pm", "ASISTIO", "Lic. P.")),
      }),
      { therapists: { Prueba: "id-1", "Lic. P.": "id-1" } },
      ["id-1"],
    );

    expect(codes(warnings)).toEqual(["therapistClash"]);
  });

  it("ignores rescheduled sessions, the same patient and missing data", () => {
    const { warnings } = run(
      workbook(people, {
        "Ficticio Alex": schedule(
          session("05/01/2026", "3:00 pm", "ASISTIO"),
          session("05/01/2026", "3:00 pm", "REPROGRAMADO"),
          session(null, "3:00 pm", "REPROGRAMADO"),
        ),
        "Inventado Beto": schedule(
          session("05/01/2026", "3:00 pm", "REPROGRAMADO"),
          session("07/01/2026", "3:00 pm", "REPROGRAMADO", null),
        ),
      }),
    );

    expect(warnings).toEqual([]);
  });
});
