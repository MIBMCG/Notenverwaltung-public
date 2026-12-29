import { generateId, findById, SCHEMA_MODES } from './state.js';
import { effectiveCourseYear, studentHasArchivedCourseReference } from './courses.js';

export function suggestNextHomeClass(value) {
  const match = /^([5-9])([a-zA-Z])$/.exec(String(value || '').trim());
  return match ? String(Number(match[1]) + 1) + match[2] : '';
}

function schoolYear(state, course) {
  const level = course.schemaMode === SCHEMA_MODES.UPPERSEC ? 'seckII' : 'seckI';
  return Number(state.settings?.halfYearSettings?.[level]?.schoolYearStartYear);
}

function homeClassYear(state, course) {
  // Bei der Reaktivierung wandert der erste Archivstand in die Kurshistorie.
  const year = course.archiveSnapshot?.homeClassYear ??
    course.archiveHistory?.find(entry => entry.snapshot?.homeClassYear)?.snapshot.homeClassYear;
  return Number.isInteger(year) && year > 0 ? year : effectiveCourseYear(state, course);
}

// Nur aktuelle Einschreibungen ändern. Ein Kursname ist kein Beleg für die Stammklasse.
export function homeClassRoster(state) {
  const roster = new Map();
  for (const course of state.courses || []) {
    if (course.archivedAt || homeClassYear(state, course) !== schoolYear(state, course)) continue;
    for (const enrollment of course.enrollments || []) {
      if (enrollment.withdrawn) continue;
      if (!roster.has(enrollment.studentId)) roster.set(enrollment.studentId, []);
      roster.get(enrollment.studentId).push(enrollment);
    }
  }
  return roster;
}

export function correctHomeClasses(state, source, target, ids) {
  const destination = String(target || '').trim();
  if (!source || !destination || destination === source || !ids.length) {
    throw new Error('Bitte eine andere Zielklasse und mindestens eine Person auswählen.');
  }
  const roster = homeClassRoster(state);
  const selected = new Set(ids);
  const students = state.students.filter(student => selected.has(student.id));
  if (students.length !== selected.size || students.some(s => s.homeClass !== source || !roster.has(s.id))) {
    throw new Error('Die Klassenzuordnung hat sich geändert. Bitte die Vorschau erneut öffnen.');
  }
  for (const student of students) {
    student.homeClass = destination;
    for (const enrollment of roster.get(student.id)) {
      if (!enrollment.homeClassAtEnrollment || enrollment.homeClassAtEnrollment === source) {
        enrollment.homeClassAtEnrollment = destination;
      }
    }
  }
}

// Die Zuordnung im Archiv hat Vorrang vor später ergänzten Anmeldedaten.
export function reportHomeClass(state, student, courses, term, currentTermForCourse) {
  const requested = term ? Number(term.slice(0, 4)) : null;
  const byYear = new Map();
  const currentYears = [];
  for (const course of courses) {
    // Aktive CSV-Kurse ohne eigenes Jahr folgen denselben Stichtagen wie ihre Leistungen.
    const undated = !course.archivedAt && !(Number(course.schoolYearStartYear) > 0);
    const todayTerm = undated ? currentTermForCourse?.(course) : null;
    const currentYear = todayTerm ? Number(todayTerm.slice(0, 4)) : schoolYear(state, course);
    currentYears.push(currentYear);
    const year = undated ? currentYear : homeClassYear(state, course);
    if (!year || (requested && requested !== year)) continue;
    if (!byYear.has(year)) byYear.set(year, { current: false, classes: new Set() });
    const entry = byYear.get(year);
    if (!course.archivedAt && year === currentYear) {
      entry.current = true;
      continue;
    }
    const frozen = course.archiveSnapshot?.enrollments;
    const enrollment = (Array.isArray(frozen) && frozen.find(e => e?.studentId === student.id)) ||
      course.enrollments?.find(e => e.studentId === student.id);
    if (enrollment?.homeClassAtEnrollment) entry.classes.add(enrollment.homeClassAtEnrollment);
  }
  const current = student.homeClass || '–';
  if (!byYear.size) {
    if (!requested) return current;
    // Ohne Kurs fehlt die Schulstufe. Nur das jüngste eingestellte Jahr gilt dann als aktuell.
    const years = courses.length
      ? currentYears
      : Object.values(state.settings?.halfYearSettings || {}).map(level => Number(level?.schoolYearStartYear));
    return requested === Math.max(...years.filter(Number.isInteger)) ? current : '–';
  }
  return [...byYear].sort(([a], [b]) => b - a).map(([year, entry]) => {
    const label = entry.current ? current : entry.classes.size === 1 ? [...entry.classes][0] : '–';
    return byYear.size === 1 ? label : label + ' (' + year + '/' + String(year + 1).slice(-2) + ')';
  }).join(' · ');
}

export function createStudent({ id = null, lastName, firstName, birthDate = null, homeClass = '' }) {
  return {
    id: id || generateId('stu'),
    lastName: lastName || '',
    firstName: firstName || '',
    birthDate: birthDate || null,
    // Stammklasse des Schülers (z. B. "9a").
    homeClass: homeClass || ''
  };
}

export function findStudentById(state, studentId) {
  return findById(state.students, studentId);
}

export function addStudentToState(state, student) {
  state.students.push(student);
}

export function removeStudentFromState(state, studentId) {
  if (!studentId) return;
  if (studentHasArchivedCourseReference(state, studentId)) return false;
  // Schüler aus globaler Liste entfernen
  state.students = state.students.filter(s => s.id !== studentId);

  // Schüler aus allen Kursen ausbuchen
  for (const c of state.courses) {
    if (Array.isArray(c.enrollments)) {
      c.enrollments = c.enrollments.filter(e => e.studentId !== studentId);
    }
    if (Array.isArray(c.termResults)) {
      c.termResults = c.termResults.filter(result => result.studentId !== studentId);
    }
    if (Array.isArray(c.partGradeOverrides)) {
      c.partGradeOverrides = c.partGradeOverrides.filter(result => result.studentId !== studentId);
    }
  }

  // Schüler aus allen Leistungs-Einträgen entfernen
  for (const asm of state.assessments) {
    if (asm.correction?.rows) {
      asm.correction.rows = asm.correction.rows.filter(row => row.studentId !== studentId);
    }
    if (asm.scores && Object.prototype.hasOwnProperty.call(asm.scores, studentId)) {
      delete asm.scores[studentId];
    }
  }
  return true;
}
