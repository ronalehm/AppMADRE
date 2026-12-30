// Loads data/extracted.json into the database (SPEC-patients-history, RN-03 to RN-05, RN-10, RN-14 to RN-16,
// RN-18, RN-22, RN-24, RN-25, RN-27).
//
//   node scripts/patients-import/load.mjs --offline
//       simulates without any database: the professional accounts are not verified.
//   node --env-file-if-exists=.env.local scripts/patients-import/load.mjs
//       simulates: reads the database, writes nothing in it.
//   node --env-file-if-exists=.env.local scripts/patients-import/load.mjs --apply --actor <correo>
//       writes, one transaction per patient, using the confirmed data/review.json.
//
// Files in data/ (ignored by git, they hold personal data):
//   review.json  generated once and never overwritten; the user corrects it and sets "confirmed": true.
//                That confirms the proposed times and dates, but each block without title (packages) also
//                needs its billing, and its totalSessions when it is a "package".
//   report.json  rewritten on each run: every issue with its value, where every row of each sheet went,
//                the therapist texts and the professional accounts that may be linked to them (null
//                with --offline).
// The console only shows codes, row numbers and counts (RN-10): never names, documents, sheet
// names, cell values or database messages.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { applyReview, parseTime, parseWorkbook } from "./rules.mjs";

const USAGE = "Uso: load.mjs [--offline | --apply --actor <correo>]";
const PERSON_FIELDS = ["firstNames", "lastNames", "docType", "docNumber"];
// Same condition as modules/availability/services/availability.service.ts (RN-14).
const PROFESSIONALS = `select id, email, first_name, last_name from app_users
  where status <> 'revoked' and (role = 'psychologist' or (is_psychologist and role in ('reception', 'admin', 'superadmin')))`;

// A failure whose message is safe to print.
class Refusal extends Error {}

async function readIfExists(file) {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

// The parser message quotes the content, so it is not printed.
function parseJson(text, name) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Refusal(`${name} no es un JSON válido`);
  }
}

// An extraction made before `hidden` existed must not be mixed with the current rules.
function checkExtracted(extracted) {
  if (!extracted?.sheets?.every?.((sheet) => typeof sheet?.hidden === "boolean")) {
    throw new Refusal("extractOutdated: extracted.json es de una versión anterior; vuelve a ejecutar extract.py");
  }
  return extracted;
}

function proposeReview(parsed, fingerprint) {
  const packages = parsed.patients.flatMap((patient) => patient.packages);
  const doubtful = packages
    .flatMap((pack) => pack.sessions)
    // Unreadable times are listed too, with null, so the user can write them.
    .filter(({ timeText }) => timeText && !parseTime(timeText).startTime);
  return {
    confirmed: false,
    fingerprint,
    patients: Object.fromEntries(
      parsed.patients.map((patient) => [patient.row, Object.fromEntries(PERSON_FIELDS.map((field) => [field, patient[field]]))]),
    ),
    therapists: Object.fromEntries(parsed.therapists.map((text) => [text, null])),
    times: Object.fromEntries(doubtful.map(({ timeText }) => [timeText, parseTime(timeText).proposal])),
    // Left unconfirmed on purpose: "confirmed": true alone does not accept a total.
    packages: Object.fromEntries(
      packages
        .filter((pack) => pack.billing === null)
        .map(({ source, proposedTotal }) => [source, { proposedTotal, billing: null, totalSessions: null }]),
    ),
    dates: parsed.dateProposals,
  };
}

