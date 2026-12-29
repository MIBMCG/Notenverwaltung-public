import { columnModes } from '../domain/assessment-column-order.js';
import { sameExamData } from '../domain/exam-marking.js';
import { validateRawCorrections } from '../domain/exam-sheet.js';
import { SCHEMA_MODES, UPPERSEC_COURSE_TYPES, QUALIFICATION_YEARS } from '../domain/state.js';
import { normalizeAssessmentTerm } from '../domain/assessments.js';
import { normalizePartGrades } from '../domain/part-grades.js';
import { getSettingsForCourse } from '../domain/course-settings.js';
import { parseAssessmentDateValue, resolveAssessmentTermFromDateValue } from '../domain/terms.js';
import { courseImportScope, courseYearScope } from '../domain/courses.js';
import { parseCalendarDate, parseInstant } from '../formatting/date-time.js';
import { validateCsvStudentIdentity } from './csv-import-rules.js';

// On the import copy, complete only period groups absent from legacy backups.
// Course identity and assessment periods must use these dates before migration.
export function supplementMissingImportPeriods(raw, currentState) {
  if (!raw?.settings || typeof raw.settings !== 'object' || Array.isArray(raw.settings)) return;
  for (const key of ['halfYearSettings', 'halfYearNames']) {
    if (raw.settings[key] == null) raw.settings[key] = {};
    if (typeof raw.settings[key] !== 'object' || Array.isArray(raw.settings[key])) continue;
    for (const level of ['seckI', 'seckII']) {
      const local = currentState.settings?.[key]?.[level];
      if (raw.settings[key][level] == null && local) {
        raw.settings[key][level] = JSON.parse(JSON.stringify(local));
      }
    }
  }
}

// Legacy single-course exports referenced a predecessor omitted from the
// file. Keep full-backup validation strict when no archive file was selected.
export function prepareSingleArchiveImport(state, legacyArchiveFile) {
  const course = state?.courses?.length === 1 && state.courses[0];
  if (typeof course?.archivedAt !== 'string' || !course.archivedAt || !course.archiveSnapshot) return { state };
  const predecessor = legacyArchiveFile && course.carriedForwardFromCourseId || state.archiveExport?.predecessorId;
  if (typeof predecessor !== 'string' || !predecessor.trim() || predecessor === course.id ||
      (course.carriedForwardFromCourseId != null && (!legacyArchiveFile || course.carriedForwardFromCourseId !== predecessor))) return { state };
  const { archiveExport, ...portable } = state;
  return { state: { ...portable, courses: [{ ...course, carriedForwardFromCourseId: null }] }, predecessor };
}

// Only invoked for an explicitly opened V1 backup, on its decrypted copy.
// Full validation still runs before offering the candidate to the user.
export function repairLegacyWeightReferences(candidate) {
  const categories = candidate?.settings?.categories;
  const templates = candidate?.settings?.weightTemplates;
  if (![categories, templates, candidate?.courses, candidate?.assessments].every(Array.isArray)) return '';
  const activeIds = new Set();
  let templateCount = 0;
  let subcategoryCount = 0;
  for (const course of candidate.courses) {
    if (!course || course.archivedAt != null) continue;
    activeIds.add(course.id);
    if (typeof course.weightTemplateId === 'string' && course.weightTemplateId.trim() &&
        !templates.some(template => template?.id === course.weightTemplateId)) {
      course.weightTemplateId = null;
      templateCount++;
    }
  }
  for (const assessment of candidate.assessments) {
    if (!assessment || !activeIds.has(assessment.courseId) || typeof assessment.subcategoryId !== 'string' ||
        !assessment.subcategoryId.trim()) continue;
    const parent = categories.find(category => category?.id === assessment.categoryId);
    if (parent && !categories.some(category => category?.subcategories?.some(sub => sub?.id === assessment.subcategoryId))) {
      assessment.subcategoryId = null;
      subcategoryCount++;
    }
  }
  const notices = [];
  if (templateCount) notices.push(templateCount + ' Kurs(e) mit gelöschter Vorlage verwenden die AT/ST-Standardgewichte und Gleichverteilung innerhalb jedes Teils.');
  if (subcategoryCount) notices.push(subcategoryCount + ' Leistung(en) mit gelöschter Unterkategorie bleiben in der Hauptkategorie.');
  return notices.length ? '\n' + notices.join('\n') : '';
}

