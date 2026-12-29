import { mergeCorrection } from './exam-merge.js';
import { supplementMissingImportPeriods, validateMergeIdentityPreflight } from './import-validation.js';
import { courseImportScope, effectiveCourseYear, resolveUpperSecWrittenCategoryId } from '../domain/courses.js';
import { SCHEMA_MODES, RECOMMENDED_WEIGHT_TEMPLATE_IDS } from '../domain/state.js';
import { getPartGrade } from '../domain/part-grades.js';
import { getNumericScoreForEntry, resolvePartWeights, usesSubcategoryWeights } from '../domain/grading.js';
import { describePeriodChange, parseAssessmentDateValue, resolveAssessmentTermFromDateValue } from '../domain/terms.js';

// Compare the shares used by grading, including the equal-weight fallback.
// Several legacy entries can contribute to the same category.
function weightShares(course, term, settings, categoryIds) {
  const profile = resolvePartWeights(course, null, term, settings);
  const categories = new Map();
  let total = 0;
  for (const item of profile.weights) {
    const id = categoryIds?.get(item.categoryId) || item.categoryId;
    if (!(item.weightPercent > 0)) continue;
    categories.set(id, (categories.get(id) || 0) + item.weightPercent);
    total += item.weightPercent;
  }
  for (const [id, weight] of categories) categories.set(id, weight * 100 / total);
  const partTotal = profile.AT + profile.ST;
  const parts = {
    AT: partTotal ? profile.AT * 100 / partTotal : 0,
    ST: partTotal ? profile.ST * 100 / partTotal : 0
  };
  return { categories, parts };
}

function courseLabel(course) {
  return [course.name, course.subject, course.classLabel, course.schoolYearStartYear].filter(Boolean).join(' · ');
}

function assignmentLabel(settings, assessment) {
  const category = settings.categories.find(item => item.id === assessment.categoryId);
  const sub = category?.subcategories?.find(item => item.id === assessment.subcategoryId);
  return [category?.name, sub?.name].filter(Boolean).join(' / ');
}

// Even an empty assessment can switch the entire category to the flat average.
// Track both individual terms and the combined school year used in Sek I.
function subcategoryModes(state) {
  const courses = new Map(state.courses.map(course => [course.id, course]));
  const categories = new Map(state.settings.categories.map(category => [category.id, category]));
  const groups = new Map();
  for (const a of state.assessments) {
    const course = courses.get(a.courseId);
    if (!course || course.archivedAt) continue;
    // ensureStateShape has already assigned a canonical term to undated rows.
    const periods = [['term', a.term]];
    if (course.schemaMode === SCHEMA_MODES.GRADES) periods.push(['year', a.term.slice(0, 4)]);
    for (const [scope, period] of periods) {
      const key = JSON.stringify([a.courseId, a.categoryId, period]);
      if (!groups.has(key)) groups.set(key, { scope, period, assessments: [] });
      groups.get(key).assessments.push(a);
    }
  }
  const modes = new Map();
  for (const { scope, period, assessments } of groups.values()) {
    const category = categories.get(assessments[0].categoryId);
    const weighted = usesSubcategoryWeights(category, assessments);
    for (const a of assessments) {
      if (!modes.has(a.id)) modes.set(a.id, {});
      modes.get(a.id)[scope] = { period, weighted };
    }
  }
  return modes;
}