// The same normalization as the registration schema of the application.
const cleanName = (name) => String(name ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const invalidName = (name) => /[\p{Cc}\p{Zl}\p{Zp}]/u.test(name) || [...name].length > 100;

/** Applies the review and adds the checks that only matter for loading. */
function plan(parsed, review, professionalIds) {
  const complete = Object.fromEntries(
    Object.entries(review.patients ?? {}).filter(([, person]) =>
      // A null docType is the proposal for an unreadable document: applyReview lists it as invalidDocument.
      PERSON_FIELDS.every((field) => typeof person?.[field] === "string" || (field === "docType" && person?.[field] === null)),
    ),
  );
  const result = applyReview(parsed, { ...review, patients: complete }, professionalIds);
  for (const person of result.patients) {
    const { row } = person;
    if (!complete[row]) result.errors.push({ code: "notInReview", row });
    person.firstNames = cleanName(person.firstNames);
    person.lastNames = cleanName(person.lastNames);
    if (invalidName(person.firstNames) || invalidName(person.lastNames)) result.errors.push({ code: "invalidName", row });
  }
  return result;
}

// `sheet` and `value` stay out: they may hold personal data and are in report.json.
function describe({ code, row, sheetRow, column, block, position, hidden, sessions }) {
  const parts = [code];
  if (row) parts.push(`fila ${row}`);
  if (sheetRow) parts.push(`fila de hoja ${sheetRow}`);
  if (column) parts.push(`columna ${column}`);
  if (block) parts.push(`bloque ${block}`);
  if (position) parts.push(`posición ${position} en el libro`);
  if (hidden) parts.push("(oculta)");
  if (sessions) parts.push(`(fila/fila de hoja: ${sessions.map((s) => `${s.row}/${s.sheetRow}`).join(", ")})`);
  return parts.join(" ");
}

/** RN-24: lines with only numbers. */
function describeRows({ row, rowsWithData, titles, headers, sessions, withoutSession, paymentsOnly, packages }) {
  const detail = withoutSession.length ? ` (filas de hoja ${withoutSession.join(", ")})` : "";
  const inCourse = packages.filter((pack) => pack.inCourse).length;
  return [
    `CONCILIACIÓN fila ${row}: filas con datos ${rowsWithData}; títulos ${titles}, encabezados ${headers}, sesiones ${sessions}, ` +
      `sin sesión ${withoutSession.length}${detail}, solo pagos ${paymentsOnly}; paquetes ${packages.length}, en curso ${inCourse}`,
    ...packages.map(
      (pack) =>
        `  bloque ${pack.block}: sesiones ${pack.sessions}, pendientes sin fecha ${pack.pendingWithoutDate}${pack.inCourse ? ", en curso" : ""}`,
    ),
  ];
}

/** Writes one patient inside the open transaction. Existing rows are never modified (RN-04, RN-05). */
async function loadPatient(client, patient, actorId) {
  const query = async (sql, params) => (await client.query(sql, params)).rows;
  const { docType, docNumber } = patient;

  const [inserted] = await query(
    `insert into persons (doc_type, doc_number, first_names, last_names) values ($1, $2, $3, $4)
     on conflict (doc_type, doc_number) do nothing returning id, first_names, last_names`,
    [docType, docNumber, patient.firstNames, patient.lastNames],
  );
  const [stored] = inserted
    ? [inserted]
    : await query("select id, first_names, last_names from persons where doc_type = $1 and doc_number = $2", [
        docType,
        docNumber,
      ]);
  const patientId = stored.id;
  const person = { id: patientId, docType, docNumber, firstNames: stored.first_names, lastNames: stored.last_names };

  const newPatient = await query(
    `insert into patients (person_id, birth_date, created_by) values ($1, null, $2)
     on conflict (person_id) do nothing returning person_id`,
    [patientId, actorId],
  );
  const patientCreated = newPatient.length > 0;
  const previous = await query("select id, source from patient_packages where patient_id = $1", [patientId]);

  const packages = [];
  let skipped = 0;
  for (const pack of patient.packages) {
    const { billing, totalSessions, frequencyPerWeek, source } = pack;
    // now() is the same for the whole transaction; the order of the packages comes from created_at (RN-06).
    const [row] = await query(
      `insert into patient_packages (patient_id, billing, total_sessions, frequency_per_week, source, created_at)
       values ($1, $2, $3, $4, $5, clock_timestamp()) on conflict (source) do nothing returning id`,
      [patientId, billing, totalSessions, frequencyPerWeek, source],
    );
    if (!row) {
      // RN-25: the document was corrected after a load. Throwing reverts the whole patient.
      if (!previous.some((stored) => stored.source === source)) {
        throw Object.assign(new Error("Package of another patient"), { code: "sourceOwnedByOther" });
      }
      skipped += 1;
      continue;
    }
    const sessions = [];
    for (const session of pack.sessions) {
      // Only what is stored: the history must not keep the auxiliary fields of the rules.
      const { position, sessionDate, timeText, startTime, therapy, status, therapist, professionalId, notes } = session;
      const [created] = await query(
        `insert into package_sessions
           (package_id, position, session_date, time_text, start_time, therapy, status, therapist, professional_id, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
        [row.id, position, sessionDate, timeText, startTime, therapy, status, therapist, professionalId, notes],
      );
      sessions.push({ id: created.id, position, sessionDate, timeText, startTime, therapy, status, therapist, professionalId, notes });
    }
    packages.push({ id: row.id, billing, totalSessions, frequencyPerWeek, source, sessions });
  }

  // RN-05: one history row per patient with everything that was added.
  if (patientCreated || packages.length) {
    const before = patientCreated ? null : JSON.stringify({ person, packages: previous });
    const after = JSON.stringify({ person: { ...person, created: Boolean(inserted) }, packages });
    await query("insert into patient_changes (patient_id, actor_id, before, after) values ($1, $2, $3, $4)", [
      patientId,
      actorId,
      before,
      after,
    ]);
  }
  return { patientCreated, packages, skipped };
}

async function load(client, patients, actorId, log) {
  const totals = { patients: 0, packages: 0, sessions: 0, skipped: 0, failed: 0 };
  for (const patient of patients) {
    try {
      await client.query("begin");
      const result = await loadPatient(client, patient, actorId);
      await client.query("commit");
      totals.patients += Number(result.patientCreated);
      totals.packages += result.packages.length;
      totals.sessions += result.packages.reduce((sum, pack) => sum + pack.sessions.length, 0);
      totals.skipped += result.skipped;
    } catch (error) {
      await client.query("rollback").catch(() => {});
      totals.failed += 1;
      // Code and constraint only: the message and its detail quote the data.
      log(["FALLO fila", patient.row, error.code ?? error.name, error.constraint].filter(Boolean).join(" "));
    }
  }
  log(`Pacientes creados: ${totals.patients}. Paquetes: ${totals.packages}. Sesiones: ${totals.sessions}.`);
  log(`Paquetes omitidos por ya existir: ${totals.skipped}`);
  log(`Pacientes con fallo (sin cambios): ${totals.failed}`);
  return totals.failed ? 1 : 0;
}

async function simulateOrApply({ apply, offline, actor }, dataDir, client, log) {
  if (offline && apply) throw new Refusal(`offlineApply: --offline solo simula. ${USAGE}`);
  const file = (name) => path.join(dataDir, name);
  const shown = (name) => path.relative(process.cwd(), file(name));

  const extracted = await readIfExists(file("extracted.json"));
  if (extracted === null) throw new Refusal("Falta data/extracted.json: ejecuta antes extract.py");
  const fingerprint = createHash("sha256").update(extracted).digest("hex");
  const parsed = parseWorkbook(checkExtracted(parseJson(extracted, "extracted.json")));

  const accounts = offline ? null : (await client.query(PROFESSIONALS)).rows;

  const saved = await readIfExists(file("review.json"));
  const review = saved === null ? proposeReview(parsed, fingerprint) : parseJson(saved, "review.json");
  if (saved === null) {
    await mkdir(dataDir, { recursive: true });
    await writeFile(file("review.json"), `${JSON.stringify(review, null, 2)}\n`, { flag: "wx" });
  }

  const { patients, errors, warnings, unlinkedSessions, reconciliation } = plan(
    parsed,
    review,
    accounts?.map((account) => account.id) ?? null,
  );
  const stale = review.fingerprint !== fingerprint;

  const professionals =
    accounts?.map(({ id, email, first_name, last_name }) => ({
      id,
      email,
      name: [first_name, last_name].filter(Boolean).join(" "),
    })) ?? null;
  const report = { fingerprint, errors, warnings, reconciliation, therapists: parsed.therapists, professionals };
  await writeFile(file("report.json"), `${JSON.stringify(report, null, 2)}\n`);

  const sessions = patients.flatMap((patient) => patient.packages.flatMap((pack) => pack.sessions));
  log(`Pacientes activos: ${patients.length}. Sesiones: ${sessions.length}. Errores: ${errors.length}. Avisos: ${warnings.length}.`);
  for (const error of errors) log(`ERROR ${describe(error)}`);
  for (const warning of warnings) log(`AVISO ${describe(warning)}`);
  for (const line of reconciliation.flatMap(describeRows)) log(line);
  log(`Sesiones sin cuenta de terapeuta: ${unlinkedSessions}`);
  log(`Textos de terapeuta: ${parsed.therapists.length}. Cuentas profesionales: ${professionals?.length ?? "sin leer"}.`);
  if (offline) log("AVISO professionalsNotVerified: sin base, las cuentas profesionales de la revisión no se verificaron");
  const listed = (section) => Object.keys(review[section] ?? {}).length;
  log(`Para confirmar en la revisión: horas ${listed("times")}, fechas ${listed("dates")}, paquetes sin título ${listed("packages")}.`);
  log(`Detalle: ${shown("report.json")}. Revisión: ${shown("review.json")}${saved === null ? " (generada)" : ""}.`);
  if (stale) log("AVISO reviewStale: review.json es de otra extracción; renómbralo y vuelve a generar la revisión");

  if (!apply) {
    log(`Simulación: no se escribió nada en la base${offline ? " ni hubo conexión" : ""}.`);
    return 0;
  }

  if (saved === null) throw new Refusal("reviewMissing: revisa el archivo generado y confírmalo");
  if (review.confirmed !== true) throw new Refusal('reviewNotConfirmed: falta "confirmed": true en review.json');
  if (stale) throw new Refusal("reviewStale: review.json no corresponde a este extracted.json");
  if (errors.length) throw new Refusal("Hay errores sin corregir");
  if (!actor) throw new Refusal(`actorRequired: ${USAGE}`);
  const { rows } = await client.query(
    "select id from app_users where lower(email) = $1 and status = 'active' and role in ('admin', 'superadmin')",
    [actor.toLowerCase()],
  );
  if (!rows.length) throw new Refusal("actorNotAllowed: el actor debe ser un admin o superadmin activo");

  return load(client, patients, rows[0].id, log);
}

function readOptions(argv) {
  try {
    const options = { apply: { type: "boolean" }, offline: { type: "boolean" }, actor: { type: "string" } };
    return parseArgs({ args: argv, options }).values;
  } catch {
    throw new Refusal(USAGE);
  }
}

/** Returns the exit code. `client` is a connected database client; --offline needs none. */
export async function run({ argv, dataDir, client, log }) {
  try {
    return await simulateOrApply(readOptions(argv), dataDir, client, log);
  } catch (error) {
    log(`FAIL ${error instanceof Refusal ? error.message : (error.code ?? error.name)}`);
    return 1;
  }
}

async function main() {
  const options = { argv: process.argv.slice(2), dataDir: path.join(import.meta.dirname, "data"), log: console.log };
  if (options.argv.includes("--offline")) {
    process.exitCode = await run(options);
    return;
  }

  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.error("FAIL DATABASE_URL_UNPOOLED y DATABASE_URL no definidas");
    process.exitCode = 1;
    return;
  }
  let client;
  try {
    // Loaded here so that --offline does not even need the package.
    const { Client } = await import("@neondatabase/serverless");
    client = new Client(url);
    await client.connect();
    process.exitCode = await run({ ...options, client });
  } catch (error) {
    console.error(`FAIL conexión (${error.code ?? error.name})`);
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await main();
