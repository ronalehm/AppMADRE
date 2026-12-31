// Import rules of SPEC-patients-history (RN-01, RN-06 to RN-09, RN-14 to RN-16, RN-18 to RN-24, RN-26). Pure: no files, no database.
//
// INPUT: data/extracted.json, written by extract.py with the cells as they are and no rules:
//
//   { "sheets": [ { "name": "BASE ", "hidden": false, "rows": [ [cell, ...], ... ] }, ... ] }
//
//   - sheets: every worksheet in workbook order, name untouched.
//   - hidden: true for hidden and very hidden sheets.
//   - rows: every row from row 1 and every cell from column A, so index + 1 is the Excel number.
//   - cell: null | string | number | boolean | { "value": <any of those>, "link": string }
//   - link: only for hyperlinked cells; the hyperlink location or target as stored ("#'Sheet'!A1").
//     For a =HYPERLINK() formula, value is the shown text and link its first argument.
//   - Date cells: "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM:SS". Time cells: "HH:MM:SS".
//   - Merged ranges: the value in the first cell, null in the rest.
//
// LAYOUT (columns are located by their titles):
//   - "BASE": a title row with APELLIDOS Y NOMBRES, DNI and ESTADO; the schedule link is in the
//     CRONOGRAMA column or in any other cell of the row. N° and PAQUETE are only compared.
//   - Schedule sheet: only columns A to H are read; the payments, from I on, are left out on purpose.
//     A block starts with a title ("PAQUETE DE N SESIONES", "POR SESIÓN", or "N SESIONES" in column A)
//     or with a repeated header whose numbering is back to 1. A header (SESIÓN, FECHA, DIA, HORA...)
//     serves every block until the next header. FECHA and ASISTENCIA are required.
//     A row with title text and session data is a session, not a title (see classifyRows).
//
// OUTPUT of parseWorkbook, per patient, besides the person:
//   - packages: { billing, totalSessions, frequencyPerWeek, source, sessions }. A block without title has
//     billing and totalSessions null, plus proposedTotal, until the review confirms them.
//   - sheetRows: { titles, headers, sessions, withoutSession, paymentsOnly }, each a list of row
//     numbers. Every row with data is in exactly one. null when there is no sheet to read.
//   - rowsWithData: counted directly on the cells, to check sheetRows against it.
//   - days: { "<sheetRow>": <DIA cell> } of the session rows. Kept out of the sessions: it is not stored.
//   - basePackage: text of PAQUETE in BASE, null when BASE has no such column.
// And for the whole workbook:
//   - timeProposals: { "<time text>": "HH:mm" }, only the doubtful texts.
//   - dateProposals: { "<sheet>!<sheetRow>": "YYYY-MM-DD" | null }, every session dated in 2016. Its
//     sessionDate is null and the proposal, if any, is the same day of 2026.
//
// OUTPUT of applyReview: { patients, errors, warnings, unlinkedSessions, reconciliation }. The last one has,
// per patient: { row, rowsWithData, titles, headers, sessions, withoutSession, paymentsOnly, packages },
// all counts except withoutSession (row numbers) and packages ({ block, sessions, inCourse, pendingWithoutDate }).
//
// USAGE: applyReview(parseWorkbook(extracted), review, professionalIds). Without a review file pass {}: the
// proposed names and documents are used, and times, dates and blocks without title stay unconfirmed. Any
// entry in `errors` must stop --apply; `warnings` must not.
//
// review (the parts read here; `confirmed` and the file fingerprint belong to load.mjs):
//   {
//     patients: { "<BASE row>": { firstNames, lastNames, docType, docNumber } },
//     therapists: { "<therapist text>": "<app_users.id>" | null },
//     times: { "<time text>": "HH:mm" | null },
//     packages: { "<source>": { billing: "package" | "per_session" | null, totalSessions: number | null } },
//     dates: { "<sheet>!<sheetRow>": "YYYY-MM-DD" | null }
//   }
// packages and dates only count for the blocks without title and the dates of 2016.
//
// Issues are { code, row?, sheet?, sheetRow?, column?, block?, sessions?, position?, hidden?, value? }: row is
// the BASE row, sheetRow the row of its schedule sheet, column its letter and position the place of the sheet
// in the workbook, from 1. `value`, like `sheet` and the names, may be personal data: never print them to the
// console (RN-10).

const STATUSES = new Map([
  ["", "pending"],
  ["ASISTIO", "attended"],
  ["ASITIO", "attended"],
  ["INASISTENCIA", "missed"],
  ["FALTO", "missed"],
  ["REPROGRAMADO", "rescheduled"],
  ["RECUPERO", "made_up"],
  ["ADELANTO", "advanced"],
]);

// Fixed order of columns A to H. Payments start at I.
const TEMPLATE = ["number", "date", "day", "time", "therapy", "status", "notes", "therapist"];
const COLUMN_LETTERS = "ABCDEFGH";

