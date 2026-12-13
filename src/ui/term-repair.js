import { isCanonicalTerm } from '../domain/assessments.js';
import { getSettingsForCourse } from '../domain/course-settings.js';
import { getNumericScoreForEntry, isValidRawForCourse } from '../domain/grading.js';
import { ensureStateShape } from '../domain/migrations.js';
import { SCHEMA_MODES, SCORE_STATUS } from '../domain/state.js';
import { resolveAssessmentTermFromDateValue, resolveSchoolYearBoundaries } from '../domain/terms.js';
import { calendarDateToLocalDate, parseCalendarDate } from '../formatting/date-time.js';
import { downloadBlobFile } from '../infrastructure/downloads.js';
import { validateImportedState, validateRawTermResults, validateRawUpperSecContexts } from '../transfer/import-validation.js';

const clone = value => JSON.parse(JSON.stringify(value));
const invalid = () => new Error('Die Halbjahre lassen sich nicht eindeutig an einer Kopie reparieren.');

function calendarDate(value) {
  if (typeof value !== 'string' || value.trim() !== value) return null;
  return calendarDateToLocalDate(parseCalendarDate(value));
}

function targetTerm(date, course, raw) {
  const parsed = calendarDate(date);
  return parsed && resolveAssessmentTermFromDateValue(parsed, course, getSettingsForCourse(course, raw));
}

function validate(state) {
  validateRawTermResults(state);
  validateRawUpperSecContexts(state);
  validateImportedState(state);
}

export function findRepairableTerms(raw) {
  const courses = new Map(raw.courses.map(course => [course.id, course]));
  const affected = [];
  // Nur die exakt nachvollzogenen Altwerte aus der normalen Importprüfung
  // ausnehmen. Die übrigen Rohdaten vor jeder Migration prüfen.
  const assessments = raw.assessments.map(assessment => {
    const { id, term, date, termAssignment, scores } = assessment;
    const course = courses.get(assessment.courseId);
    if (!Object.values(SCHEMA_MODES).includes(course?.schemaMode) ||
        !scores || typeof scores !== 'object' || Array.isArray(scores)) throw invalid();
    const settings = getSettingsForCourse(course, raw);
    for (const score of Object.values(scores)) {
      if (!Object.values(SCORE_STATUS).includes(score?.status)) throw invalid();
      if (course.schemaMode === SCHEMA_MODES.GRADES && score.status === SCORE_STATUS.VALID &&
          String(score.valueRaw ?? '').trim() && !isValidRawForCourse(score.valueRaw, course, settings)) throw invalid();
    }
    if (typeof term === 'string' && isCanonicalTerm(term)) return assessment;
    if (course.archivedAt || termAssignment !== 'auto') throw invalid();
    const parsed = calendarDate(date);
    const boundaries = resolveSchoolYearBoundaries(parsed, course, settings);
    if (!boundaries || term !== String(boundaries.schoolYearStartYear) + (parsed >= boundaries.h2Start ? '-H2' : '-H1')) {
      throw invalid();
    }
    affected.push({ assessmentId: id, date, term });
    return { ...assessment, date: null, term: null };
  });
  validate({ ...raw, assessments });
  return affected;
}

// Eine normale Wiederherstellung darf Standardfelder ergänzen, aber keine
// vorhandenen Einträge verwerfen oder bereits gespeicherte Werte überschreiben.
function retained(before, after) {
  if (before === after) return true;
  if (!before || !after || typeof before !== 'object' || typeof after !== 'object') return false;
  if (Array.isArray(before) !== Array.isArray(after) ||
      (Array.isArray(before) && before.length !== after.length)) return false;
  return Object.keys(before).every(key => Object.prototype.hasOwnProperty.call(after, key) && retained(before[key], after[key]));
}