export function createImportMerge({ ensureStateShape, createEmptyState, generateId }) {
  function mergeImportedStateIntoCurrent(base, incoming, singleArchivePredecessor) {
    const clone = value => JSON.parse(JSON.stringify(value));
    const rawBase = clone(base || createEmptyState());
    const rawIncoming = clone(incoming);
    supplementMissingImportPeriods(rawIncoming, rawBase);
    const identityPreflight = validateMergeIdentityPreflight(rawBase, rawIncoming);
    const result = ensureStateShape(rawBase);
    incoming = ensureStateShape(rawIncoming);
    const localModes = subcategoryModes(result);
    const norm = value => String(value || '').trim().toLowerCase();
    const canonicalize = value => {
      if (Array.isArray(value)) return value.map(canonicalize);
      if (!value || typeof value !== 'object') return value;
      return Object.fromEntries(
        Object.keys(value).sort().map(key => [key, canonicalize(value[key])])
      );
    };
    const semanticEqual = (left, right) =>
      JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
    const scoreSemantics = score => ({
      valueRaw: score && score.valueRaw,
      status: score && score.status,
      valueNumeric: score && score.valueNumeric
    });
    const assessmentMetadata = assessment => Object.fromEntries(
      Object.entries(assessment || {}).filter(([key]) => !['id', 'courseId', 'scores', 'correction'].includes(key))
    );
    const summary = {
      studentsAdded: 0,
      coursesAdded: 0,
      assessmentsAdded: 0,
      periodChanges: [],
      calculationChanges: [],
      assessmentMetadataConflicts: 0,
      scoreConflicts: 0,
      termResultConflicts: 0,
      archiveConflicts: 0,
      upperSecContextConflicts: 0,
      enrollmentStatusConflicts: 0,
      writtenExamSubjectConflicts: 0
    };

    const categoryIdMap = new Map();
    const subcategoryIdMap = new Map();
    const incompatibleSubcategories = new Map();
    const sourceNames = new Map();
    function recordMapping(categoryId, subcategoryId, name) {
      const key = JSON.stringify([categoryId, subcategoryId]);
      if (!sourceNames.has(key)) sourceNames.set(key, []);
      sourceNames.get(key).push(name);
    }
    function checkMapping(course, categoryId, subcategoryId) {
      const names = sourceNames.get(JSON.stringify([categoryId, subcategoryId]));
      if (names?.length > 1) {
        throw new Error('Zusammenführen abgebrochen. In ' + courseLabel(course) + ' würden die ' +
          (subcategoryId ? 'Unterkategorien ' : 'Kategorien ') + names.join(' und ') +
          ' zusammenfallen. Bitte Namen und Zuordnungen in beiden Beständen eindeutig machen und eine neue Sicherung erstellen.');
      }
    }
    const resultCategories = result.settings.categories || (result.settings.categories = []);
    for (const category of incoming.settings.categories || []) {
      let target = resultCategories.find(c => c.id === category.id) || resultCategories.find(c => norm(c.name) === norm(category.name));
      if (target && target.part !== category.part) {
        throw new Error('Zusammenführen abgebrochen. Die Kategorie „' + category.name +
          '“ ist in beiden Beständen unterschiedlich AT oder ST zugeordnet.');
      }
      if (!target) {
        target = clone(category);
        if (!target.id || resultCategories.some(c => c.id === target.id)) target.id = generateId('cat');
        target.subcategories = [];
        resultCategories.push(target);
      }
      categoryIdMap.set(category.id, target.id);
      recordMapping(target.id, null, category.name);
      target.subcategories = Array.isArray(target.subcategories) ? target.subcategories : [];
      for (const sub of category.subcategories || []) {
        let targetSub = target.subcategories.find(s => s.id === sub.id) || target.subcategories.find(s => norm(s.name) === norm(sub.name));
        if (!targetSub) {
          targetSub = clone(sub);
          if (!targetSub.id || target.subcategories.some(s => s.id === targetSub.id)) targetSub.id = generateId('subcat');
          target.subcategories.push(targetSub);
        }
        const key = JSON.stringify([category.id, sub.id]);
        subcategoryIdMap.set(key, targetSub.id);
        recordMapping(target.id, targetSub.id, category.name + ' / ' + sub.name);
        if (Number(sub.weightPercent || 0) !== Number(targetSub.weightPercent || 0)) {
          incompatibleSubcategories.set(JSON.stringify([target.id, targetSub.id]), target.name + ' / ' + targetSub.name +
            ' (Sicherung ' + (sub.weightPercent || 0) + ' %, lokal ' + (targetSub.weightPercent || 0) + ' %)');
        }
      }
    }

    const weightTemplateIdMap = new Map();
    const resultTemplates = result.settings.weightTemplates || (result.settings.weightTemplates = []);
    // A local ID collision must not turn a Berlin rule into a custom split.
    const profileIds = new Set(Object.values(RECOMMENDED_WEIGHT_TEMPLATE_IDS));
    const berlinProfile = t => profileIds.has(t.id) ? t.id :
      (profileIds.has(t.berlinProfileId) ? t.berlinProfileId : null);
    const orderedWeights = items => items.map(item => [item.categoryId, item.weightPercent])
      .sort(([a, x], [b, y]) => a < b ? -1 : a > b ? 1 : x - y);
    for (const template of incoming.settings.weightTemplates || []) {
      const items = (template.items || []).map(item => ({
        categoryId: categoryIdMap.get(item.categoryId) || item.categoryId,
        weightPercent: item.weightPercent
      }));
      const weights = orderedWeights(items);
      const profile = berlinProfile(template);
      const sameWeights = t => berlinProfile(t) === profile && semanticEqual(weights, orderedWeights(t.items));
      let name = template.name;
      let target = resultTemplates.find(t => t.id === template.id && sameWeights(t));
      for (let suffix = 1; !target; suffix++) {
        const named = resultTemplates.filter(t => norm(t.name) === norm(name));
        if (!named.length) break;
        target = named.find(sameWeights);
        if (!target) name = template.name + (suffix === 1 ? ' (Import)' : ' (Import ' + suffix + ')');
      }
      if (!target) {
        target = { ...clone(template), name, items };
        if (!target.id || resultTemplates.some(t => t.id === target.id)) target.id = generateId('wt');
        if (profile && target.id !== profile) target.berlinProfileId = profile;
        resultTemplates.push(target);
      }
      weightTemplateIdMap.set(template.id, target.id);
    }
    result.settings.gradeMapping = { ...(incoming.settings.gradeMapping || {}), ...(result.settings.gradeMapping || {}) };

    const studentIdMap = new Map();
    const studentsAddedByThisMerge = new Set();
    const studentsById = new Map((result.students || []).map(s => [s.id, s]));
    for (const student of incoming.students || []) {
      let target = studentsById.get(identityPreflight.studentTargetIds.get(student.id));
      if (!target) {
        target = clone(student);
        result.students.push(target); studentsById.set(target.id, target); summary.studentsAdded++;
        studentsAddedByThisMerge.add(target.id);
      } else {
        if (!target.homeClass && student.homeClass) target.homeClass = student.homeClass;
        if (!target.importKey && student.importKey && student.importKey !== target.id) target.importKey = student.importKey;
        if (target.importKey || student.importKey) {
          for (const key of ['lastName', 'firstName', 'birthDate']) {
            if (!target[key] && student[key]) target[key] = student[key];
          }
        }
      }
      studentIdMap.set(student.id, target.id);
    }

    const remapSnapshotEnrollments = snapshot => {
      const mappedSnapshot = clone(snapshot);
      for (const grade of mappedSnapshot?.partGradeOverrides || []) {
        grade.studentId = studentIdMap.get(grade.studentId) || grade.studentId;
      }
      if (!mappedSnapshot || !Array.isArray(mappedSnapshot.enrollments)) return mappedSnapshot;
      const mappedByStudentId = new Map();
      for (const enrollment of mappedSnapshot.enrollments) {
        const mappedEnrollment = {
          ...enrollment,
          studentId: studentIdMap.get(enrollment.studentId) || enrollment.studentId
        };
        const previous = mappedByStudentId.get(mappedEnrollment.studentId);
        if (previous) {
          if (!!previous.writtenExamSubjectQ4 !== !!mappedEnrollment.writtenExamSubjectQ4) {
            summary.writtenExamSubjectConflicts++;
          }
          continue;
        }
        mappedByStudentId.set(mappedEnrollment.studentId, mappedEnrollment);
      }
      mappedSnapshot.enrollments = Array.from(mappedByStudentId.values());
      return mappedSnapshot;
    };
    const remapArchiveHistory = history => (Array.isArray(history) ? history : []).map(entry => ({
      ...clone(entry),
      snapshot: remapSnapshotEnrollments(entry.snapshot)
    }));

    const courseIdMap = new Map();
    // Die Archivleistungen behalten bis zur Reaktivierung die IDs ihres Snapshots.
    function mapArchiveRestoreReferences(course) {
      const previous = course.archiveRestoreReferences || {};
      const categories = [];
      for (const category of course.archiveSnapshot.categories) {
        const prior = previous.categories?.find(entry => entry.id === category.id);
        const sourceId = prior?.targetId || category.id;
        const targetId = categoryIdMap.get(sourceId) || sourceId;
        const subcategories = [];
        for (const sub of category.subcategories || []) {
          const sourceSubId = prior?.subcategories?.find(entry => entry.id === sub.id)?.targetId || sub.id;
          const targetSubId = subcategoryIdMap.get(JSON.stringify([sourceId, sourceSubId])) || sourceSubId;
          if (targetSubId !== sub.id) subcategories.push({ id: sub.id, targetId: targetSubId });
        }
        if (category.id !== targetId || subcategories.length) categories.push({ id: category.id, targetId, subcategories });
      }
      const sourceTemplateId = previous.weightTemplateId || course.weightTemplateId;
      const weightTemplateId = weightTemplateIdMap.get(sourceTemplateId) || sourceTemplateId;
      return categories.length || weightTemplateId !== course.weightTemplateId ? { categories, weightTemplateId } : null;
    }
    const coursesAddedByThisMerge = new Set();
    const coursesById = new Map((result.courses || []).map(c => [c.id, c]));
    const isExistingLocalArchive = course =>
      !!(course && course.archivedAt && !coursesAddedByThisMerge.has(course.id));
    const courseMergeScope = course => courseImportScope(result, course);
    const coursesByImportKey = new Map((result.courses || []).filter(c => c.importKey).map(c => [norm(c.importKey) + '|' + courseMergeScope(c), c]));
    for (const course of incoming.courses || []) {
      const plannedTargetId = identityPreflight.courseTargetIds.get(course.id);
      let target = coursesById.get(plannedTargetId) || null;
      const isActiveUpperSec = !course.archivedAt && course.schemaMode === SCHEMA_MODES.UPPERSEC;
      const mappedWrittenRole = isActiveUpperSec
        ? categoryIdMap.get(resolveUpperSecWrittenCategoryId(incoming.settings, course)) || null : null;
      if (!target) {
        target = clone(course);
        if (!course.archivedAt && Array.isArray(target.assessmentColumnOrder?.summary)) {
          target.assessmentColumnOrder.summary = target.assessmentColumnOrder.summary.map(key => {
            if (typeof key !== 'string' || !key.startsWith('category:')) return key;
            const id = key.slice('category:'.length);
            return 'category:' + (categoryIdMap.get(id) || id);
          });
        }
        const sourceYear = effectiveCourseYear(incoming, course);
        if (!target.schoolYearStartYear && sourceYear !== effectiveCourseYear(result, target)) {
          target.schoolYearStartYear = sourceYear;
        }
        if (course.archivedAt) {
          const restoreReferences = mapArchiveRestoreReferences(course);
          if (restoreReferences) target.archiveRestoreReferences = restoreReferences;
          else delete target.archiveRestoreReferences;
        }
        if (isActiveUpperSec && (course.categoryRoles || mappedWrittenRole !== resolveUpperSecWrittenCategoryId(result.settings))) {
          target.categoryRoles = { upperSecWrittenCategoryId: mappedWrittenRole };
        }
        target.carriedForwardFromCourseId = null;
        target.enrollments = [];
        target.termResults = [];
        target.partGradeOverrides = [];
        target.weightTemplateId = course.archivedAt
          ? (course.weightTemplateId || null)
          : (weightTemplateIdMap.get(course.weightTemplateId) || course.weightTemplateId || null);
        result.courses.push(target); coursesById.set(target.id, target); coursesAddedByThisMerge.add(target.id); summary.coursesAdded++;
      } else if (JSON.stringify(target.upperSecContext || null) !== JSON.stringify(course.upperSecContext || null) ||
          (isActiveUpperSec && mappedWrittenRole !== resolveUpperSecWrittenCategoryId(result.settings, target))) {
        summary.upperSecContextConflicts++;
      }
      const incomingImportKey = course.importKey
        ? norm(course.importKey) + '|' + courseMergeScope(target)
        : '';
      const importKeyOwner = incomingImportKey ? coursesByImportKey.get(incomingImportKey) : null;
      if (isExistingLocalArchive(target)) {
        if (course.importKey && norm(course.importKey) !== norm(target.importKey || '')) {
          summary.archiveConflicts++;
        }
      } else if (!target.importKey && course.importKey && course.importKey !== target.id &&
          (!importKeyOwner || importKeyOwner === target)) {
        target.importKey = course.importKey;
        coursesByImportKey.set(incomingImportKey, target);
      }
      courseIdMap.set(course.id, target.id);
      target.enrollments = Array.isArray(target.enrollments) ? target.enrollments : [];
      if (target.archivedAt && !coursesAddedByThisMerge.has(target.id)) {
        for (const enrollment of course.enrollments || []) {
          const mappedEnrollment = { ...enrollment, studentId: studentIdMap.get(enrollment.studentId) || enrollment.studentId };
          const localEnrollment = target.enrollments.find(item => item.studentId === mappedEnrollment.studentId);
          const sameEnrollment = localEnrollment && Object.keys({ ...localEnrollment, ...mappedEnrollment }).every(key =>
            JSON.stringify(localEnrollment[key]) === JSON.stringify(mappedEnrollment[key])
          );
          if (!sameEnrollment) summary.archiveConflicts++;
        }
        continue;
      }
      const incomingHistory = remapArchiveHistory(course.archiveHistory);
      if (coursesAddedByThisMerge.has(target.id)) {
        target.archiveHistory = incomingHistory;
      } else {
        target.archiveHistory = Array.isArray(target.archiveHistory) ? target.archiveHistory : [];
        const existingHistory = new Set(target.archiveHistory.map(entry => JSON.stringify(entry)));
        for (const historyEntry of incomingHistory) {
          const key = JSON.stringify(historyEntry);
          if (existingHistory.has(key)) continue;
          target.archiveHistory.push(historyEntry);
          existingHistory.add(key);
        }
      }
      const enrolledIds = new Set(target.enrollments.map(e => e.studentId));
      for (const enrollment of course.enrollments || []) {
        const mappedStudentId = studentIdMap.get(enrollment.studentId);
        if (!mappedStudentId) continue;
        if (enrolledIds.has(mappedStudentId)) {
          const localEnrollment = target.enrollments.find(item => item.studentId === mappedStudentId);
          if (!!localEnrollment.withdrawn !== !!enrollment.withdrawn) summary.enrollmentStatusConflicts++;
          if (!!localEnrollment.writtenExamSubjectQ4 !== !!enrollment.writtenExamSubjectQ4) {
            summary.writtenExamSubjectConflicts++;
          }
          continue;
        }
        target.enrollments.push({ ...clone(enrollment), studentId: mappedStudentId });
        enrolledIds.add(mappedStudentId);
      }
      if (coursesAddedByThisMerge.has(target.id) && target.archiveSnapshot &&
          Array.isArray(target.archiveSnapshot.enrollments)) {
        target.archiveSnapshot = remapSnapshotEnrollments(target.archiveSnapshot);
      }
    }

    const studentReferenceState = new Map();
    const noteStudentReference = (studentId, accepted) => {
      if (!studentIdMap.has(studentId)) return;
      const status = studentReferenceState.get(studentId) || { hasReference: false, hasAcceptedReference: false };
      status.hasReference = true;
      if (accepted) status.hasAcceptedReference = true;
      studentReferenceState.set(studentId, status);
    };
    const noteEnrollmentReferences = (enrollments, accepted) => {
      for (const enrollment of enrollments || []) noteStudentReference(enrollment.studentId, accepted);
    };
    for (const incomingCourse of incoming.courses || []) {
      const targetCourse = coursesById.get(courseIdMap.get(incomingCourse.id));
      const skippedExistingArchive = targetCourse && targetCourse.archivedAt && !coursesAddedByThisMerge.has(targetCourse.id);
      const accepted = !skippedExistingArchive;
      noteEnrollmentReferences(incomingCourse.enrollments, accepted);
      for (const termResult of incomingCourse.termResults || []) noteStudentReference(termResult.studentId, accepted);
      for (const grade of incomingCourse.partGradeOverrides || []) noteStudentReference(grade.studentId, accepted);
      for (const grade of incomingCourse.archiveSnapshot?.partGradeOverrides || []) noteStudentReference(grade.studentId, accepted);
      noteEnrollmentReferences(incomingCourse.archiveSnapshot?.enrollments, accepted);
      for (const historyEntry of incomingCourse.archiveHistory || []) {
        noteEnrollmentReferences(historyEntry.snapshot?.enrollments, accepted);
        for (const grade of historyEntry.snapshot?.partGradeOverrides || []) noteStudentReference(grade.studentId, accepted);
      }
    }

    for (const incomingCourse of incoming.courses || []) {
      const targetCourse = coursesById.get(courseIdMap.get(incomingCourse.id));
      if (singleArchivePredecessor && targetCourse?.archivedAt && coursesAddedByThisMerge.has(targetCourse.id) &&
          coursesById.has(singleArchivePredecessor) && singleArchivePredecessor !== targetCourse.id) {
        targetCourse.carriedForwardFromCourseId = singleArchivePredecessor;
      }
      if (!targetCourse || !incomingCourse.carriedForwardFromCourseId) continue;
      const mappedPredecessorId = courseIdMap.get(incomingCourse.carriedForwardFromCourseId);
      if (!mappedPredecessorId) continue;
      if (isExistingLocalArchive(targetCourse)) {
        if (mappedPredecessorId !== targetCourse.carriedForwardFromCourseId) summary.archiveConflicts++;
        continue;
      }
      if (targetCourse.carriedForwardFromCourseId) continue;
      if (mappedPredecessorId && mappedPredecessorId !== targetCourse.id) {
        targetCourse.carriedForwardFromCourseId = mappedPredecessorId;
      }
    }

    const reviewedCourses = new Set();
    const targetKey = result => `${result.studentId}|${result.term}`;
    for (const incomingCourse of incoming.courses || []) {
      const targetCourse = coursesById.get(courseIdMap.get(incomingCourse.id));
      if (!targetCourse) continue;
      const isNewArchive = !!targetCourse.archivedAt && coursesAddedByThisMerge.has(targetCourse.id);
      const isExistingArchive = !!targetCourse.archivedAt && !isNewArchive;
      for (const grade of incomingCourse.partGradeOverrides || []) {
        const studentId = studentIdMap.get(grade.studentId);
        const local = getPartGrade(targetCourse, studentId, grade.term, grade.part);
        if (local === grade.value) continue;
        if (isExistingArchive) {
          summary.archiveConflicts++;
        } else if (local !== null) {
          throw new Error('Zusammenführen abgebrochen. Widersprüchliche Teilnoten für ' +
            grade.part + ' im Halbjahr ' + grade.term + ' in „' + targetCourse.name + '“.');
        } else {
          targetCourse.partGradeOverrides.push({ ...grade, studentId });
          if (!isNewArchive) compareWeights(incomingCourse, targetCourse, grade.term);
        }
      }
      targetCourse.termResults = Array.isArray(targetCourse.termResults) ? targetCourse.termResults : [];
      const existing = new Set(targetCourse.termResults.map(targetKey));
      for (const result of incomingCourse.termResults || []) {
        const mappedStudentId = studentIdMap.get(result.studentId);
        if (!mappedStudentId) continue;
        const mapped = { studentId: mappedStudentId, term: result.term, points: result.points };
        if (existing.has(targetKey(mapped))) {
          const local = targetCourse.termResults.find(item => targetKey(item) === targetKey(mapped));
          if (local.points !== mapped.points) summary.termResultConflicts++;
          continue;
        }
        if (isExistingArchive) {
          summary.archiveConflicts++;
          continue;
        }
        targetCourse.termResults.push(mapped);
        existing.add(targetKey(mapped));
      }
    }

    const sourceCourses = new Map(incoming.courses.map(course => [course.id, course]));
    const reviewedGrades = new Map();
    function compareWeights(source, target, term) {
      if (reviewedCourses.has(source.id)) return;
      reviewedCourses.add(source.id);
      const before = weightShares(source, term, incoming.settings, categoryIdMap);
      const after = weightShares(target, term, result.settings);
      const report = (label, from, to) => {
        if (Math.abs(from - to) < 1e-10) return;
        summary.calculationChanges.push({ kind: 'weight', courseId: target.id, courseName: courseLabel(target),
          label, from, to });
      };
      const previousCount = summary.calculationChanges.length;
      for (const category of resultCategories) {
        report(category.name, before.categories.get(category.id) || 0, after.categories.get(category.id) || 0);
      }
      // In upper secondary courses the term-specific split can differ from the
      // category percentages, especially for a basic course without a template.
      if (summary.calculationChanges.length === previousCount || target.schemaMode === SCHEMA_MODES.UPPERSEC) {
        for (const part of ['AT', 'ST']) report(part, before.parts[part], after.parts[part]);
      }
    }
    function compareGrade(score, source, target) {
      if (target.archivedAt || target.schemaMode !== SCHEMA_MODES.GRADES) return;
      const from = getNumericScoreForEntry(score, source, incoming.settings);
      const to = getNumericScoreForEntry(score, target, result.settings);
      if (from === to) return;
      const label = String(score.valueRaw).trim();
      if (!reviewedGrades.has(target.id)) reviewedGrades.set(target.id, new Set());
      if (reviewedGrades.get(target.id).has(label)) return;
      reviewedGrades.get(target.id).add(label);
      summary.calculationChanges.push({ kind: 'grade', courseId: target.id, courseName: courseLabel(target),
        label, from, to });
    }

    const touchedCategories = new Set();
    const changedAssignments = [];
    const assessmentsById = new Map((result.assessments || []).map(a => [a.id, a]));
    for (const assessment of incoming.assessments || []) {
      const mappedCourseId = courseIdMap.get(assessment.courseId);
      const mappedCourse = coursesById.get(mappedCourseId);
      const isNewImportedArchive = mappedCourse && mappedCourse.archivedAt && coursesAddedByThisMerge.has(mappedCourse.id);
      const skippedExistingArchive = mappedCourse && mappedCourse.archivedAt && !isNewImportedArchive;
      for (const studentId of Object.keys(assessment.scores || {})) noteStudentReference(studentId, !skippedExistingArchive);
      for (const row of assessment.correction?.rows || []) noteStudentReference(row.studentId, !skippedExistingArchive);
      if (!mappedCourseId) continue;
      if (mappedCourse && mappedCourse.archivedAt && !isNewImportedArchive) {
        // Bestehende Archive bleiben unveraendert. Die Zusammenfassung meldet
        // jedoch nur tatsaechlich verworfene Unterschiede und neue Inhalte.
        const archivedProbe = {
          ...assessment,
          courseId: mappedCourseId,
          categoryId: assessment.categoryId,
          subcategoryId: assessment.subcategoryId || null
        };
        const sameId = assessmentsById.get(assessment.id);
        const archivedTarget = sameId && sameId.courseId === mappedCourseId ? sameId : null;
        if (!archivedTarget) {
          if (assessment.correction) throw new Error('Eine Korrektur kann nicht in ein bestehendes Archiv eingefügt werden.');
          summary.archiveConflicts += 1 + Object.entries(assessment.scores || {})
            .filter(([studentId]) => studentIdMap.has(studentId)).length;
          continue;
        }
        mergeCorrection(archivedTarget, assessment, studentIdMap, semanticEqual, true);
        if (!semanticEqual(assessmentMetadata(archivedTarget), assessmentMetadata(archivedProbe))) {
          if (assessment.correction) throw new Error('Die Korrektur gehört zu einer abweichenden archivierten Leistung.');
          summary.archiveConflicts++;
        }
        for (const [oldStudentId, score] of Object.entries(assessment.scores || {})) {
          const mappedStudentId = studentIdMap.get(oldStudentId);
          if (!mappedStudentId) continue;
          const localScore = archivedTarget.scores && archivedTarget.scores[mappedStudentId];
          if (!localScore || !semanticEqual(scoreSemantics(localScore), scoreSemantics(score))) {
            summary.archiveConflicts++;
          }
        }
        continue;
      }
      // Neue Archive behalten die Kategorie-IDs ihres historischen Snapshots;
      // aktive Kurse werden weiterhin auf die aktuellen Settings remappt.
      const mappedCategoryId = isNewImportedArchive ? assessment.categoryId : (categoryIdMap.get(assessment.categoryId) || assessment.categoryId);
      const mappedSubcategoryId = isNewImportedArchive
        ? (assessment.subcategoryId || null)
        : (assessment.subcategoryId ? (subcategoryIdMap.get(JSON.stringify([assessment.categoryId, assessment.subcategoryId])) || assessment.subcategoryId) : null);
      const probe = { ...assessment, courseId: mappedCourseId, categoryId: mappedCategoryId, subcategoryId: mappedSubcategoryId };
      if (!mappedCourse.archivedAt && probe.termAssignment === 'auto' && probe.date) {
        const date = parseAssessmentDateValue(probe.date);
        if (date) probe.term = resolveAssessmentTermFromDateValue(date, mappedCourse, result.settings);
      }
      let target = assessmentsById.get(assessment.id);
      let accepted = !target;
      if (!target) {
        target = clone(probe);
        delete target.correction;
        target.scores = {};
        result.assessments.push(target); assessmentsById.set(target.id, target); summary.assessmentsAdded++;
      } else if (!semanticEqual(assessmentMetadata(target), assessmentMetadata(probe))) {
        if (target.correction || assessment.correction) throw new Error('Korrekturkonflikt durch abweichende Leistungsdaten.');
        summary.assessmentMetadataConflicts++;
      }
      if ((target.correction || assessment.correction) && target.courseId !== mappedCourseId) {
        throw new Error('Korrekturkonflikt durch abweichenden Kurs.');
      }
      const sourceCourse = sourceCourses.get(assessment.courseId);
      const previousRows = target.correction?.rows.length || 0;
      if (assessment.correction && !target.correction) accepted = true;
      mergeCorrection(target, assessment, studentIdMap, semanticEqual);
      if (target.correction?.rows.length > previousRows) accepted = true;
      target.scores = target.scores || {};
      for (const [oldStudentId, score] of Object.entries(assessment.scores || {})) {
        const mappedStudentId = studentIdMap.get(oldStudentId);
        if (!mappedStudentId) continue;
        if (target.scores[mappedStudentId]) {
          if (!semanticEqual(scoreSemantics(target.scores[mappedStudentId]), scoreSemantics(score))) {
            summary.scoreConflicts++;
          }
          continue;
        }
        target.scores[mappedStudentId] = clone(score);
        accepted = true;
      }
      if (mappedCourse.archivedAt) continue;
      if (target.categoryId !== mappedCategoryId || (target.subcategoryId || null) !== mappedSubcategoryId) {
        changedAssignments.push({ assessment, target, mappedCategoryId, mappedCourse });
      }
      if (!accepted) continue;
      touchedCategories.add(JSON.stringify([mappedCourseId, mappedCategoryId]));
      touchedCategories.add(JSON.stringify([mappedCourseId, target.categoryId]));
      compareWeights(sourceCourse, mappedCourse, assessment.term);
      if (target.term !== assessment.term) {
        const change = describePeriodChange(
          assessment, mappedCourse, target.term, incoming.settings, result.settings, sourceCourse
        );
        change.courseName = courseLabel(mappedCourse);
        if (target.title !== assessment.title) change.title += ' → ' + target.title;
        summary.periodChanges.push(change);
      }
    }
    // A new value in B can change the average together with a previously
    // imported value in A. Check all participating assignments, including A.
    for (const { assessment, target, mappedCategoryId, mappedCourse } of changedAssignments) {
      if (![mappedCategoryId, target.categoryId].some(id => touchedCategories.has(JSON.stringify([mappedCourse.id, id])))) continue;
      const from = assignmentLabel(incoming.settings, assessment);
      const to = assignmentLabel(result.settings, target);
      if (assessment.subcategoryId || target.subcategoryId) {
        throw new Error('Zusammenführen abgebrochen. Abweichende Unterkategorie in ' + courseLabel(mappedCourse) +
          ' · ' + target.title + ' (Sicherung ' + from + ', lokal ' + to + '). Bitte die Zuordnung abgleichen und eine neue Sicherung erstellen.');
      }
      summary.calculationChanges.push({ kind: 'category', courseId: mappedCourse.id, courseName: courseLabel(mappedCourse),
        label: target.title, from, to });
    }
    for (const assessment of result.assessments) {
      if (!touchedCategories.has(JSON.stringify([assessment.courseId, assessment.categoryId]))) continue;
      const course = coursesById.get(assessment.courseId);
      checkMapping(course, assessment.categoryId, null);
      if (!assessment.subcategoryId) continue;
      checkMapping(course, assessment.categoryId, assessment.subcategoryId);
      const incompatible = incompatibleSubcategories.get(JSON.stringify([assessment.categoryId, assessment.subcategoryId]));
      if (incompatible) {
        throw new Error('Zusammenführen abgebrochen. Abweichende Untergewichtung in ' + courseLabel(coursesById.get(assessment.courseId)) +
          ' · ' + incompatible + '. Bitte die Gewichte in beiden Beständen abgleichen oder getrennte Unterkategorien verwenden und eine neue Sicherung erstellen.');
      }
    }
    const importedModes = subcategoryModes(incoming);
    const mergedModes = subcategoryModes(result);
    for (const a of result.assessments) {
      if (!touchedCategories.has(JSON.stringify([a.courseId, a.categoryId]))) continue;
      for (const [origin, modes] of [['lokal', localModes], ['Sicherung', importedModes]]) {
        const previous = modes.get(a.id);
        for (const [scope, after] of Object.entries(mergedModes.get(a.id) || {})) {
          const before = previous?.[scope];
          if (!before || !after || before.weighted === after.weighted) continue;
          const rule = weighted => weighted ? 'Gewichte der Unterkategorien' : 'nur Gewichte der Leistungen';
          throw new Error('Zusammenführen abgebrochen. ' + courseLabel(coursesById.get(a.courseId)) +
            ' · ' + assignmentLabel(result.settings, a) + ' · ' + after.period + ' (' + origin + ' ' +
            rule(before.weighted) + ', nach dem Import ' + rule(after.weighted) +
            '). Bitte die Unterkategorien und ihre Gewichte bei allen Leistungen prüfen, auch bei leeren.');
        }
      }
    }
    for (const assessment of incoming.assessments) {
      if (!reviewedCourses.has(assessment.courseId)) continue;
      const target = assessmentsById.get(assessment.id);
      checkMapping(coursesById.get(target.courseId), categoryIdMap.get(assessment.categoryId), null);
      for (const [id, score] of Object.entries(assessment.scores || {})) {
        const kept = target.scores[studentIdMap.get(id)];
        if (kept && kept.status === score.status && kept.valueRaw === score.valueRaw) {
          compareGrade(score, sourceCourses.get(assessment.courseId), coursesById.get(target.courseId));
        }
      }
    }
    const retainedAddedStudentIds = new Set();
    for (const student of incoming.students || []) {
      const mappedStudentId = studentIdMap.get(student.id);
      if (!studentsAddedByThisMerge.has(mappedStudentId)) continue;
      const status = studentReferenceState.get(student.id);
      if (!status || status.hasAcceptedReference) retainedAddedStudentIds.add(mappedStudentId);
    }
    let skippedOnlyStudents = 0;
    result.students = result.students.filter(student => {
      const remove = studentsAddedByThisMerge.has(student.id) && !retainedAddedStudentIds.has(student.id);
      if (remove) skippedOnlyStudents++;
      return !remove;
    });
    summary.studentsAdded -= skippedOnlyStudents;
    return { state: ensureStateShape(result), summary };
  }

  return { mergeImportedStateIntoCurrent };
}
