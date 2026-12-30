// @vitest-environment node
// All names, documents, accounts and schedules below are invented. The database is simulated.
import { spawnSync } from "node:child_process";
import { access, copyFile, cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { run } from "./load.mjs";

const HEADER = ["FECHA", "HORA", "TERAPIA", "ESTADO", "TERAPEUTA", "OBSERVACIONES"];
const ACTOR = { id: "a0000000-0000-4000-8000-000000000001", email: "admin@example.test" };
const PRO = {
  id: "b0000000-0000-4000-8000-000000000002",
  email: "pro@example.test",
  first_name: "Cuenta",
  last_name: "Inventada",
};
const PERSONAL = /Ficticio|Imaginaria|Alex|Noa|00000001|00000002|Terapeuta/;

const session = (date, time, therapist = "Terapeuta Uno", status = "ASISTIO") => [
  date,
  time,
  "Lenguaje",
  status,
  therapist,
  null,
];

function workbook(first, second) {
  const link = (sheet) => ({ value: "VER", link: `#'${sheet}'!A1` });
  return {
    sheets: [
      {
        name: "BASE",
        hidden: false,
        rows: [
          ["APELLIDOS Y NOMBRES", "DNI", "ESTADO", "CRONOGRAMA"],
          ["Ficticio Uno, Alex", "00000001", "ACTIVO", link("Ficticio Alex")],
          ["Imaginaria Dos, Noa", "00000002", "ACTIVO", link("Imaginaria Noa")],
        ],
      },
      { name: "Ficticio Alex", hidden: false, rows: [["PAQUETE DE 8 SESIONES"], HEADER, ...first] },
      { name: "Imaginaria Noa", hidden: false, rows: [["POR SESIÓN"], HEADER, ...second] },
    ],
  };
}

const defaultBook = () =>
  workbook(
    [session("2026-03-02", "4:00 pm"), session("2026-03-09", "5", "Terapeuta Dos")],
    [session("2026-03-03", "tarde", "Terapeuta Dos")],
  );

// The real layout: A to H are the session, from I on the payments.
const REAL_HEADER = ["SESIÓN", "FECHA", "DIA", "HORA", "TIPO DE TERAPIA", "ASISTENCIA", "NOTAS", "TERAPEUTA", "PAGOS"];
const realRow = (number, date, day, time = "4:00 pm", status = "ASISTIO") => [
  number, date, day, time, "Lenguaje", status, "Nota reservada", "Terapeuta Uno", null,
];

// One patient in the real layout: a titled block, another without title and a date of 2016.
function realBook() {
  const book = defaultBook();
  book.sheets[1].rows = [
    ["PAQUETE DE 8 SESIONES"],
    REAL_HEADER,
    realRow(1, "2016-03-02", "LUNES"),
    realRow(2, "2026-03-09", "MARTES", "0:500 P.M."),
    [null, null, null, null, null, null, null, null, 120],
    [null, null, "JUEVES"],
    REAL_HEADER,
    realRow(1, "2026-03-16", "LUNES"),
    realRow(2, null, null, null, null),
  ];
  return book;
}
const UNTITLED = "Ficticio Alex#2";
const confirmPackage = (review) => Object.assign(review.packages[UNTITLED], { billing: "package", totalSessions: 8 });

// Just enough of the database: the statements load.mjs issues, with rollback.
function fakeDb({ persons = [], patients = [], failOn } = {}) {
  let state = { persons: [...persons], patients: [...patients], packages: [], sessions: [], changes: [] };
  let snapshot = null;
  let ids = 0;
  const statements = [];
  const nextId = () => `c0000000-0000-4000-8000-${String(++ids).padStart(12, "0")}`;
  const handlers = [
    [/^begin/, () => ((snapshot = structuredClone(state)), [])],
    [/^commit/, () => ((snapshot = null), [])],
    [/^rollback/, () => ((state = snapshot ?? state), (snapshot = null), [])],
    [/from app_users where lower\(email\)/, ([email]) => (email === ACTOR.email ? [{ id: ACTOR.id }] : [])],
    [/from app_users where/, () => [PRO]],
    [
      /^insert into persons/,
      ([docType, docNumber, firstNames, lastNames]) => {
        if (state.persons.some((p) => p.doc_type === docType && p.doc_number === docNumber)) return [];
        const person = { id: nextId(), doc_type: docType, doc_number: docNumber, first_names: firstNames, last_names: lastNames };
        state.persons.push(person);
        return [person];
      },
    ],
    [
      /from persons where/,
      ([docType, docNumber]) => state.persons.filter((p) => p.doc_type === docType && p.doc_number === docNumber),
    ],
    [
      /^insert into patients/,
      ([personId, createdBy]) => {
        if (state.patients.some((p) => p.person_id === personId)) return [];
        state.patients.push({ person_id: personId, birth_date: null, created_by: createdBy });
        return [{ person_id: personId }];
      },
    ],
    [/from patient_packages where/, ([patientId]) => state.packages.filter((p) => p.patient_id === patientId)],
    [
      /^insert into patient_packages/,
      ([patientId, billing, total, frequency, source]) => {
        if (state.packages.some((p) => p.source === source)) return [];
        const pack = { id: nextId(), patient_id: patientId, billing, total_sessions: total, frequency_per_week: frequency, source };
        state.packages.push(pack);
        return [{ id: pack.id }];
      },
    ],
    [
      /^insert into package_sessions/,
      (params) => {
        if (failOn?.(params)) {
          throw Object.assign(new Error("valor 00000002 de Imaginaria rechazado"), { code: "23514" });
        }
        const [packageId, position, date, timeText, startTime, therapy, status, therapist, professionalId, notes] = params;
        const row = { id: nextId(), packageId, position, date, timeText, startTime, therapy, status, therapist, professionalId, notes };
        state.sessions.push(row);
        return [{ id: row.id }];
      },
    ],
    [
      /^insert into patient_changes/,
      ([patientId, actorId, before, after]) => {
        state.changes.push({ patientId, actorId, before: before && JSON.parse(before), after: JSON.parse(after) });
        return [];
      },
    ],
  ];

  return {
    statements,
    get state() {
      return state;
    },
    writes: () => statements.filter((text) => /^(insert|update|delete|alter|create|drop)/.test(text)),
    async query(sql, params = []) {
      const text = sql.trim().replace(/\s+/g, " ").toLowerCase();
      statements.push(text);
      const handler = handlers.find(([pattern]) => pattern.test(text));
      if (!handler) throw new Error(`Unexpected statement: ${text}`);
      return { rows: handler[1](params) };
    },
  };
}

let dataDir;
let output;

beforeEach(async () => {
  dataDir = await mkdtemp(path.join(tmpdir(), "patients-import-"));
  output = [];
  await writeExtracted(defaultBook());
});
afterEach(() => rm(dataDir, { recursive: true, force: true }));

const file = (name) => path.join(dataDir, name);
const writeExtracted = (book) => writeFile(file("extracted.json"), JSON.stringify(book));
const readJson = async (name) => JSON.parse(await readFile(file(name), "utf8"));
const load = (db, ...argv) => run({ argv, dataDir, client: db, log: (line) => output.push(line) });
const apply = (db) => load(db, "--apply", "--actor", ACTOR.email);
const console_ = () => output.join("\n");

async function editReview(change) {
  const review = await readJson("review.json");
  change(review);
  await writeFile(file("review.json"), JSON.stringify(review));
}

async function confirmedReview(change = () => {}) {
  await load(fakeDb());
  await editReview((review) => {
    review.confirmed = true;
    change(review);
  });
  output = [];
}

describe("first run (simulation)", () => {
  it("AC-06: writes nothing and prints no names, documents or therapist texts", async () => {
    const db = fakeDb();

    expect(await load(db)).toBe(0);

    expect(db.writes()).toEqual([]);
    expect(console_()).not.toMatch(PERSONAL);
    expect(console_()).not.toContain(PRO.email);
    expect(console_()).toContain("unresolvedTime");
  });

  it("generates the unconfirmed review file with proposals", async () => {
    await load(fakeDb());

    expect(await readJson("review.json")).toMatchObject({
      confirmed: false,
      fingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
      patients: { 2: { firstNames: "Alex", lastNames: "Ficticio Uno", docType: "DNI", docNumber: "00000001" } },
      therapists: { "Terapeuta Uno": null, "Terapeuta Dos": null },
      times: { 5: "17:00", tarde: null },
    });
  });

  it("RN-14: lists therapist texts and professional accounts in report.json", async () => {
    await load(fakeDb());

    const report = await readJson("report.json");
    expect(report.therapists).toEqual(["Terapeuta Uno", "Terapeuta Dos"]);
    expect(report.professionals).toEqual([{ id: PRO.id, email: PRO.email, name: "Cuenta Inventada" }]);
  });

  it("reads the professional accounts with the availability condition", async () => {
    const db = fakeDb();

    await load(db);

    expect(db.statements[0]).toContain(
      "status <> 'revoked' and (role = 'psychologist' or (is_psychologist and role in ('reception', 'admin', 'superadmin')))",
    );
  });

  it("never overwrites an existing review file", async () => {
    await confirmedReview((review) => (review.patients[2].firstNames = "Corregido"));

    await load(fakeDb());

    expect((await readJson("review.json")).patients[2].firstNames).toBe("Corregido");
  });
});

describe("extended review and report (phase 1B)", () => {
  beforeEach(() => writeExtracted(realBook()));

  it("AC-20, AC-25, AC-26: proposes packages, times and dates in the review file", async () => {
    await load(fakeDb());

    const review = await readJson("review.json");
    expect(review.confirmed).toBe(false);
    expect(review.packages).toEqual({ [UNTITLED]: { proposedTotal: 2, billing: null, totalSessions: null } });
    expect(review.times).toMatchObject({ "0:500 P.M.": "17:00" });
    expect(review.dates).toEqual({ "Ficticio Alex!3": "2026-03-02" });
    expect(console_()).toContain("ERROR packageUnconfirmed fila 2 bloque 2");
  });

  it("AC-28: shows where every row went, in report.json and in the console", async () => {
    await load(fakeDb());

    const { reconciliation } = await readJson("report.json");
    expect(reconciliation).toHaveLength(2);
    expect(reconciliation[0]).toEqual({
      row: 2,
      rowsWithData: 9,
      titles: 1,
      headers: 2,
      sessions: 4,
      withoutSession: [6],
      paymentsOnly: 1,
      packages: [
        { block: 1, sessions: 2, inCourse: false, pendingWithoutDate: 0 },
        { block: 2, sessions: 2, inCourse: true, pendingWithoutDate: 1 },
      ],
    });
    expect(output).toContain(
      "CONCILIACIÓN fila 2: filas con datos 9; títulos 1, encabezados 2, sesiones 4, sin sesión 1 (filas de hoja 6), solo pagos 1; paquetes 2, en curso 1",
    );
    expect(output).toContain("  bloque 1: sesiones 2, pendientes sin fecha 0");
    expect(output).toContain("  bloque 2: sesiones 2, pendientes sin fecha 1, en curso");
  });

  it("RN-10: prints no name, document, code, sheet or value, whatever is listed", async () => {
    const book = realBook();
    const [base, sheet] = book.sheets;
    base.rows[0].push("N°", "PAQUETE");
    base.rows[1].push("77", "Valor reservado");
    base.rows[2].push("78", null);
    for (const [index, row] of base.rows.entries()) row.unshift(index ? `COD-0000000${index}` : null);
    sheet.rows[1] = [...REAL_HEADER];
    sheet.rows[1][4] = "Columna reservada";
    sheet.rows[1][6] = null;
    sheet.rows[3][3] = "hora reservada";
    sheet.rows[8][5] = "estado reservado";
    book.sheets.push({ name: "Oculta Reservada", hidden: true, rows: [["FICTICIO UNO ALEX"], ["POR SESIÓN"], REAL_HEADER, realRow(1)] });
    await writeExtracted(book);

    expect(await load(fakeDb())).toBe(0);

    const { errors, warnings } = await readJson("report.json");
    const listed = [...errors, ...warnings].map(({ code }) => code);
    for (const code of ["unknownColumn", "unknownStatus", "basePackageMismatch", "sheetNameMismatch", "unlinkedSheet"]) {
      expect(listed).toContain(code);
    }
    expect(output).toContain("ERROR unknownColumn fila 2 fila de hoja 2 columna E");
    expect(output).toContain("AVISO unlinkedSheet fila 2 posición 4 en el libro (oculta)");
    expect(console_()).not.toMatch(PERSONAL);
    expect(console_()).not.toMatch(/reservad|COD-|Lenguaje|P\.M\.|MARTES|2016|2026/i);
  });

  it.each(["missing", "text"])("rejects an extracted.json with hidden %s, without generating the review", async (kind) => {
    const book = realBook();
    if (kind === "missing") delete book.sheets[1].hidden;
    else book.sheets[1].hidden = "no";
    await writeExtracted(book);

    expect(await load(fakeDb())).toBe(1);

    expect(console_()).toContain("extractOutdated");
    expect(console_()).not.toMatch(PERSONAL);
    await expect(access(file("review.json"))).rejects.toThrow();
  });
});

describe("--offline (AC-32, RN-27)", () => {
  const offline = (...argv) => run({ argv: ["--offline", ...argv], dataDir, log: (line) => output.push(line) });

  it("simulates without a database client and says the accounts were not verified", async () => {
    expect(await offline()).toBe(0);

    expect(console_()).toContain("AVISO professionalsNotVerified");
    expect(console_()).toContain("Simulación");
    expect(console_()).not.toMatch(PERSONAL);
    expect((await readJson("report.json")).professionals).toBeNull();
    expect((await readJson("review.json")).confirmed).toBe(false);
  });

  it("does not block the accounts written in the review", async () => {
    await confirmedReview((review) => (review.therapists["Terapeuta Uno"] = PRO.id));

    expect(await offline()).toBe(0);

    expect(console_()).toContain("Errores: 0");
    expect(console_()).toContain("Sesiones sin cuenta de terapeuta: 2");
  });

  it("is rejected together with --apply", async () => {
    await confirmedReview();
    const db = fakeDb();

    expect(await load(db, "--offline", "--apply", "--actor", ACTOR.email)).toBe(1);

    expect(console_()).toContain("offlineApply");
    expect(db.statements).toEqual([]);
  });

  it("runs as a process without connection variables or the database package", async () => {
    // A copy next to its own data/, so the real folder is never touched.
    const home = await mkdtemp(path.join(tmpdir(), "patients-import-cli-"));
    try {
      for (const name of ["load.mjs", "rules.mjs"]) await copyFile(path.join(import.meta.dirname, name), path.join(home, name));
      await cp(dataDir, path.join(home, "data"), { recursive: true });
      const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/DATABASE|PG|NODE_/.test(name)));
      const cli = (...argv) => spawnSync(process.execPath, [path.join(home, "load.mjs"), ...argv], { cwd: home, env, encoding: "utf8" });

      const simulated = cli("--offline");
      expect([simulated.status, simulated.stderr]).toEqual([0, ""]);
      expect(simulated.stdout).toContain("Pacientes activos: 2");
      expect(simulated.stdout).not.toMatch(PERSONAL);

      expect(cli("--offline", "--apply")).toMatchObject({ status: 1, stdout: expect.stringContaining("offlineApply") });
      expect(cli()).toMatchObject({ status: 1, stderr: expect.stringContaining("DATABASE_URL") });
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
});

describe("--apply requirements (nothing is written)", () => {
  async function expectRefused(db, code, ...argv) {
    expect(await load(db, ...argv)).toBe(1);
    expect(db.writes()).toEqual([]);
    expect(db.statements).not.toContain("begin");
    expect(console_()).toContain(code);
    expect(console_()).not.toMatch(PERSONAL);
  }
  const argv = ["--apply", "--actor", ACTOR.email];

  it("AC-04: without a previous review file", async () => {
    await expectRefused(fakeDb(), "reviewMissing", ...argv);
  });

  it.each([false, "true"])("AC-04: with confirmed: %j", async (confirmed) => {
    await confirmedReview((review) => (review.confirmed = confirmed));
    await expectRefused(fakeDb(), "reviewNotConfirmed", ...argv);
  });

  it("AC-04: when the review belongs to another extracted.json", async () => {
    await confirmedReview();
    await writeExtracted(workbook([session("2026-03-02", "4:00 pm")], [session("2026-03-03", "4:00 pm")]));
    await expectRefused(fakeDb(), "reviewStale", ...argv);
  });

  it("RN-03: when a patient is not complete in the review", async () => {
    await confirmedReview((review) => delete review.patients[3].docType);
    await expectRefused(fakeDb(), "notInReview", ...argv);
  });

  it("without --actor", async () => {
    await confirmedReview();
    await expectRefused(fakeDb(), "actorRequired", "--apply");
  });

  it("with an actor that is not an active admin or superadmin", async () => {
    await confirmedReview();
    const db = fakeDb();
    await expectRefused(db, "actorNotAllowed", "--apply", "--actor", "otra@example.test");
    expect(db.statements.join(" ")).toContain("status = 'active' and role in ('admin', 'superadmin')");
  });

  it("AC-14: with a professional_id that is not a professional", async () => {
    await confirmedReview((review) => (review.therapists["Terapeuta Uno"] = ACTOR.id));
    await expectRefused(fakeDb(), "invalidProfessional", ...argv);
  });

  it("with a name the database would reject", async () => {
    await confirmedReview((review) => (review.patients[2].lastNames = "a".repeat(101)));
    await expectRefused(fakeDb(), "invalidName", ...argv);
  });

  it("with an unknown status", async () => {
    await writeExtracted(workbook([session("2026-03-02", "4:00 pm", "Terapeuta Uno", "CANCELADO")], []));
    await confirmedReview();
    await expectRefused(fakeDb(), "unknownStatus", ...argv);
  });

  it("AC-20: with a block without title, even in a confirmed review", async () => {
    await writeExtracted(realBook());
    await confirmedReview();
    await expectRefused(fakeDb(), "packageUnconfirmed", ...argv);
  });

  it("AC-23: with an unknown column", async () => {
    const book = realBook();
    book.sheets[1].rows[1] = REAL_HEADER.with(4, "OTRA");
    await writeExtracted(book);
    await confirmedReview(confirmPackage);
    await expectRefused(fakeDb(), "unknownColumn", ...argv);
  });

  it.each([
    ["unknownStatus", (book) => (book.sheets[1].rows[2][3] = "vino tarde")],
    ["sheetNotFound", (book) => (book.sheets[0].rows[1][3].link = "#'No existe'!A1")],
    ["invalidDocument", (book) => (book.sheets[0].rows[1][1] = "0000001")],
  ])("AC-31: with only %s, in one patient", async (code, change) => {
    const book = defaultBook();
    change(book);
    await writeExtracted(book);
    await confirmedReview();
    await expectRefused(fakeDb(), code, ...argv);
    expect((await readJson("report.json")).errors.map((error) => error.code)).toEqual([code]);
  });

  it("with an unknown option, without echoing it", async () => {
    await expectRefused(fakeDb(), "Uso:", "--aply", "Ficticio");
  });

  it("with a broken review file, without echoing its content", async () => {
    await writeFile(file("review.json"), '{ "Ficticio": ');
    await expectRefused(fakeDb(), "review.json", ...argv);
  });
});

describe("--apply", () => {
  it("writes each patient in one transaction, without birth date", async () => {
    await confirmedReview();
    const db = fakeDb();

    expect(await apply(db)).toBe(0);

    expect(db.statements.filter((text) => text === "begin")).toHaveLength(2);
    expect(db.statements.filter((text) => text === "commit")).toHaveLength(2);
    expect(db.state.patients).toEqual([
      expect.objectContaining({ birth_date: null, created_by: ACTOR.id }),
      expect.objectContaining({ birth_date: null, created_by: ACTOR.id }),
    ]);
    expect(db.state.packages.map((pack) => [pack.billing, pack.total_sessions, pack.source])).toEqual([
      ["package", 8, "Ficticio Alex#1"],
      ["per_session", null, "Imaginaria Noa#1"],
    ]);
    expect(db.state.sessions).toHaveLength(3);
    expect(console_()).not.toMatch(PERSONAL);
  });

  it("AC-13: stores the therapist text and the linked account, or null and counts it", async () => {
    await confirmedReview((review) => (review.therapists["Terapeuta Uno"] = PRO.id));
    const db = fakeDb();

    await apply(db);

    expect(db.state.sessions.map((s) => [s.therapist, s.professionalId])).toEqual([
      ["Terapeuta Uno", PRO.id],
      ["Terapeuta Dos", null],
      ["Terapeuta Dos", null],
    ]);
    expect(console_()).toContain("Sesiones sin cuenta de terapeuta: 2");
  });

  it("AC-15: stores time_text as is and the unambiguous or confirmed start_time", async () => {
    await confirmedReview((review) => (review.times[5] = "17:30"));
    const db = fakeDb();

    await apply(db);

    expect(db.state.sessions.map((s) => [s.timeText, s.startTime])).toEqual([
      ["4:00 pm", "16:00"],
      ["5", "17:30"],
      ["tarde", null],
    ]);
    expect(console_()).toContain("unresolvedTime");
  });

  it("AC-16: lists exceeded packages and therapist clashes without blocking", async () => {
    const slot = session("2026-03-02", "4:00 pm");
    await writeExtracted(workbook(Array(9).fill(slot), [slot]));
    await confirmedReview();
    const db = fakeDb();

    expect(await apply(db)).toBe(0);

    expect(console_()).toContain("AVISO packageExceeded fila 2 bloque 1");
    expect(console_()).toContain("AVISO therapistClash");
    expect(db.state.sessions).toHaveLength(10);
  });

  it("RN-05: records one change per patient with actor, before and after", async () => {
    await confirmedReview();
    const db = fakeDb();

    await apply(db);

    expect(db.state.changes).toHaveLength(2);
    const [change] = db.state.changes;
    expect(change).toMatchObject({ actorId: ACTOR.id, before: null, patientId: db.state.patients[0].person_id });
    expect(change.after).toMatchObject({
      person: { docNumber: "00000001", created: true },
      packages: [{ source: "Ficticio Alex#1", sessions: [{ position: 1, id: expect.any(String) }, { position: 2 }] }],
    });
  });

  it.each([
    ["package", 8],
    ["per_session", null],
  ])("AC-20, AC-25, AC-26: loads what the review confirms (%s)", async (billing, totalSessions) => {
    await writeExtracted(realBook());
    await confirmedReview((review) => Object.assign(review.packages[UNTITLED], { billing, totalSessions }));
    const db = fakeDb();

    expect(await apply(db)).toBe(0);

    expect(db.state.packages.slice(0, 2).map((pack) => [pack.source, pack.billing, pack.total_sessions])).toEqual([
      ["Ficticio Alex#1", "package", 8],
      [UNTITLED, billing, totalSessions],
    ]);
    expect(db.state.sessions.slice(0, 2).map((s) => [s.date, s.timeText, s.startTime])).toEqual([
      ["2026-03-02", "4:00 pm", "16:00"],
      ["2026-03-09", "0:500 P.M.", "17:00"],
    ]);
    // The second date is not the day that DIA says: listed, kept and loaded.
    expect(console_()).toContain("AVISO weekdayMismatch fila 2 fila de hoja 4");
  });

  it("AC-26: loads without date what the review leaves empty", async () => {
    await writeExtracted(realBook());
    await confirmedReview((review) => {
      confirmPackage(review);
      review.dates["Ficticio Alex!3"] = null;
    });
    const db = fakeDb();

    expect(await apply(db)).toBe(0);

    expect(db.state.sessions[0].date).toBeNull();
    expect(console_()).toContain("AVISO suspectYear fila 2 fila de hoja 3");
  });

  it("RN-05: keeps only the stored fields in the history", async () => {
    await writeExtracted(realBook());
    await confirmedReview(confirmPackage);
    const db = fakeDb();

    await apply(db);

    const [, pack] = db.state.changes[0].after.packages;
    expect(Object.keys(pack).sort()).toEqual(["billing", "frequencyPerWeek", "id", "sessions", "source", "totalSessions"]);
    expect(Object.keys(pack.sessions[0]).sort()).toEqual(
      ["id", "notes", "position", "professionalId", "sessionDate", "startTime", "status", "therapist", "therapy", "timeText"],
    );
  });

  it("AC-32: inserts the packages in the order of the sheet with clock_timestamp()", async () => {
    await writeExtracted(realBook());
    await confirmedReview(confirmPackage);
    const db = fakeDb();

    await apply(db);

    expect(db.state.packages.map((pack) => pack.source)).toEqual(["Ficticio Alex#1", UNTITLED, "Imaginaria Noa#1"]);
    const inserts = db.statements.filter((text) => text.startsWith("insert into patient_packages"));
    expect(inserts).toHaveLength(3);
    for (const text of inserts) expect(text).toMatch(/source, created_at\) values \(.*clock_timestamp\(\)\)/);
  });

  it("AC-29: reverts a patient whose packages belong to another one and goes on with the rest", async () => {
    await confirmedReview();
    const db = fakeDb();
    await apply(db);
    const loaded = structuredClone(db.state);
    await editReview((review) => (review.patients[2].docNumber = "00000009"));
    output = [];

    expect(await apply(db)).toBe(1);

    expect(db.state).toEqual(loaded);
    expect(output).toContain("FALLO fila 2 sourceOwnedByOther");
    expect(console_()).toContain("Paquetes omitidos por ya existir: 1");
    expect(console_()).toContain("Pacientes con fallo (sin cambios): 1");
    expect(console_()).not.toMatch(/0000000\d/);
  });

  it("AC-05: reuses an existing person without modifying it", async () => {
    await confirmedReview();
    const existing = { id: "d0000000-0000-4000-8000-000000000009", doc_type: "DNI", doc_number: "00000001", first_names: "Original", last_names: "Intacto" };
    const db = fakeDb({ persons: [existing] });

    await apply(db);

    expect(db.state.persons.find((p) => p.id === existing.id)).toEqual(existing);
    expect(db.state.persons).toHaveLength(2);
    expect(db.writes().some((text) => /^(update|delete)/.test(text) || text.includes("do update"))).toBe(false);
    expect(db.state.changes[0].after.person).toMatchObject({ firstNames: "Original", created: false });
  });

  it("records the previous state when an existing patient receives packages", async () => {
    await confirmedReview();
    const existing = { id: "d0000000-0000-4000-8000-000000000009", doc_type: "DNI", doc_number: "00000001", first_names: "Original", last_names: "Intacto" };
    const db = fakeDb({ persons: [existing], patients: [{ person_id: existing.id, birth_date: "2015-01-01" }] });

    await apply(db);

    expect(db.state.changes[0].before).toMatchObject({ person: { firstNames: "Original" }, packages: [] });
  });

  it("AC-05: a second run duplicates nothing and counts the skipped packages", async () => {
    await confirmedReview();
    const db = fakeDb();
    await apply(db);
    const loaded = structuredClone(db.state);
    output = [];

    expect(await apply(db)).toBe(0);

    expect(db.state).toEqual(loaded);
    expect(console_()).toContain("Paquetes omitidos por ya existir: 2");
  });

  it("rolls back only the failed patient and prints no database message", async () => {
    await confirmedReview();
    const db = fakeDb({ failOn: (params) => params[3] === "tarde" });

    expect(await apply(db)).toBe(1);

    expect(db.state.persons.map((p) => p.doc_number)).toEqual(["00000001"]);
    expect(db.state.packages).toHaveLength(1);
    expect(db.state.changes).toHaveLength(1);
    expect(console_()).toContain("FALLO fila 3 23514");
    expect(console_()).not.toMatch(PERSONAL);
  });
});