function checkMigration(copy) {
  const migrated = ensureStateShape(clone(copy), () => new Date(), { getSettingsForCourse, resolveAssessmentTermFromDateValue });
  validate(migrated);
  if (!retained(copy.students, migrated.students) || !retained(copy.courses, migrated.courses) ||
      copy.assessments.length !== migrated.assessments.length) throw invalid();
  const courses = new Map(copy.courses.map(course => [course.id, course]));
  for (const [index, assessment] of copy.assessments.entries()) {
    const course = courses.get(assessment.courseId);
    const scores = { ...assessment.scores };
    // Bei älteren Sek-II-Noten ergänzt die Migration die Zahl aus dem
    // Rohwert. Nur für den Vergleich nachrechnen, nichts davon exportieren.
    if (course.schemaMode === SCHEMA_MODES.UPPERSEC) {
      for (const [id, score] of Object.entries(scores)) {
        if (score.valueNumeric === null && score.status === SCORE_STATUS.VALID) {
          scores[id] = { ...score, valueNumeric: getNumericScoreForEntry(score, course, copy.settings) };
        }
      }
    }
    if (!retained({ ...assessment, scores }, migrated.assessments[index])) throw invalid();
  }
}

export function repairTermCopy(raw, datesById) {
  const affected = findRepairableTerms(raw);
  if (!affected.length || Object.keys(datesById).length !== affected.length) throw invalid();
  const copy = clone(raw);
  const assessments = new Map(copy.assessments.map(item => [item.id, item]));
  for (const { assessmentId } of affected) {
    if (!Object.prototype.hasOwnProperty.call(datesById, assessmentId)) throw invalid();
    const assessment = assessments.get(assessmentId);
    const course = copy.courses.find(item => item.id === assessment.courseId);
    const date = datesById[assessmentId];
    const term = targetTerm(date, course, copy);
    if (!term) throw invalid();
    assessment.date = date;
    assessment.term = term;
  }
  validate(copy);
  checkMigration(copy);
  const unchanged = copy.assessments.map((item, index) => {
    if (!Object.prototype.hasOwnProperty.call(datesById, item.id)) return item;
    const { date, term } = raw.assessments[index];
    return { ...item, date, term };
  });
  if (JSON.stringify({ ...copy, assessments: unchanged }) !== JSON.stringify(raw)) throw invalid();
  return copy;
}

const displayDate = value => value.split('-').reverse().join('.');
const download = (text, filename) => downloadBlobFile(text, 'application/json;charset=utf-8', filename);