// Compare the source with the migrated copy before a merge can remap IDs.
function samePartGrades(left = [], right = []) {
  if (left.length !== right.length) return false;
  const key = item => JSON.stringify([item.studentId, item.term, item.part, item.value]);
  const values = new Set(right.map(key));
  return left.every(item => values.has(key(item)));
}

function validatePartGrades(course, studentIds) {
  const check = (entries, schemaMode) => {
    if (entries !== undefined && (!Array.isArray(entries) ||
        normalizePartGrades(entries, schemaMode, studentIds).length !== entries.length)) {
      throw new Error('Ein Kurs enthält ungültige oder doppelte Teilnoten.');
    }
  };
  check(course.partGradeOverrides, course.schemaMode);
  const archived = course.archiveSnapshot?.partGradeOverrides;
  check(archived, course.schemaMode);
  if (archived && !samePartGrades(archived, course.partGradeOverrides)) {
    throw new Error('Die Teilnoten im Kurs und im Archiv stimmen nicht überein.');
  }
  for (const entry of course.archiveHistory || []) {
    check(entry?.snapshot?.partGradeOverrides, entry?.schemaMode || course.schemaMode);
  }
}

// Legacy period defaults are allowed to change independently of corrections.
export function assertImportPreserved(before, after) {
  const courses = new Map(after.courses.map(course => [course.id, course]));
  for (const course of before.courses) {
    const target = courses.get(course.id);
    const frozen = course.archiveSnapshot?.partGradeOverrides;
    if (!samePartGrades(course.partGradeOverrides, target?.partGradeOverrides) ||
        (frozen && !samePartGrades(frozen, target?.archiveSnapshot?.partGradeOverrides)) ||
        (course.archiveHistory || []).some((entry, index) =>
          !samePartGrades(entry.snapshot?.partGradeOverrides, target?.archiveHistory?.[index]?.snapshot?.partGradeOverrides))) {
      throw new Error('Bei der Übernahme würden sich Teilnoten ändern.');
    }
  }
  const migrated = new Map(after.assessments.map(assessment => [assessment.id, assessment]));
  if (migrated.size !== before.assessments.length || migrated.size !== after.assessments.length) {
    throw new Error('Bei der Übernahme würden Leistungen verloren gehen oder hinzukommen.');
  }
  for (const assessment of before.assessments) {
    const target = migrated.get(assessment.id);
    if (!target || target.courseId !== assessment.courseId) {
      throw new Error('Bei der Übernahme würde sich die Kennung oder Kurszuordnung einer Leistung ändern.');
    }
    if (!sameExamData(assessment.correction, target.correction)) {
      throw new Error('Bei der Übernahme würden sich Korrekturdaten oder bestätigte Gutachten ändern.');
    }
  }
}