const SESSION_COLUMNS = new Map([
  ["SESION", "number"],
  ["N°", "number"],
  ["DIA", "day"],
  ["FECHA", "date"],
  ["HORA", "time"],
  ["HORARIO", "time"],
  ["TERAPIA", "therapy"],
  ["TIPO DE TERAPIA", "therapy"],
  ["ESTADO", "status"],
  ["ASISTENCIA", "status"],
  ["TERAPEUTA", "therapist"],
  ["PSICOLOGA", "therapist"],
  ["PSICOLOGO", "therapist"],
  ["ESPECIALISTA", "therapist"],
  ["PROFESIONAL", "therapist"],
  ["OBSERVACIONES", "notes"],
  ["OBSERVACION", "notes"],
  ["NOTAS", "notes"],
]);

// In the order of Date.getUTCDay().
const WEEKDAYS = ["DOM", "LUN", "MAR", "MIE", "JUE", "VIE", "SAB"];
const DOC_PATTERNS = { DNI: /^[0-9]{8}$/, CE: /^[A-Z0-9]{8,12}$/ };
const PARTICLES = new Set(["DE", "DEL", "LA", "LAS", "LOS", "SAN", "SANTA"]);

const valueOf = (cell) => (cell !== null && typeof cell === "object" ? cell.value : cell);
const textOf = (cell) => String(valueOf(cell) ?? "");
const collapse = (text) => text.trim().replace(/\s+/g, " ");
// Comparison form: no accents, upper case, single spaces.
const normalize = (value) => collapse(String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "")).toUpperCase();
const normalizeDocNumber = (value) => String(value ?? "").replace(/\s+/g, "").toUpperCase();

export function mapStatus(value) {
  return STATUSES.get(normalize(value)) ?? null;
}

export function parseDate(value) {
  const text = String(value ?? "").trim().replaceAll("//", "/");
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(text);
  const dayFirst = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})$/.exec(text);
  if (!iso && !dayFirst) return null;
  const [year, month, day] = iso
    ? iso.slice(1).map(Number)
    : [Number(dayFirst[3].length === 2 ? `20${dayFirst[3]}` : dayFirst[3]), Number(dayFirst[2]), Number(dayFirst[1])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

const weekdayOf = (isoDate) => WEEKDAYS[new Date(isoDate).getUTCDay()];

/** Whether the DIA cell, a day name or a date, names the weekday of the date. */
function fallsOn(isoDate, day) {
  const date = parseDate(day);
  return weekdayOf(isoDate) === (date ? weekdayOf(date) : normalize(day).slice(0, 3));
}

const formatTime = (hour, minute) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

function readClock(text) {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm|md|m)?$/.exec(text.trim());
  if (!match) return null;
  const [, hourText, minuteText = "0", marker] = match;
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (hour > 23 || minute > 59) return null;
  if (marker && (hour < 1 || hour > 12 || (marker.startsWith("m") && hour !== 12))) return null;
  return { hour, minute, marker };
}

/** Four digits with the separator out of place ("0:500"): "05:00". */
function readMisplacedClock(text) {
  const match = /^(\d:\d{3}|\d{3}:\d)(?!\d)(.*)$/.exec(text.trim());
  return match && readClock(match[1].replace(":", "").replace(/^\d{2}/, "$&:") + match[2]);
}

const to24 = (hour, marker) => (marker === "am" ? hour % 12 : (hour % 12) + 12);
// Center hours: a bare 1 to 7 is proposed as afternoon.
const proposeHour = (hour) => (hour < 8 ? hour + 12 : hour);

const unreadable = { startTime: null, proposal: null };
const exact = (hour, minute) => ({ startTime: formatTime(hour, minute), proposal: null });
const doubtful = (hour, minute) => ({ startTime: null, proposal: formatTime(hour, minute) });

/** startTime only when the text is unambiguous; otherwise a proposal to confirm, or neither. */
export function parseTime(value) {
  const text = String(value ?? "").trim();

  // A time cell of the workbook.
  const cell = /^(\d{2}):(\d{2}):\d{2}$/.exec(text);
  if (cell) {
    const [hour, minute] = [Number(cell[1]), Number(cell[2])];
    if (hour === 0 || hour > 23 || minute > 59) return unreadable;
    return hour < 7 ? doubtful(hour + 12, minute) : exact(hour, minute);
  }

  const parts = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/(?<![a-z])([ap])\.?\s*m\b\.?/g, "$1m")
    .replace(/\bde la manana\b/g, "am")
    .replace(/\bde la (tarde|noche)\b/g, "pm")
    .replace(/\s*[:;]+\s*/g, ":")
    .replace(/(\d)\.(\d{2})/g, "$1:$2")
    .replace(/(?<![\d:])(\d{2})(\d{2})(?![\d:])/g, "$1:$2")
    .replace(/(\d)\s*(horas|hrs|hr|h)\b\.?/g, "$1")
    .split(/\s*(?:-|–|\ba\b)\s*/);
  if (parts.length > 2) return unreadable;
  const start = readClock(parts[0]);
  if (!start) {
    const misplaced = readMisplacedClock(parts[0]);
    if (!misplaced) return unreadable;
    const { startTime, proposal } = readStart(misplaced, parts[1]);
    return { startTime: null, proposal: startTime ?? proposal };
  }
  return readStart(start, parts[1]);
}