export function mountTermRepair(panel, source, storage) {
  const section = document.createElement('div');
  panel.appendChild(section);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  panel.appendChild(status);

  function add(tag, text, parent = section) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (tag === 'button') node.type = 'button';
    parent.appendChild(node);
    return node;
  }

  let raw = null, password = null, selected = null;
  const rows = [];
  const ttl = storage.getSessionTimeoutMinutes() * 60000;
  const deadline = Date.now() + ttl;
  const timer = setTimeout(cancel, ttl);
  const events = ['sessionCleared', 'pagehide', 'storage'];
  for (const event of events) window.addEventListener(event, cancel);

  function finish(message) {
    if (!source) return;
    source = raw = password = selected = null;
    clearTimeout(timer);
    for (const event of events) window.removeEventListener(event, cancel);
    for (const input of section.querySelectorAll('input')) input.value = '';
    rows.length = 0;
    preview.replaceChildren();
    section.replaceChildren();
    status.textContent = message;
  }

  function cancel() {
    finish('Reparatur beendet. Der Browserbestand wurde nicht ersetzt.');
  }

  function current() {
    try {
      if (source && Date.now() < deadline && source.isCurrent() && panel.parentNode &&
          (!selected || file.files[0] === selected) &&
          rows.every(row => !row.input.disabled || row.date === row.input.value)) return true;
    } catch (_) { /* Auch bei nicht mehr lesbarem Browserspeicher abbrechen. */ }
    cancel();
    return false;
  }

  add('h3', 'Halbjahre an einer Kopie prüfen');
  add('p', 'Sichere zuerst das verschlüsselte Original. Wähle anschließend genau diese Datei und gib das bisherige Passwort noch einmal ein. Der Browserbestand bleibt gesperrt.');
  const save = add('button', 'Verschlüsselten Originalbestand sichern');
  const verify = add('div', '');
  verify.hidden = true;
  const file = add('input', '', add('label', 'Gesicherte Originaldatei ', add('p', '', verify)));
  file.type = 'file';
  file.id = 'term-repair-file';
  file.accept = '.json';
  file.addEventListener('cancel', cancel);
  file.addEventListener('change', () => { if (selected || !file.files.length) cancel(); });
  const secret = add('input', '', add('label', 'Passwort der Originaldatei ', add('p', '', verify)));
  secret.id = 'term-repair-password';
  secret.type = 'password';
  secret.autocomplete = 'off';
  const open = add('button', 'Originalkopie prüfen', verify);
  const preview = add('div', '');
  add('button', 'Reparatur abbrechen').addEventListener('click', cancel);

  save.addEventListener('click', () => {
    if (!current() || save.disabled) return;
    try {
      download(source.text, 'notenverwaltung_original.enc.json');
      verify.hidden = false;
      file.focus();
    } catch (_) { status.textContent = 'Download fehlgeschlagen. Bitte erneut versuchen.'; }
  });

  open.addEventListener('click', async () => {
    if (!current() || verify.hidden || open.disabled) return;
    if (!file.files[0] || !secret.value) {
      status.textContent = 'Bitte wähle die gesicherte Datei und gib das Passwort ein.';
      return;
    }
    save.disabled = open.disabled = file.disabled = secret.disabled = true;
    selected = file.files[0];
    password = secret.value;
    secret.value = '';
    status.textContent = 'Datei wird geprüft …';
    try {
      const text = await selected.text();
      if (!current()) return;
      if (text !== source.text) return finish('Die Datei stimmt nicht mit dem gesicherten Original überein. Bitte starte erneut.');
      const decrypted = await storage.importStateEncryptedFromText(text, password);
      if (!current()) return;
      raw = decrypted;
    } catch (_) {
      return finish('Die Originalkopie konnte nicht geöffnet werden. Prüfe Datei und Passwort und starte erneut.');
    }
    try {
      const affected = findRepairableTerms(raw);
      if (!affected.length) throw invalid();
      verify.hidden = true;
      status.textContent = '';
      add('p', 'Wähle für jede Leistung das richtige Datum. Prüfe alle Änderungen vor dem Download. Die neue Datei verwendet dasselbe Passwort.', preview);
      for (const { assessmentId, date, term } of affected) {
        const assessment = raw.assessments.find(item => item.id === assessmentId);
        const course = raw.courses.find(item => item.id === assessment.courseId);
        const row = add('fieldset', '', preview);
        add('legend', course.name + ' · ' + assessment.title, row);
        add('p', 'Bisher ' + displayDate(date) + ' · ' + term, row);
        const input = add('input', '', add('label', 'Neues Datum ', row));
        input.type = 'date';
        const result = add('p', 'Datum noch offen', row);
        result.setAttribute('aria-live', 'polite');
        const entry = { assessmentId, input, date: null };
        rows.push(entry);
        input.addEventListener('input', () => {
          if (!current() || input.disabled) return;
          const next = targetTerm(input.value, course, raw);
          entry.date = next ? input.value : null;
          result.textContent = next ? 'Neu ' + displayDate(input.value) + ' · ' + next : 'Bitte wähle ein gültiges Datum mit vierstelligem Schuljahr.';
          output.disabled = rows.some(item => !item.date);
        });
      }
      const output = add('button', 'Reparierte Kopie herunterladen', preview);
      output.disabled = true;
      output.addEventListener('click', async () => {
        if (!current() || output.disabled) return;
        if (rows.some(row => row.date !== row.input.value)) return cancel();
        output.disabled = true;
        for (const row of rows) row.input.disabled = true;
        status.textContent = 'Kopie wird verschlüsselt und erneut geprüft …';
        try {
          const dates = Object.fromEntries(rows.map(row => [row.assessmentId, row.date]));
          const copy = repairTermCopy(raw, dates);
          const expected = JSON.stringify(copy);
          const encrypted = await storage.exportStateEncrypted(password, copy);
          if (!current()) return;
          const checked = await storage.importStateEncryptedFromText(encrypted, password);
          if (!current()) return;
          if (JSON.stringify(checked) !== expected) throw invalid();
          download(encrypted, 'notenverwaltung_repariert.enc.json');
          finish('Download der reparierten Kopie gestartet. Bewahre das Original getrennt auf und teste die Wiederherstellung in einem eigenen Browserprofil.');
        } catch (_) {
          finish('Die Kopie konnte nicht sicher erstellt werden. Bewahre das Original auf.');
        }
      });
      rows[0].input.focus();
    } catch (_) {
      finish('Dieser Bestand lässt sich hier nicht eindeutig reparieren. Bewahre die Originaldatei auf.');
    }
  });
  return cancel;
}