export function validateImportedState(candidate, { localRead = false } = {}) {
  if (!candidate || typeof candidate !== 'object') throw new Error('Die Datei enthält keinen gültigen Datenbestand.');
  if (!Array.isArray(candidate.students) || !Array.isArray(candidate.courses) || !Array.isArray(candidate.assessments) || !candidate.settings || typeof candidate.settings !== 'object') {
    throw new Error('Erforderliche Bereiche students, courses, assessments oder settings fehlen.');
  }
  const requireUniqueIds = (items, label) => {
    const ids = new Set();
    for (const item of items) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) {
        throw new Error(label + ': Ein Eintrag ohne ID wurde gefunden.');
      }
      if (ids.has(item.id)) throw new Error(label + ': Doppelte ID ' + item.id + '.');
      ids.add(item.id);
    }
    return ids;
  };
  const studentIds = requireUniqueIds(candidate.students, 'Schüler');
  const courseIds = requireUniqueIds(candidate.courses, 'Kurse');
  requireUniqueIds(candidate.assessments, 'Leistungen');
  const schemaModes = Object.values(SCHEMA_MODES);
  const validateSchema = (course, mode, label) => {
    if (schemaModes.includes(mode)) return;
    const name = (typeof course.name === 'string' && course.name.trim()) || course.id;
    const reason = mode == null || mode === '' ? 'fehlt das Notenschema' : 'ist das Notenschema unbekannt';
    throw new Error('Im ' + label + ' „' + name + '“ ' + reason + '.');
  };
  const owners = new Map(candidate.assessments.map(a => [a.id, a.courseId]));
  for (const course of candidate.courses) {
    validateSchema(course, course.schemaMode, 'Kurs');
    const { archivedAt } = course;
    if (archivedAt != null && (typeof archivedAt !== 'string' ||
        (!parseCalendarDate(archivedAt) && !parseInstant(archivedAt)))) {
      throw new Error('Ein Kurs enthält ein ungültiges Archivdatum.');
    }
    if (archivedAt == null && (course.archiveSnapshot != null || course.archiveRestoreReferences != null ||
        course.archiveReason || course.archiveNote || course.archiveRetentionUntil)) {
      throw new Error('Ein Kurs enthält Archivdaten ohne Archivdatum.');
    }
    if (course.assessmentColumnOrder === undefined) continue;
    const order = course.assessmentColumnOrder;
    const ids = order?.manualIds === undefined ? [] : order.manualIds;
    if (!columnModes.includes(order?.mode) || !Array.isArray(ids) ||
        new Set(ids).size !== ids.length || ids.some(id => owners.get(id) !== course.id)) {
      throw new Error('Ungültige Spaltenreihenfolge im Kurs.');
    }
  }
  // Correction profiles depend on the course schema. Report an invalid schema first.
  const correctionErrors = validateRawCorrections(candidate);
  if (correctionErrors.length) throw new Error(correctionErrors.join(' '));
  if (!Array.isArray(candidate.settings.categories) || !Array.isArray(candidate.settings.weightTemplates)) {
    throw new Error('Kategorien oder Gewichtungsvorlagen fehlen.');
  }
  const categoryIds = requireUniqueIds(candidate.settings.categories, 'Kategorien');
  const weightTemplateIds = requireUniqueIds(candidate.settings.weightTemplates, 'Gewichtungsvorlagen');
  const validateCategoryPart = (category, owner) => {
    if (category.part === 'AT' && owner.categoryRoles?.upperSecWrittenCategoryId === category.id) {
      throw new Error('Die Klausurkategorie kann nicht dem AT zugeordnet sein.');
    }
    if (category.part !== undefined && category.part !== 'AT' && category.part !== 'ST') {
      throw new Error('Die Kategorie muss AT oder ST zugeordnet sein.');
    }
  };
  for (const category of candidate.settings.categories) {
    validateCategoryPart(category, candidate.settings);
    if (category.active !== undefined && typeof category.active !== 'boolean') {
      throw new Error('Eine Kategorie besitzt keinen booleschen active-Wert.');
    }
  }
  const categoriesById = new Map(candidate.settings.categories.map(category => [category.id, category]));
  const validateRestoreMappings = (entries, historicalItems) => {
    if (!Array.isArray(entries)) throw new Error('Die Kategoriezuordnung zur Reaktivierung ist unvollständig.');
    const seen = new Set();
    for (const entry of entries) {
      const source = historicalItems.find(item => item.id === entry?.id);
      if (!source || seen.has(entry.id) || typeof entry.targetId !== 'string' || !entry.targetId.trim()) {
        throw new Error('Die Kategoriezuordnung zur Reaktivierung ist ungültig.');
      }
      seen.add(entry.id);
    }
  };
  const validateWeightItems = (items, label, allowedCategoryIds) => {
    if (!Array.isArray(items)) throw new Error(label + ': Die Gewichtung ist unvollständig.');
    for (const item of items) {
      if (!item || !allowedCategoryIds.has(item.categoryId)) {
        throw new Error(label + ': Die Gewichtung verweist auf eine unbekannte Kategorie.');
      }
      if (typeof item.weightPercent !== 'number' || !Number.isFinite(item.weightPercent) ||
          item.weightPercent < 0 || item.weightPercent > 100) {
        throw new Error(label + ': Gewichte müssen endliche Zahlen zwischen 0 und 100 sein.');
      }
    }
  };
  const validateArchiveSnapshot = (snapshot, course, label, referencedTemplateId) => {
    const prefix = label + ': ';
    if (!snapshot || typeof snapshot !== 'object' || !snapshot.gradeMapping || typeof snapshot.gradeMapping !== 'object' || !Array.isArray(snapshot.categories) || !snapshot.halfYearNames || typeof snapshot.halfYearNames !== 'object' || !snapshot.halfYearSettings || typeof snapshot.halfYearSettings !== 'object') {
      throw new Error(prefix + 'Der Bewertungs-Snapshot ist unvollständig.');
    }
    // Older snapshots inherit the schema from the history entry or its course.
    if (snapshot.schemaMode != null) validateSchema(course, snapshot.schemaMode, label + ' des Kurses');
    const snapshotCategoryIds = new Set();
    const snapshotSubcategoryIds = new Set();
    for (const category of snapshot.categories) {
      if (!category || !category.id) throw new Error(prefix + 'Eine Kategorie ohne ID wurde gefunden.');
      validateCategoryPart(category, snapshot);
      if (snapshotCategoryIds.has(category.id)) throw new Error(prefix + 'Doppelte Kategorie-ID ' + category.id + '.');
      if (typeof category.active !== 'boolean') {
        throw new Error(prefix + 'Eine Kategorie besitzt keinen booleschen active-Wert.');
      }
      snapshotCategoryIds.add(category.id);
      for (const subcategory of category.subcategories || []) {
        if (!subcategory || !subcategory.id) continue;
        if (snapshotSubcategoryIds.has(subcategory.id)) throw new Error(prefix + 'Eine doppelte Unterkategorie-ID wurde gefunden.');
        snapshotSubcategoryIds.add(subcategory.id);
      }
    }
    for (const enrollment of snapshot.enrollments || []) {
      if (!studentIds.has(enrollment.studentId)) throw new Error(prefix + 'Eine Einschreibung verweist auf einen unbekannten Schüler.');
    }
    const snapshotTemplate = snapshot.weightTemplate;
    if (snapshotTemplate !== undefined && snapshotTemplate !== null) {
      if (typeof snapshotTemplate !== 'object' || Array.isArray(snapshotTemplate) || !snapshotTemplate.id || !Array.isArray(snapshotTemplate.items)) {
        throw new Error(prefix + 'Die eingefrorene Gewichtungsvorlage ist ungueltig.');
      }
      if (referencedTemplateId !== undefined && referencedTemplateId !== snapshotTemplate.id) {
        throw new Error(prefix + 'Die eingefrorene Gewichtungsvorlage passt nicht zur Kursreferenz.');
      }
      validateWeightItems(snapshotTemplate.items, label + ': Die eingefrorene Gewichtungsvorlage', snapshotCategoryIds);
    } else if (referencedTemplateId) {
      throw new Error(prefix + 'Die eingefrorene Gewichtungsvorlage fehlt für die Kursreferenz.');
    }
  };
  for (const template of candidate.settings.weightTemplates) {
    validateWeightItems(template.items, 'Gewichtungsvorlage', categoryIds);
  }
  const importKeysByScope = new Set();
  for (const course of candidate.courses) {
    validatePartGrades(course, studentIds);
    if (course.carriedForwardFromCourseId !== undefined && course.carriedForwardFromCourseId !== null) {
      if (typeof course.carriedForwardFromCourseId !== 'string' || !course.carriedForwardFromCourseId.trim()) {
        throw new Error('Ein Vorgaengerkurs enthaelt keine gueltige Kurs-ID.');
      }
      if (course.carriedForwardFromCourseId === course.id) {
        throw new Error('Ein Vorgaengerkurs darf nicht auf den Kurs selbst verweisen.');
      }
      if (!courseIds.has(course.carriedForwardFromCourseId)) {
        throw new Error('Ein Vorgaengerkurs verweist auf einen unbekannten Kurs.');
      }
    }
    if (course.importKey !== undefined && course.importKey !== null) {
      if (typeof course.importKey !== 'string' || !course.importKey.trim() || course.importKey !== course.importKey.trim()) {
        throw new Error('Ein Kurs enthaelt eine ungueltige externe Kurskennung.');
      }
      const scopedImportKey = course.importKey.toLowerCase() + '|' + courseImportScope(candidate, course);
      if (importKeysByScope.has(scopedImportKey)) {
        throw new Error('Kurse enthalten eine doppelte externe Kurskennung im selben Gueltigkeitsbereich.');
      }
      importKeysByScope.add(scopedImportKey);
    }
    const enrolledStudentIds = new Set();
    for (const enrollment of course.enrollments || []) {
      if (!studentIds.has(enrollment.studentId)) throw new Error('Kurszuordnung verweist auf einen unbekannten Schüler.');
      if (enrolledStudentIds.has(enrollment.studentId)) throw new Error('Ein Kurs enthält eine doppelte Einschreibung für dieselbe Schüler-ID.');
      enrolledStudentIds.add(enrollment.studentId);
    }
    if (!course.archivedAt && course.weightTemplateId && !weightTemplateIds.has(course.weightTemplateId)) throw new Error('Ein aktiver Kurs verweist auf eine unbekannte Gewichtungsvorlage.');
    if (course.archivedAt) {
      const snapshot = course.archiveSnapshot;
      if (!snapshot || typeof snapshot !== 'object' || !snapshot.gradeMapping || typeof snapshot.gradeMapping !== 'object' || !Array.isArray(snapshot.categories) || !snapshot.halfYearNames || typeof snapshot.halfYearNames !== 'object' || !snapshot.halfYearSettings || typeof snapshot.halfYearSettings !== 'object') {
        throw new Error('Ein archivierter Kurs besitzt keinen vollständigen Bewertungs-Snapshot.');
      }
      validateArchiveSnapshot(snapshot, course, 'Archiv-Snapshot', course.weightTemplateId);
      const references = course.archiveRestoreReferences;
      if (references != null) {
        validateRestoreMappings(references.categories, snapshot.categories);
        for (const category of references.categories) {
          const source = snapshot.categories.find(item => item.id === category.id);
          validateRestoreMappings(category.subcategories, source.subcategories || []);
        }
        if (references.weightTemplateId != null && (typeof references.weightTemplateId !== 'string' || !references.weightTemplateId.trim())) {
          throw new Error('Die Gewichtungsvorlage zur Reaktivierung ist ungültig.');
        }
      }
    }
    if (course.archiveHistory !== undefined && !Array.isArray(course.archiveHistory)) {
      throw new Error('Archivverlauf: Der Verlauf ist ungueltig.');
    }
    for (const historyEntry of course.archiveHistory || []) {
      if (!historyEntry || typeof historyEntry !== 'object' || typeof historyEntry.archivedAt !== 'string' || !historyEntry.archivedAt.trim() ||
          !historyEntry.snapshot || typeof historyEntry.snapshot !== 'object') {
        throw new Error('Archivverlauf: Ein ungueltiger Eintrag wurde gefunden.');
      }
      if (historyEntry.schemaMode != null) validateSchema(course, historyEntry.schemaMode, 'Archivverlauf des Kurses');
      validateArchiveSnapshot(historyEntry.snapshot, course, 'Archivverlauf');
    }
  }
  for (const assessment of candidate.assessments) {
    const missingTerm = assessment.term === undefined || assessment.term === null ||
      String(assessment.term).trim() === '';
    if (!missingTerm && !normalizeAssessmentTerm(assessment.term)) {
      throw new Error('Eine Leistung besitzt ein unbekanntes Halbjahr.');
    }
    if (assessment.termAssignment !== undefined && assessment.termAssignment !== null &&
        assessment.termAssignment !== 'auto' && assessment.termAssignment !== 'manual') {
      throw new Error('Eine Leistung besitzt eine unbekannte Herkunft der Halbjahres-Zuordnung.');
    }
    if (!courseIds.has(assessment.courseId)) throw new Error('Eine Leistung verweist auf einen unbekannten Kurs.');
    const parentCourse = candidate.courses.find(c => c.id === assessment.courseId);
    if (!localRead && missingTerm && assessment.date != null && String(assessment.date).trim() !== '') {
      const date = parseAssessmentDateValue(assessment.date);
      if (!date || !resolveAssessmentTermFromDateValue(date, parentCourse, getSettingsForCourse(parentCourse, candidate))) {
        throw new Error('Das Leistungsdatum ergibt kein darstellbares Schuljahr. Bitte Datum und Stichtage prüfen.');
      }
    }
    const assessmentCategories = parentCourse && parentCourse.archivedAt ? parentCourse.archiveSnapshot.categories : candidate.settings.categories;
    const assessmentCategory = assessmentCategories.find(category => category.id === assessment.categoryId);
    if (!assessmentCategory) throw new Error('Eine Leistung verweist auf eine unbekannte Kategorie.');
    if (assessment.subcategoryId && (!assessmentCategory || !(assessmentCategory.subcategories || []).some(subcategory => subcategory.id === assessment.subcategoryId))) {
      throw new Error('Eine Leistung verweist auf eine unbekannte Unterkategorie.');
    }
    for (const studentId of Object.keys(assessment.scores || {})) if (!studentIds.has(studentId)) throw new Error('Ein Noteneintrag verweist auf einen unbekannten Schüler.');
  }
  return true;
}