function readStart({ hour, minute, marker }, endText) {
  if (marker) return exact(marker.startsWith("m") ? 12 : to24(hour, marker), minute);
  if (hour === 0) return unreadable;
  if (hour > 12) return exact(hour, minute);

  // Range with the marker only at the end: it applies to the start unless that inverts the range.
  const end = endText ? readClock(endText) : null;
  if (end?.marker === "am" || end?.marker === "pm") {
    const startHour = to24(hour, end.marker);
    const endHour = to24(end.hour, end.marker);
    return startHour <= endHour ? exact(startHour, minute) : doubtful((startHour + 12) % 24, minute);
  }
  return doubtful(proposeHour(hour), minute);
}

/** Splits "APELLIDOS Y NOMBRES" into a proposal that the user confirms in the review file. */
export function proposeName(fullName) {
  const text = collapse(String(fullName ?? ""));
  if (text.includes(",")) {
    const [lastNames, ...rest] = text.split(",");
    return { lastNames: lastNames.trim(), firstNames: rest.join(" ").trim() };
  }
  // Particles stay with the word that follows them.
  const names = [];
  let particles = [];
  for (const word of text.split(" ").filter(Boolean)) {
    if (PARTICLES.has(normalize(word))) particles.push(word);
    else {
      names.push([...particles, word].join(" "));
      particles = [];
    }
  }
  if (particles.length) names.push(particles.join(" "));
  const lastCount = names.length > 2 ? 2 : 1;
  return { lastNames: names.slice(0, lastCount).join(" "), firstNames: names.slice(lastCount).join(" ") };
}

function proposeDocument(cell) {
  const docNumber = normalizeDocNumber(textOf(cell));
  const docType = Object.keys(DOC_PATTERNS).find((type) => DOC_PATTERNS[type].test(docNumber)) ?? null;
  return { docType, docNumber };
}

