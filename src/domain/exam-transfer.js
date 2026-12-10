import { SCHEMA_MODES, SCORE_STATUS, isKnownWrittenCategory } from './state.js';
import { findEnrollment, resolveUpperSecWrittenCategoryId } from './courses.js';
import { getSettingsForCourse } from './course-settings.js';
import { resolveUpperSecGradingContext, resolveEffectiveCategoryWeights } from './grading.js';
import { evaluate, examMapping, sameExamData } from './exam-marking.js';
import { compareRow, examStudentName, snapshotFor, validateSheet } from './exam-sheet.js';

export function isAssessmentNotScheduledForStudent(course,assessment,studentId,settings) {
  if (!course || !assessment?.term || !studentId) return false;
  const context = resolveUpperSecGradingContext(course,studentId,assessment.term,settings);
  if (context.status !== 'general-only' ||
      !settings?.categories?.some(c => c?.active && c.id === assessment.categoryId)) return false;
  return !resolveEffectiveCategoryWeights(course,studentId,assessment.term,settings)
    .some(w => w.categoryId === assessment.categoryId);
}

export function isWrittenTarget(course,assessment,settings) {
  if (!course || !assessment || course.id !== assessment.courseId) return false;
  const category=settings?.categories?.find(c=>c?.id===assessment.categoryId);
  if (!category || category.active===false) return false;
  // Sek I kann neben der gespeicherten Rolle weitere schriftliche Kategorien führen.
  if (course.schemaMode===SCHEMA_MODES.GRADES && isKnownWrittenCategory(category)) return true;
  return [SCHEMA_MODES.GRADES,SCHEMA_MODES.UPPERSEC].includes(course.schemaMode) &&
    resolveUpperSecWrittenCategoryId(settings,course)===category.id;
}

function target(state,id) {
  const assessment = state.assessments.find(a => a.id === id);
  const course = state.courses.find(c => c.id === assessment?.courseId);
  if (!assessment?.correction || !course) throw new Error('Klausur, Bogen oder Kurs nicht mehr vorhanden.');
  return {course,assessment,settings:getSettingsForCourse(course,state)};
}

function exclusion(context,enrollment,row,cell,result,invalid) {
  const {course,assessment,settings,student} = context;
  if (course.archivedAt) return 'Archivierter Kurs';
  if (!student || !enrollment || enrollment.withdrawn) return 'Nicht angemeldet';
  if (isAssessmentNotScheduledForStudent(course,assessment,student.id,settings)) return 'Nicht vorgesehen';
  if (cell?.status === SCORE_STATUS.MISSING) return 'Fehlt';
  if (cell?.status === SCORE_STATUS.EXCUSED) return 'Entschuldigt';
  if (cell && cell.status !== SCORE_STATUS.VALID) return 'Ungültiger Zellstatus';
  if (invalid) return invalid;
  if (!assessment.correction.profile.reviewed) return 'Schema zuerst prüfen und bestätigen';
  if (!row) return 'Noch keine Korrektur';
  if (result.final == null) return result.errors[0] || 'Offen – ' + result.open.join(', ');
  return null;
}

export function previewTransfer(state,assessmentId,studentIds) {
  if (!Array.isArray(studentIds) || new Set(studentIds).size !== studentIds.length)
    throw new Error('Bitte die Personenauswahl prüfen.');
  const context = target(state,assessmentId);
  const {course,assessment,settings} = context;
  const sheet = assessment.correction;
  const invalid = validateSheet(sheet)[0] ||
    ((course.schemaMode === SCHEMA_MODES.GRADES) !== (sheet.profile.kind === 'sek1') ? 'Schulstufe prüfen' : null);
  const rows = new Map(sheet.rows.map(r => [r.studentId,r]));
  const students = new Map(state.students.map(s => [s.id,s]));
  const written = isWrittenTarget(course,assessment,settings);
  // Früher konnten alle aktiven Sek-I-Kategorien bestätigte Bögen enthalten.
  // Deren Druck darf keine erneute Notenübernahme ermöglichen.
  const legacyCategory = course.schemaMode === SCHEMA_MODES.GRADES &&
    settings.categories?.some(c => c.id === assessment.categoryId && c.active !== false);
  const items = studentIds.map(studentId => {
    const student = students.get(studentId);
    const enrollment = findEnrollment(course,studentId);
    const row = rows.get(studentId) ?? null;
    const cell = assessment.scores?.[studentId] ?? null;
    const result = row && !invalid ? evaluate(sheet,row,settings) : null;
    const excluded = exclusion({...context,student},enrollment,row,cell,result,invalid);
    const reason = excluded || (written ? null : 'Schriftliche Zuordnung prüfen');
    const printEligible = !excluded && (written || !!(legacyCategory && row?.lastAccepted));
    const previous = cell?.valueRaw == null || String(cell.valueRaw).trim() === '' ? null : String(cell.valueRaw);
    const changed = !invalid && row && compareRow(context,row).cellChanged;
    return {
      studentId,studentName:examStudentName(student),courseName:course.name,assessmentTitle:assessment.title,
      previous,next:reason ? null : String(result.final),reason,printEligible,
      overwrite:!!(previous !== null || cell?.valueNumeric != null || changed),
      row,cell,writtenExamSubjectQ4:enrollment?.writtenExamSubjectQ4 === true
    };
  });
  // Detach every input from mutable state, including feedback and the previous acceptance.
  return JSON.parse(JSON.stringify({
    assessmentId,studentIds,items,courseId:course.id,categoryId:assessment.categoryId,
    term:assessment.term,date:assessment.date,upperSecContext:course.upperSecContext,
    profile:sheet.profile,tasks:sheet.tasks,gradeMapping:examMapping(sheet.profile,settings)
  }));
}

export function applyTransfer(candidate,approvedPreview,instant) {
  const {assessmentId,studentIds} = approvedPreview;
  const current = previewTransfer(candidate,assessmentId,studentIds);
  if (!sameExamData(current,approvedPreview))
    throw new Error('Die Vorschau hat sich geändert. Bitte Auswahl und Noten erneut bestätigen.');
  const context = target(candidate,assessmentId);
  const {assessment} = context;
  // Prepare all snapshots before modifying even the first cell of the candidate.
  const changes = current.items.filter(item => !item.reason).map(({studentId}) => {
    const student = candidate.students.find(s => s.id === studentId);
    const row = assessment.correction.rows.find(r => r.studentId === studentId);
    return {row,snapshot:snapshotFor({...context,student},row,instant)};
  });
  if (!changes.length) throw new Error('Keine übernehmbare Note ausgewählt.');
  if (!assessment.scores) assessment.scores = {};
  for (const {row,snapshot} of changes) {
    assessment.scores[row.studentId] = {...snapshot.cell};
    row.lastAccepted = snapshot;
  }
  return changes.length;
}