export function validateMergeIdentityPreflight(base, incoming) {
  validateImportedState(base);
  validateRawTermResults(base);
  validateRawUpperSecContexts(base);
  validateImportedState(incoming);
  validateRawTermResults(incoming);
  validateRawUpperSecContexts(incoming);

  // CSV exports use internal IDs, while independently imported copies may
  // carry that same key as an external ID. Both share one lookup namespace.
  const studentKeys = student => [student.id, student.importKey].filter(Boolean);
  const indexStudentKeys = students => {
    const index = new Map();
    for (const student of students) {
      if (student.importKey != null && (typeof student.importKey !== 'string' ||
          !student.importKey || student.importKey !== student.importKey.trim())) {
        throw new Error('Eine Person enthält eine ungültige externe Schülerkennung.');
      }
      for (const key of studentKeys(student)) {
        if (index.has(key) && index.get(key) !== student) throw new Error('Eine Schülerkennung ist mehreren Personen zugeordnet.');
        index.set(key, student);
      }
    }
    return index;
  };
  const baseStudents = indexStudentKeys(base.students);
  indexStudentKeys(incoming.students);
  const studentTargetIds = new Map();
  const claimedStudents = new Set();
  const correctionIds = state => new Set(state.assessments.flatMap(a =>
    (a.correction?.rows || []).map(row => row.studentId)));
  const localCorrections = correctionIds(base);
  const incomingCorrections = correctionIds(incoming);
  for (const student of incoming.students) {
    const matches = new Set(studentKeys(student).map(key => baseStudents.get(key)).filter(Boolean));
    if (matches.size > 1) throw new Error('Die interne und die externe Schülerkennung verweisen auf verschiedene Personen.');
    const [target] = matches;
    if (target) {
      if (claimedStudents.has(target.id)) throw new Error('Mehrere Personen beanspruchen dieselbe Schülerkennung.');
      if ((target.importKey || student.importKey || localCorrections.has(target.id) || incomingCorrections.has(student.id)) &&
          ((target.importKey && student.importKey && target.importKey !== student.importKey) ||
           validateCsvStudentIdentity(target, student).length)) {
        throw new Error('Zu einer Schülerkennung liegen widersprüchliche Identitätsangaben vor.');
      }
      claimedStudents.add(target.id);
    }
    studentTargetIds.set(student.id, target ? target.id : student.id);
  }

  // Internal IDs match exactly. Once an ID passes through CSV it becomes a
  // case-insensitive import key, so keep every matching ID within its scope.
  const scopedKey = (value, scope) => value.trim().toLowerCase() + '|' + scope;
  const baseCoursesById = new Map(base.courses.map(course => [course.id, course]));
  const baseIdsByCsvId = new Map();
  const baseIdByImportKey = new Map();
  for (const course of base.courses) {
    const scope = courseImportScope(base, course);
    const key = scopedKey(course.id, scope);
    if (!baseIdsByCsvId.has(key)) baseIdsByCsvId.set(key, []);
    baseIdsByCsvId.get(key).push(course.id);
    if (course.importKey) baseIdByImportKey.set(scopedKey(course.importKey, scope), course.id);
  }

  const courseTargetIds = new Map();
  const claimedBaseTargets = new Set();
  for (const course of incoming.courses) {
    const idTarget = baseCoursesById.get(course.id) || null;
    if (idTarget && courseYearScope(base, idTarget) !== courseYearScope(incoming, course)) {
      throw new Error('Die Kurs-ID ' + course.id + ' widerspricht dem strukturellen Kurskontext im vorhandenen Bestand.');
    }
    const scope = courseImportScope(incoming, course);
    const key = course.importKey && scopedKey(course.importKey, scope);
    const matches = new Set([
      idTarget?.id,
      baseIdByImportKey.get(scopedKey(course.id, scope)),
      baseIdByImportKey.get(key),
      ...(baseIdsByCsvId.get(key) || [])
    ].filter(Boolean));
    if (matches.size > 1) {
      throw new Error('Die Kursidentität ' + course.id + ' ist zwischen ID und externer Kurskennung widersprüchlich.');
    }
    const [targetId] = matches;
    if (claimedBaseTargets.has(targetId)) {
      throw new Error('Mehrere eingehende Kurse beanspruchen denselben Zielkurs ' + targetId + '.');
    }
    if (targetId) claimedBaseTargets.add(targetId);
    courseTargetIds.set(course.id, targetId || course.id);
  }

  const baseAssessmentsById = new Map(base.assessments.map(assessment => [assessment.id, assessment]));
  for (const assessment of incoming.assessments) {
    const targetCourseId = courseTargetIds.get(assessment.courseId);
    const idTarget = baseAssessmentsById.get(assessment.id);
    if (idTarget && idTarget.courseId !== targetCourseId) {
      throw new Error('Die Leistungs-ID ' + assessment.id + ' verweist im Import auf einen anderen Kurs.');
    }
  }

  for (const course of incoming.courses) {
    if (!course.carriedForwardFromCourseId) continue;
    const targetCourseId = courseTargetIds.get(course.id);
    const targetPredecessorId = courseTargetIds.get(course.carriedForwardFromCourseId);
    if (!targetPredecessorId) {
      throw new Error('Ein Vorgaengerkurs kann beim Merge nicht eindeutig aufgeloest werden.');
    }
    if (targetCourseId === targetPredecessorId) {
      throw new Error('Ein Vorgaengerkurs darf beim Merge nicht auf denselben Zielkurs verweisen.');
    }
  }

  return { courseTargetIds, studentTargetIds };
}