function linkedSheetName(link) {
  const location = link.replace(/^#/, "");
  const name = location.includes("!") ? location.slice(0, location.lastIndexOf("!")) : location;
  return name.replace(/^'(.*)'$/, "$1").replace(/''/g, "'");
}

function nameWords(text) {
  const words = normalize(text).split(/[^A-Z0-9]+/);
  return new Set(words.filter((word) => word.length > 2 && !PARTICLES.has(word)));
}

/** Words of the patient name found in the title of a sheet. From two on, the sheet is taken as theirs. */
function sharedWords(title, patientName) {
  const words = nameWords(patientName);
  return [...nameWords(title)].filter((word) => words.has(word)).length;
}

// "12", 12 and "12." are the same sheet number.
const sheetNumber = (value) => normalize(value).replace(/\s/g, "").replace(/\.$/, "");

const isBlank = (cell) => textOf(cell).trim() === "";
const isSessionNumber = (cell) => /^0*[1-9]\d*$/.test(textOf(cell).trim());
const isFormulaError = (text) => /^#(N\/A|[A-Z0-9/_]+[!?])$/.test(text);

function readTitle(cells, notesColumn) {
  for (const [column, cell] of cells.entries()) {
    if (column === notesColumn) continue;
    const text = normalize(valueOf(cell));
    const total = /PAQUETE DE (\d+) SESION/.exec(text)?.[1] ?? (column === 0 ? /^([1-9]\d*) SESIONES\b/.exec(text)?.[1] : null);
    if (!total && !text.startsWith("POR SESION")) continue;
    const titles = normalize(cells.map(textOf).join(" "));
    const frequency = /(\d+)\s*(?:(?:VECES|X)\s*(?:(?:POR|A LA)\s*)?|POR\s*)SEMANA/.exec(titles)?.[1];
    const block = {
      billing: total ? "package" : "per_session",
      totalSessions: total ? Number(total) : null,
      frequencyPerWeek: Number(frequency) || null,
    };
    return { column, block };
  }
  return null;
}

/**
 * Header row, or null. `fields` maps each field to its column, including the ones deduced from the
 * template (`inferred`), whose content is still to be checked. `untitled` and `unknown` have no field.
 */
function readHeader(cells) {
  const fields = {};
  const empty = [];
  const unknown = [];
  let inPlace = true;
  TEMPLATE.forEach((expected, column) => {
    const title = normalize(valueOf(cells[column]));
    if (!title || isFormulaError(title)) {
      empty.push(column);
      return;
    }
    const field = SESSION_COLUMNS.get(title);
    if (field !== expected) inPlace = false;
    if (field && fields[field] === undefined) fields[field] = column;
    else unknown.push(column);
  });
  const titled = Object.keys(fields).length;
  if (titled < (fields.date === undefined ? 3 : 2)) return null;

  const deducible = (column) => inPlace || (TEMPLATE[column] === "day" && fields.day === undefined);
  const inferred = empty.filter(deducible);
  const untitled = empty.filter((column) => !inferred.includes(column));
  for (const column of inferred) fields[TEMPLATE[column]] = column;
  return { fields, inferred, untitled, unknown };
}

function hasTypeOf(field, cell) {
  const text = textOf(cell);
  const readsAs = {
    number: () => isSessionNumber(cell),
    date: () => parseDate(text) !== null,
    time: () => Object.values(parseTime(text)).some(Boolean),
    status: () => mapStatus(text) !== null,
  };
  if (field === "day") return true;
  return readsAs[field] ? readsAs[field]() : !readsAs.date() && !readsAs.time() && !readsAs.status();
}

/** RN-21: a number, a date or time with some digit, or a status. */
function isSessionRow(cells, { number, date, time, status }) {
  return isSessionNumber(cells[number]) || [date, time].some((column) => /\d/.test(textOf(cells[column]))) || !isBlank(cells[status]);
}

/**
 * What a row says of a session, among number, date, time and status, counting only what can be read.
 * A field that the header does not locate is looked for in the columns without a known title.
 */
function readableData(cells, fields = {}) {
  const located = Object.values(fields);
  const free = cells.filter((_, column) => !located.includes(column));
  const has = (field, reads, candidates = free) =>
    (fields[field] === undefined ? candidates : [cells[fields[field]]]).some((cell) => !isBlank(cell) && reads(cell));
  return {
    number: has("number", isSessionNumber, located.includes(0) ? [] : [cells[0]]),
    date: has("date", (cell) => hasTypeOf("date", cell)),
    // A bare number says a time only under its title.
    time: has("time", (cell) => hasTypeOf("time", cell), free.filter((cell) => /\D/.test(textOf(cell).trim()))),
    status: has("status", (cell) => hasTypeOf("status", cell)),
  };
}

/** Whether the row looks like a session, even if its header is missing or cannot be used. */
function looksLikeSession(cells, fields) {
  if (fields && isSessionRow(cells, fields)) return true;
  return Object.values(readableData(cells, fields)).filter(Boolean).length > 1;
}

/**
 * RN-21 over RN-19: whether a row with title text is a session. Under a header, a number, a time or a
 * status makes it one, and so does a date unless the title is in column A, where the number would be.
 * Without a header it takes two of them. `mixed`: the row has both and one of them is not kept.
 */
function weighTitle(cells, { column }, fields) {
  const others = cells.map((cell, index) => (index === column || /SEMANA/.test(normalize(valueOf(cell))) ? null : cell));
  const { number, date, time, status } = readableData(others, fields);
  const isSession = fields ? number || time || status || (date && column !== 0) : looksLikeSession(others);
  const hasData = number || date || time || status || (fields !== undefined && isSessionRow(others, fields));
  return { isSession, mixed: hasData && (!isSession || column === 0) };
}

/** Checks the header against the rows it serves. Returns its fields, or null when they cannot be read. */
function resolveFields({ header, sheetRow }, dataRows, context) {
  const { row, sheet, errors, warnings } = context;
  const { inferred, untitled, unknown } = header;
  const fields = { ...header.fields };
  const issue = (code, column) => ({ code, row, sheet: sheet.name, sheetRow, column: COLUMN_LETTERS[column] });
  const cellsWithData = (column) => dataRows.map(({ cells }) => cells[column]).filter((cell) => !isBlank(cell));

  const lost = untitled.filter((column) => cellsWithData(column).length);
  for (const column of inferred) {
    const field = TEMPLATE[column];
    const data = cellsWithData(column);
    if (!data.every((cell) => hasTypeOf(field, cell))) {
      lost.push(column);
      delete fields[field];
    } else if (data.length) warnings.push(issue("columnInferred", column));
  }
  const sessionRows = dataRows.filter(({ cells }) => isSessionRow(cells, fields));
  lost.push(...unknown.filter((column) => sessionRows.some(({ cells }) => !isBlank(cells[column]))));
  errors.push(...lost.sort().map((column) => issue("unknownColumn", column)));

  if (fields.date !== undefined && fields.status !== undefined) return fields;
  if (!lost.length && dataRows.length) errors.push({ code: "missingHeader", row, sheetRow: dataRows[0].sheetRow });
  return null;
}

/** Every row with data and its kind: payments, header, title or data. `fields` are those of its header. */
function classifyRows(sheet) {
  let fields;
  return sheet.rows.flatMap((allCells, index) => {
    const sheetRow = index + 1;
    const cells = allCells.slice(0, TEMPLATE.length);
    if (cells.every(isBlank)) return allCells.every(isBlank) ? [] : [{ kind: "payments", sheetRow }];
    const header = readHeader(cells);
    if (header) {
      fields = header.fields;
      return [{ kind: "header", sheetRow, header }];
    }
    const title = readTitle(cells, fields?.notes);
    if (!title) return [{ kind: "data", sheetRow, cells, fields }];
    const { isSession, mixed } = weighTitle(cells, title, fields);
    return [isSession ? { kind: "data", sheetRow, cells, fields, mixed } : { kind: "title", sheetRow, title, mixed }];
  });
}

/** Data rows after `start` until the next row of one of the `limits` kinds. */
function dataRowsAfter(rows, start, limits) {
  const end = rows.findIndex(({ kind }, index) => index > start && limits.includes(kind));
  return rows.slice(start + 1, end < 0 ? undefined : end).filter(({ kind }) => kind === "data");
}

/** Text of a schedule sheet above its first header. */
function internalTitle({ rows }) {
  const own = rows.map((cells) => cells.slice(0, TEMPLATE.length));
  const header = own.findIndex(readHeader);
  return own.slice(0, header < 0 ? undefined : header).flat().map(textOf).join(" ");
}

/**
 * RN-22: the same day of 2026 for each date of 2016 (`suspects`, by row), or null unless it falls on
 * its DIA and between the dates around it in the package.
 */
function proposeDates(sessions, suspects, days) {
  const proposals = [];
  let previous = null;
  sessions.forEach(({ sheetRow, sessionDate }, index) => {
    if (sessionDate) previous = sessionDate;
    if (!suspects[sheetRow]) return;
    const date = parseDate(suspects[sheetRow].replace("2016", "2026"));
    const next = sessions.slice(index).find((session) => session.sessionDate)?.sessionDate;
    const fits = date && fallsOn(date, days[sheetRow]) && (!previous || date >= previous) && (!next || date <= next);
    proposals.push([sheetRow, fits ? date : null]);
    if (fits) previous = date;
  });
  return proposals;
}

function readSession({ cells, sheetRow }, fields, { row, errors, warnings }) {
  const read = (field) => textOf(cells[fields[field]]);
  const rawDate = read("date");
  const sessionDate = parseDate(rawDate);
  if (rawDate.trim() && !sessionDate) warnings.push({ code: "invalidDate", row, sheetRow, value: rawDate });
  const status = mapStatus(read("status"));
  if (!status) errors.push({ code: "unknownStatus", row, sheetRow, value: read("status") });
  return {
    sheetRow,
    sessionDate,
    timeText: read("time").trim() ? read("time") : null,
    therapy: collapse(read("therapy")).toUpperCase() || null,
    status,
    therapist: collapse(read("therapist")) || null,
    notes: read("notes").trim() || null,
  };
}

function readSheet(sheet, row, errors, warnings) {
  const context = { sheet, row, errors, warnings };
  const packages = [];
  const sheetRows = { titles: [], headers: [], sessions: [], withoutSession: [], paymentsOnly: [] };
  const days = {};
  const suspects = {};
  const rows = classifyRows(sheet);
  let headerSeen = false;
  let fields = null;
  let current = null;
  let lastNumber = null;
  let previousDate = null;
  // First row of a block that no header explains yet: its sessions would be lost silently.
  let unread = null;
  const closeBlock = () => {
    if (unread) errors.push({ code: "missingHeader", row, sheetRow: unread });
    unread = null;
  };
  const openPackage = (block) => {
    current = { ...block, source: `${sheet.name}#${packages.length + 1}`, sessions: [] };
    packages.push(current);
    lastNumber = null;
    previousDate = null;
  };
  const numberOf = ({ cells }) => (isSessionNumber(cells[fields.number]) ? Number(textOf(cells[fields.number])) : null);

  // RN-18: a header whose block has no title opens a package, continues the current one or is listed.
  const readNumbering = (index) => {
    if (current?.sessions.length === 0) return;
    const sessions = dataRowsAfter(rows, index, ["header", "title"]).filter(({ cells }) => isSessionRow(cells, fields));
    const first = sessions.find((session) => numberOf(session) !== null);
    if (first && numberOf(first) === 1) {
      openPackage({ billing: null, totalSessions: null, frequencyPerWeek: null, proposedTotal: 1 });
    } else if (current && sessions.length && !(first && lastNumber !== null && numberOf(first) === lastNumber + 1)) {
      warnings.push({ code: "numberingUnexpected", row, sheetRow: (first ?? sessions[0]).sheetRow });
      lastNumber = null;
    }
  };

  const readData = (dataRow) => {
    const { cells, sheetRow } = dataRow;
    if (!fields || !isSessionRow(cells, fields)) {
      if (current && !headerSeen) unread ??= sheetRow;
      sheetRows.withoutSession.push(sheetRow);
      return;
    }
    if (!current) {
      errors.push({ code: "sessionOutsidePackage", row, sheetRow });
      sheetRows.withoutSession.push(sheetRow);
      return;
    }

    const number = numberOf(dataRow);
    if (number !== null) {
      if (lastNumber !== null && number !== lastNumber + 1) warnings.push({ code: "numberingUnexpected", row, sheetRow });
      lastNumber = number;
      if (current.billing === null) current.proposedTotal = Math.max(current.proposedTotal, number);
    }

    const session = readSession(dataRow, fields, context);
    if (session.sessionDate?.startsWith("2016")) {
      suspects[sheetRow] = session.sessionDate;
      session.sessionDate = null;
    }
    if (session.sessionDate && previousDate && session.sessionDate < previousDate) {
      warnings.push({ code: "dateOutOfOrder", row, sheetRow, value: textOf(cells[fields.date]) });
    }
    previousDate = session.sessionDate ?? previousDate;
    current.sessions.push({ position: current.sessions.length + 1, ...session });
    sheetRows.sessions.push(sheetRow);
    if (!isBlank(cells[fields.day])) days[sheetRow] = valueOf(cells[fields.day]);
  };

  rows.forEach((item, index) => {
    if (item.mixed) warnings.push({ code: "titleWithSessionData", row, sheetRow: item.sheetRow });
    if (item.kind === "payments") sheetRows.paymentsOnly.push(item.sheetRow);
    else if (item.kind === "header") {
      sheetRows.headers.push(item.sheetRow);
      headerSeen = true;
      unread = null;
      fields = resolveFields(item, dataRowsAfter(rows, index, ["header"]), context);
      if (fields) readNumbering(index);
    } else if (item.kind === "title") {
      sheetRows.titles.push(item.sheetRow);
      closeBlock();
      openPackage(item.title.block);
    } else readData(item);
  });
  closeBlock();
  return {
    packages,
    sheetRows,
    rowsWithData: sheet.rows.filter((cells) => !cells.every(isBlank)).length,
    days,
    dateProposals: packages.flatMap((pack) => proposeDates(pack.sessions, suspects, days)),
  };
}

function readBase(sheets) {
  const base = sheets.find((sheet) => normalize(sheet.name) === "BASE");
  for (const [index, row] of (base?.rows ?? []).entries()) {
    const titles = row.map((cell) => normalize(valueOf(cell)));
    const columns = {
      name: titles.indexOf("APELLIDOS Y NOMBRES"),
      dni: titles.indexOf("DNI"),
      status: titles.indexOf("ESTADO"),
      schedule: titles.indexOf("CRONOGRAMA"),
      number: titles.indexOf("N°"),
      package: titles.indexOf("PAQUETE"),
    };
    if (columns.name < 0 || columns.dni < 0 || columns.status < 0) continue;
    return { columns, rows: base.rows.slice(index + 1).map((cells, i) => ({ cells, row: index + i + 2 })) };
  }
  return null;
}

/** Sheet the row links to: undefined without a link, null when it does not exist. */
function linkedSheet(sheets, cells, scheduleColumn) {
  // Plain strings also have a `link` method, so only object cells count.
  const link = [cells[scheduleColumn], ...cells].find((cell) => typeof cell === "object" && cell?.link)?.link;
  if (!link) return undefined;
  const target = linkedSheetName(link);
  return (
    sheets.find((candidate) => candidate.name === target) ??
    sheets.find((candidate) => normalize(candidate.name) === normalize(target)) ??
    null
  );
}

/** RN-26: sheets with sessions that no row of BASE links to. They are not imported. */
function findUnlinkedSheets(sheets, linked, patients) {
  return sheets.flatMap((sheet, index) => {
    if (linked.has(sheet) || normalize(sheet.name) === "BASE") return [];
    // Not readSheet: sessions that cannot be read also count.
    if (!classifyRows(sheet).some(({ kind, cells, fields }) => kind === "data" && looksLikeSession(cells, fields))) return [];

    const title = internalTitle(sheet);
    const shared = patients.map(({ row, name }) => ({ row, words: sharedWords(title, name) }));
    const most = Math.max(2, ...shared.map(({ words }) => words));
    const owners = shared.filter(({ words }) => words === most);
    const issue = { code: "unlinkedSheet", sheet: sheet.name, position: index + 1, hidden: sheet.hidden };
    // Two patients that match equally: naming one would be a guess.
    return [owners.length === 1 ? { ...issue, row: owners[0].row } : issue];
  });
}

const sessionsOf = (patient) => patient.packages.flatMap((pack) => pack.sessions);

/** Active patients of BASE with their packages, proposals for the review file and parse issues. */
export function parseWorkbook({ sheets }) {
  const patients = [];
  const errors = [];
  const warnings = [];
  const dateProposals = {};
  const usedSheets = new Set();
  const base = readBase(sheets);
  if (!base) errors.push({ code: "baseNotFound" });
  else {
    for (const [field, title] of [["number", "N°"], ["package", "PAQUETE"]]) {
      if (base.columns[field] < 0) warnings.push({ code: "baseColumnMissing", value: title });
    }
  }

  for (const { cells, row } of base?.rows ?? []) {
    const { columns } = base;
    if (normalize(valueOf(cells[columns.status])) !== "ACTIVO") continue;

    const name = collapse(textOf(cells[columns.name]));
    const sheet = linkedSheet(sheets, cells, columns.schedule);
    if (sheet === null) errors.push({ code: "sheetNotFound", row });
    if (sheet === undefined) warnings.push({ code: "noSchedule", row });

    let content = { packages: [], sheetRows: null, rowsWithData: 0, days: {} };
    if (sheet && usedSheets.has(sheet.name)) errors.push({ code: "duplicateSheet", row });
    else if (sheet) {
      usedSheets.add(sheet.name);
      const sameNumber = columns.number < 0 || sheetNumber(sheet.name) === sheetNumber(valueOf(cells[columns.number]));
      if (!sameNumber && sharedWords(internalTitle(sheet), name) < 2) warnings.push({ code: "sheetNameMismatch", row });
      const { dateProposals: dates, ...rest } = readSheet(sheet, row, errors, warnings);
      content = rest;
      for (const [sheetRow, date] of dates) dateProposals[`${sheet.name}!${sheetRow}`] = date;
      if (!content.packages.length) warnings.push({ code: "noPackages", row });
    }

    patients.push({
      row,
      name,
      sheet: sheet?.name ?? null,
      ...proposeName(name),
      ...proposeDocument(cells[columns.dni]),
      basePackage: columns.package < 0 ? null : textOf(cells[columns.package]),
      ...content,
    });
  }

  if (base) {
    const linked = new Set(base.rows.map(({ cells }) => linkedSheet(sheets, cells, base.columns.schedule)));
    warnings.push(...findUnlinkedSheets(sheets, linked, patients));
  }

  const sessions = patients.flatMap(sessionsOf);
  const therapists = [...new Set(sessions.map((session) => session.therapist).filter(Boolean))];
  const timeProposals = Object.fromEntries(
    sessions.flatMap(({ timeText }) => {
      const { proposal } = parseTime(timeText);
      return proposal ? [[timeText, proposal]] : [];
    }),
  );
  return { patients, errors, warnings, therapists, timeProposals, dateProposals };
}

const lookup = (record, key) => (record && key !== null && Object.hasOwn(record, key) ? record[key] : null);

function findClashes(patients) {
  const slots = new Map();
  for (const patient of patients) {
    for (const session of sessionsOf(patient)) {
      const who = session.professionalId ?? normalize(session.therapist);
      if (session.status === "rescheduled" || !who || !session.sessionDate || !session.startTime) continue;
      const key = JSON.stringify([who, session.sessionDate, session.startTime]);
      slots.set(key, [...(slots.get(key) ?? []), { row: patient.row, sheetRow: session.sheetRow }]);
    }
  }
  return [...slots.values()]
    .filter((sessions) => new Set(sessions.map((session) => session.row)).size > 1)
    .map((sessions) => ({ code: "therapistClash", sessions }));
}

/** RN-06: the packages with a pending session; without any, only the last one. */
function packagesInCourse(packages) {
  const pending = packages.filter((pack) => pack.sessions.some((session) => session.status === "pending"));
  return pending.length ? pending : packages.slice(-1);
}

/** RN-18: billing and total written in the review for a block without title, or null when incomplete. */
function confirmedPackage(entry) {
  const { billing, totalSessions = null } = entry ?? {};
  const complete =
    billing === "package" ? Number.isInteger(totalSessions) && totalSessions > 0 : billing === "per_session" && totalSessions === null;
  return complete ? { billing, totalSessions } : null;
}

/** RN-24: where every row with data of the sheet went. */
function reconcile({ row, rowsWithData, sheetRows, packages }) {
  const inCourse = packagesInCourse(packages);
  return {
    row,
    rowsWithData,
    titles: sheetRows?.titles.length ?? 0,
    headers: sheetRows?.headers.length ?? 0,
    // Counted on what would be written, so a lost session does not add up.
    sessions: packages.reduce((sum, pack) => sum + pack.sessions.length, 0),
    withoutSession: sheetRows?.withoutSession ?? [],
    paymentsOnly: sheetRows?.paymentsOnly.length ?? 0,
    packages: packages.map((pack, index) => ({
      block: index + 1,
      sessions: pack.sessions.length,
      inCourse: inCourse.includes(pack),
      pendingWithoutDate: pack.sessions.filter((session) => session.status === "pending" && !session.sessionDate).length,
    })),
  };
}

/** RN-26: whether PAQUETE of BASE describes one of the packages in course. */
function matchesBase(basePackage, packages) {
  const text = normalize(basePackage);
  const total = Number(/^(\d+) SESIONES$/.exec(text)?.[1]);
  return packagesInCourse(packages).some((pack) =>
    pack.billing === "per_session" ? text === "POR SESION" : pack.billing === "package" && pack.totalSessions === total,
  );
}

/**
 * Applies the review file and validates what would be written.
 * @param professionalIds ids of the app_users accounts that may be linked as therapist (RN-14), or null
 *   when they could not be read (RN-27): the links of the review are then taken without checking them.
 */
export function applyReview(parsed, review, professionalIds) {
  const allowed = professionalIds && new Set(professionalIds);
  const canLink = (id) => Boolean(id) && (!allowed || allowed.has(id));
  const errors = [...parsed.errors];
  const warnings = [...parsed.warnings];
  const reconciliation = [];
  const documents = new Set();
  let unlinkedSessions = 0;

  for (const [text, id] of Object.entries(review.therapists ?? {})) {
    if (id && !canLink(id)) errors.push({ code: "invalidProfessional", value: text });
  }

  const patients = parsed.patients.map((proposal) => {
    const { row } = proposal;
    const person = { ...proposal, ...review.patients?.[row] };
    person.docNumber = normalizeDocNumber(person.docNumber);
    if (!person.firstNames?.trim() || !person.lastNames?.trim()) errors.push({ code: "missingName", row });
    if (!DOC_PATTERNS[person.docType]?.test(person.docNumber)) errors.push({ code: "invalidDocument", row });
    else {
      const document = `${person.docType} ${person.docNumber}`;
      if (documents.has(document)) errors.push({ code: "duplicateDocument", row });
      documents.add(document);
    }

    person.packages = proposal.packages.map((read, index) => {
      const pack = { ...read };
      if (read.billing === null) {
        const confirmed = confirmedPackage(lookup(review.packages, read.source));
        if (confirmed) Object.assign(pack, confirmed);
        else errors.push({ code: "packageUnconfirmed", row, block: index + 1 });
      }

      const sessions = read.sessions.map((session) => {
        const { sheetRow, timeText, therapist } = session;
        const day = proposal.days[sheetRow];
        const dateKey = `${proposal.sheet}!${sheetRow}`;
        let { sessionDate } = session;
        if (Object.hasOwn(parsed.dateProposals, dateKey)) {
          const written = lookup(review.dates, dateKey);
          // Only YYYY-MM-DD: any other form could be read with day and month swapped.
          sessionDate = written && parseDate(written) === written ? written : null;
          if (!sessionDate) warnings.push({ code: "suspectYear", row, sheetRow });
        }
        if (sessionDate && day !== undefined && !fallsOn(sessionDate, day)) {
          warnings.push({ code: "weekdayMismatch", row, sheetRow, value: day });
        }

        const id = lookup(review.therapists, therapist);
        const professionalId = canLink(id) ? id : null;
        if (!professionalId) unlinkedSessions += 1;

        const confirmed = lookup(review.times, timeText);
        const startTime =
          parseTime(timeText).startTime ?? (/^([01]\d|2[0-3]):[0-5]\d$/.test(confirmed) ? confirmed : null);
        if (timeText && !startTime) warnings.push({ code: "unresolvedTime", row, sheetRow, value: timeText });
        return { ...session, sessionDate, professionalId, startTime };
      });

      const scheduled = sessions.filter((session) => session.status !== "rescheduled").length;
      if (pack.billing === "package" && scheduled > pack.totalSessions) {
        warnings.push({ code: "packageExceeded", row, block: index + 1, value: `${scheduled}/${pack.totalSessions}` });
      }
      return { ...pack, sessions };
    });

    if (person.basePackage !== null && !matchesBase(person.basePackage, person.packages)) {
      warnings.push({ code: "basePackageMismatch", row, value: person.basePackage });
    }
    const rows = reconcile(person);
    const total = rows.titles + rows.headers + rows.sessions + rows.withoutSession.length + rows.paymentsOnly;
    if (total !== rows.rowsWithData) errors.push({ code: "unreconciled", row });
    reconciliation.push(rows);
    return person;
  });

  warnings.push(...findClashes(patients));
  return { patients, errors, warnings, unlinkedSessions, reconciliation };
}
