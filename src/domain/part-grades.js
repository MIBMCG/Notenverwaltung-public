import { SCHEMA_MODES, findById } from './state.js';
import { isCanonicalTerm } from './assessments.js';

function validPartValue(schemaMode, value) {
  if (!Number.isInteger(value)) return false;
  if (schemaMode === SCHEMA_MODES.UPPERSEC) return value >= 0 && value <= 15;
  return schemaMode === SCHEMA_MODES.GRADES && value >= 1 && value <= 6;
}

export function normalizePartGrades(entries, schemaMode, studentIds) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  const grades = [];
  for (const entry of entries) {
    if (!entry || !studentIds.has(entry.studentId) || typeof entry.term !== 'string' ||
        !isCanonicalTerm(entry.term) || !['AT', 'ST'].includes(entry.part) ||
        !validPartValue(schemaMode, entry.value)) continue;
    const { studentId, term, part, value } = entry;
    const key = JSON.stringify([studentId, term, part]);
    if (seen.has(key)) continue;
    seen.add(key);
    grades.push({ studentId, term, part, value });
  }
  return grades;
}

export function getPartGrade(course, studentId, term, part) {
  const entry = course?.partGradeOverrides?.find(item =>
    item.studentId === studentId && item.term === term && item.part === part
  );
  return entry && validPartValue(course.schemaMode, entry.value) ? entry.value : null;
}

export function setPartGrade(state, courseId, studentId, term, part, value) {
  const course = findById(state.courses, courseId);
  if (!course || course.archivedAt) throw new Error('Teilnoten sind nur in aktiven Kursen erlaubt.');
  if (!findById(state.students, studentId)) throw new Error('Unbekannte Person.');
  if (!course.enrollments?.some(item => item.studentId === studentId && item.withdrawn !== true)) {
    throw new Error('Die Person ist nicht in diesem Kurs eingeschrieben.');
  }
  if (typeof term !== 'string' || !isCanonicalTerm(term)) throw new Error('Ungültiges Halbjahr.');
  if (part !== 'AT' && part !== 'ST') throw new Error('Die Teilnote muss zu AT oder ST gehören.');
  if (value !== null && !validPartValue(course.schemaMode, value)) {
    const range = course.schemaMode === SCHEMA_MODES.UPPERSEC ? '0 bis 15' : '1 bis 6';
    throw new Error('Die Teilnote muss ganzzahlig im Bereich ' + range + ' liegen.');
  }
  if (!Array.isArray(course.partGradeOverrides)) course.partGradeOverrides = [];
  const index = course.partGradeOverrides.findIndex(item =>
    item.studentId === studentId && item.term === term && item.part === part
  );
  if (value === null) {
    if (index >= 0) course.partGradeOverrides.splice(index, 1);
  } else {
    const grade = { studentId, term, part, value };
    if (index >= 0) course.partGradeOverrides[index] = grade;
    else course.partGradeOverrides.push(grade);
  }
  return value;
}