export function validateRawTermResults(candidate) {
  const studentIds = new Set(((candidate && candidate.students) || []).map(student => student && student.id));
  for (const course of ((candidate && candidate.courses) || [])) {
    if (!course) continue;
    validatePartGrades(course, studentIds);
    if (course.termResults === undefined) continue;
    if (!Array.isArray(course.termResults)) throw new Error('Ein Kurs enthaelt ungueltige Festsetzungen.');
    const seen = new Set();
    for (const result of course.termResults) {
      const key = result && `${result.studentId}|${result.term}`;
      const valid = course.schemaMode === SCHEMA_MODES.UPPERSEC && result &&
        studentIds.has(result.studentId) && /^\d{4}-H[12]$/.test(String(result.term || '')) &&
        Number.isInteger(result.points) && result.points >= 0 && result.points <= 15;
      if (!valid) throw new Error('Ein Kurs enthaelt eine ungueltige Festsetzung.');
      if (seen.has(key)) throw new Error('Ein Kurs enthaelt eine doppelte Festsetzung.');
      seen.add(key);
    }
  }
  return true;
}

export function validateRawUpperSecContexts(candidate) {
  function validateCategoryRoles(roles, categories, label, courseSpecific = false) {
    if (roles == null) return;
    if (typeof roles !== 'object' || Array.isArray(roles)) {
      throw new Error(label + ': Die Kategorienrollen sind ungueltig.');
    }
    const id = roles.upperSecWrittenCategoryId;
    if (!courseSpecific && id && Array.isArray(categories) &&
        categories.some(category => category?.id === id && category.part === 'AT')) {
      throw new Error(label + ': Die Klausurkategorie kann nicht dem AT zugeordnet sein.');
    }
    if (id != null && (typeof id !== 'string' || !Array.isArray(categories) || !categories.some(category => category?.id === id))) {
      throw new Error(label + ': Die Kategorienrolle verweist auf eine unbekannte Klausurkategorie.');
    }
  }
  validateCategoryRoles(candidate?.settings?.categoryRoles, candidate?.settings?.categories, 'Einstellungen');
  const courseTypes = new Set(Object.values(UPPERSEC_COURSE_TYPES));
  const qualificationYears = new Set(Object.values(QUALIFICATION_YEARS));
  const validateContextAndEnrollments = (source, schemaMode, label, rejectAnyDuplicate) => {
    const prefix = label ? label + ': ' : '';
    const context = source.upperSecContext;
    const isUpperSec = schemaMode === SCHEMA_MODES.UPPERSEC;
    if (!isUpperSec && context !== undefined && context !== null) {
      throw new Error(prefix + 'Ein Sek-I-Kurs enthaelt Sek-II-Kontext.');
    }
    if (isUpperSec && context !== undefined && context !== null) {
      if (typeof context !== 'object' || Array.isArray(context)) {
        throw new Error(prefix + 'Ein Sek-II-Kurs enthaelt einen ungueltigen Kontext.');
      }
      if (context.courseType !== undefined && context.courseType !== null && !courseTypes.has(context.courseType)) {
        throw new Error(prefix + 'Ein Sek-II-Kurs enthaelt eine ungueltige Kursart.');
      }
      if (context.qualificationYear !== undefined && context.qualificationYear !== null && !qualificationYears.has(context.qualificationYear)) {
        throw new Error(prefix + 'Ein Sek-II-Kurs enthaelt einen ungueltigen Qualifikationsabschnitt.');
      }
      if (context.weightingDeviationReason !== undefined && context.weightingDeviationReason !== null &&
          (typeof context.weightingDeviationReason !== 'string' || context.weightingDeviationReason.length > 1000)) {
        throw new Error(prefix + 'Eine paedagogische Begruendung ist zu lang oder ungueltig.');
      }
    }
    if (source.enrollments !== undefined && !Array.isArray(source.enrollments)) {
      throw new Error(prefix + 'Ein Kurs enthaelt ungueltige Einschreibungen.');
    }
    const flagsByStudentId = new Map();
    for (const enrollment of (source.enrollments || [])) {
      if (!enrollment || typeof enrollment !== 'object') continue;
      if (enrollment.withdrawn !== undefined && typeof enrollment.withdrawn !== 'boolean') {
        throw new Error(prefix + 'Eine Einschreibung enthält ein ungültiges Austrittskennzeichen.');
      }
      if (enrollment.writtenExamSubjectQ4 !== undefined && typeof enrollment.writtenExamSubjectQ4 !== 'boolean') {
        throw new Error(prefix + 'Eine Einschreibung enthaelt ein ungueltiges Q4-Pruefungsfach.');
      }
      if (flagsByStudentId.has(enrollment.studentId) &&
          (rejectAnyDuplicate || flagsByStudentId.get(enrollment.studentId) !== enrollment.writtenExamSubjectQ4)) {
        throw new Error(prefix + 'Ein Kurs enthaelt eine ' + (rejectAnyDuplicate ? 'doppelte' : 'widerspruechliche doppelte') + ' Einschreibung.');
      }
      flagsByStudentId.set(enrollment.studentId, enrollment.writtenExamSubjectQ4);
    }
  };
  for (const course of ((candidate && candidate.courses) || [])) {
    if (!course || typeof course !== 'object') continue;
    if (!course.archivedAt) validateCategoryRoles(course.categoryRoles, candidate?.settings?.categories, 'Kurs', true);
    validateContextAndEnrollments(course, course.schemaMode, '', false);
    const snapshots = [];
    if (course.archivedAt && course.archiveSnapshot && typeof course.archiveSnapshot === 'object') {
      snapshots.push({ snapshot: course.archiveSnapshot, label: 'Archiv-Snapshot' });
    }
    if (Array.isArray(course.archiveHistory)) {
      for (const entry of course.archiveHistory) {
        if (entry && entry.snapshot && typeof entry.snapshot === 'object') {
          snapshots.push({
            snapshot: entry.snapshot,
            schemaMode: entry.schemaMode || entry.snapshot.schemaMode || course.schemaMode,
            label: 'Archivverlauf'
          });
        }
      }
    }
    for (const archived of snapshots) {
      const snapshot = archived.snapshot;
      const label = archived.label;
      validateContextAndEnrollments(snapshot, archived.schemaMode || course.schemaMode, label, true);
      validateCategoryRoles(snapshot.categoryRoles, snapshot.categories, label);
    }
  }
  return true;
}
