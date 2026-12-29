'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEsmGraph } = require('./harness/load-esm-graph.js');
const { loadModules } = require('./harness/load.js');
const { buildCourseState, addAssessment, setScore } = require('./harness/fixtures.js');

function loadImportMerge(modules) {
  const graph = loadEsmGraph('src/transfer/import-merge.js');
  return graph.exports.createImportMerge({
    ensureStateShape: modules.DomainModel.ensureStateShape,
    createEmptyState: modules.DomainModel.createEmptyState,
    generateId: modules.DomainModel.generateId
  }).mergeImportedStateIntoCurrent;
}

test('merge preserves both computed grades for colliding template names or IDs, including on replay', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const setup = (id, writtenPercent) => {
    const ctx = buildCourseState(modules, { studentCount: 1 });
    ctx.course.weightTemplateId = id;
    ctx.state.settings.weightTemplates.push({ id, name: 'Fachkonferenz', items: [
      { categoryId: ctx.categoryIds.written, weightPercent: writtenPercent },
      { categoryId: ctx.categoryIds.oral, weightPercent: 100 - writtenPercent }
    ] });
    for (const [categoryId, value] of [[ctx.categoryIds.written, '5'], [ctx.categoryIds.oral, '1']]) {
      setScore(modules, addAssessment(modules, ctx, { categoryId }), ctx.students[0].id, value);
    }
    return ctx;
  };
  for (const importId of ['local-template', 'new-template']) {
    const local = setup('local-template', 80);
    const incoming = setup(importId, 20);
    const { state } = merge(local.state, incoming.state);
    for (const [ctx, expected] of [[local, 4.2], [incoming, 1.8]]) {
      const course = state.courses.find(item => item.id === ctx.course.id);
      const assessments = state.assessments.filter(item => item.courseId === course.id);
      const grade = modules.GradingLogic.computeWeightedOverallForAssessments(assessments, course,
        ctx.students[0].id, state.settings);
      assert.ok(Math.abs(grade - expected) < 1e-8, 'expected ' + expected + ', got ' + grade);
    }
    assert.equal(merge(state, incoming.state).state.settings.weightTemplates.length, state.settings.weightTemplates.length);
  }
});

test('merge preserves the Berlin AT/ST rule even when the profile needs a different ID', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const { DomainModel, GradingLogic } = modules;
  const source = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const { course, categoryIds, students, state } = source;
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q1-q2' };
  course.weightTemplateId = DomainModel.RECOMMENDED_WEIGHT_TEMPLATE_IDS.SEKII_ONE_EXAM;
  const term = '2026-H1';
  for (const [categoryId, value] of [[categoryIds.oral, '14'], [categoryIds.written, '2']]) {
    setScore(modules, addAssessment(modules, source, { categoryId, term }), students[0].id, value);
  }
  const local = structuredClone(state);
  local.courses = [];
  local.assessments = [];
  const template = local.settings.weightTemplates.find(item => item.id === course.weightTemplateId);
  template.items.forEach((item, index) => { item.weightPercent = [40, 50, 10][index]; });
  const grade = (data, current) => GradingLogic.computeWeightedOverallForAssessments(
    data.assessments, current, students[0].id, data.settings, term
  );
  assert.equal(grade(state, course), 10);
  const unchanged = merge(local, state);
  assert.equal(unchanged.summary.calculationChanges.length, 0);
  assert.equal(grade(unchanged.state, unchanged.state.courses[0]), 10);

  for (const data of [local, state]) {
    data.settings.categories.find(item => item.id === categoryIds.other).part = 'ST';
  }
  const imported = merge(local, state);
  const target = imported.state.courses[0];
  assert.equal(grade(state, course), 10);
  assert.notEqual(target.weightTemplateId, course.weightTemplateId);
  assert.equal(grade(imported.state, target), 10);
  assert.equal(imported.summary.calculationChanges.length, 0);
  const reopened = DomainModel.ensureStateShape(structuredClone(imported.state));
  assert.equal(grade(reopened, reopened.courses[0]), 10);
  assert.equal(merge(imported.state, state).summary.calculationChanges.length, 0);
});

function checkBasicCourseMerge(onlyPartGrade) {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const { DomainModel, GradingLogic } = modules;
  const term = '2026-H1';
  const source = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const { course, categoryIds, students, state } = source;
  const studentId = students[0].id;
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q1-q2' };
  course.weightTemplateId = DomainModel.RECOMMENDED_WEIGHT_TEMPLATE_IDS.SEKII_TWO_EXAMS;
  if (!onlyPartGrade) {
    state.settings.categories.find(item => item.id === categoryIds.other).active = false;
    const template = state.settings.weightTemplates.find(item => item.id === course.weightTemplateId);
    template.items.forEach((item, index) => { item.weightPercent = [50, 50, 0][index]; });
  }
  for (const [categoryId, value] of [[categoryIds.oral, '14'], [categoryIds.written, '2']]) {
    setScore(modules, addAssessment(modules, source, { categoryId, term }), studentId, value);
  }
  const local = structuredClone(state);
  local.courses[0].weightTemplateId = null;
  if (onlyPartGrade) DomainModel.setPartGrade(state, course.id, studentId, term, 'ST', 5);
  else local.assessments = [];
  const grade = data => GradingLogic.computeWeightedOverallForAssessments(
    data.assessments, data.courses[0], studentId, data.settings, term
  );
  assert.equal(grade(state), onlyPartGrade ? 9.5 : 8);
  assert.equal(grade(local), onlyPartGrade ? 10 : null);
  const imported = merge(local, state);
  assert.equal(grade(imported.state), onlyPartGrade ? 11 : 10);
  const changes = imported.summary.calculationChanges;
  assert.equal(changes.length, onlyPartGrade ? 5 : 2);
  for (const [part, to] of [['AT', 200 / 3], ['ST', 100 / 3]]) {
    const change = changes.find(item => item.label === part);
    assert.equal(change.kind, 'weight');
    assert.equal(change.from, 50);
    assert.ok(Math.abs(change.to - to) < 1e-10);
  }
  assert.equal(merge(imported.state, state).summary.calculationChanges.length, 0);
}

test('merge previews the Q1 basic course split without a local template', () => checkBasicCourseMerge(false));
test('merge previews the Q1 basic course split when only a manual part grade is new', () => checkBasicCourseMerge(true));

test('merge compares all template entries even if a legacy template repeats one category', () => {
  const modules = loadModules();
  const local = buildCourseState(modules), incoming = buildCourseState(modules);
  for (const [ctx, duplicate] of [[local, false], [incoming, true]]) {
    ctx.course.weightTemplateId = 'individual';
    const categories = [ctx.categoryIds.written, duplicate ? ctx.categoryIds.written : ctx.categoryIds.oral];
    ctx.state.settings.weightTemplates.push({ id: 'individual', name: 'Fachkonferenz',
      items: categories.map(categoryId => ({ categoryId, weightPercent: 50 })) });
  }
  const { state } = loadImportMerge(modules)(local.state, incoming.state);
  const targetId = state.courses.find(c => c.id === incoming.course.id).weightTemplateId;
  const template = state.settings.weightTemplates.find(t => t.id === targetId);
  assert.deepEqual(Array.from(template.items, item => item.categoryId), [local.categoryIds.written, local.categoryIds.written]);
});

test('merge reports a different membership status and preserves the local enrollment', () => {
  const modules = loadModules();
  for (const localWithdrawn of [true, false]) {
    const ctx = buildCourseState(modules, { studentCount: 1 });
    const incoming = JSON.parse(JSON.stringify(ctx.state));
    if (localWithdrawn) ctx.course.enrollments[0].withdrawn = true;
    else incoming.courses[0].enrollments[0].withdrawn = true;
    const merge = loadImportMerge(modules);
    const result = merge(ctx.state, incoming);
    assert.equal(result.summary.enrollmentStatusConflicts, 1);
    assert.equal(!!result.state.courses[0].enrollments[0].withdrawn, localWithdrawn);
    const imported = merge(modules.DomainModel.createEmptyState(), incoming);
    assert.equal(imported.summary.enrollmentStatusConflicts, 0);
    assert.equal(!!imported.state.courses[0].enrollments[0].withdrawn, !localWithdrawn);
  }
});

test('merge rejects student keys that cannot round-trip in a CSV identity field', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const base = modules.DomainModel.createEmptyState(), incoming = buildCourseState(modules).state;
  for (const key of [' ext ', ' ', 42]) {
    incoming.students[0].importKey = key;
    assert.throws(() => merge(base, incoming), /Schülerkennung/);
    assert.throws(() => merge(incoming, base), /Schülerkennung/);
  }
});

test('merge resolves a unique external student key and the original CSV remains repeatable', () => {
  const modules = loadModules();
  const csv = loadEsmGraph('src/transfer/csv-import-orchestrator.js').exports.createCsvImportOrchestrator({
    DomainModel: modules.DomainModel
  });
  const text = 'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag\nbio;Bio;Biologie;8a;ext;Muster;Mia;2010-04-03';
  const create = () => csv.prepareCsvImport(text, modules.DomainModel.createEmptyState()).importCandidate;
  const base = create(), incoming = create();
  const localId = base.students[0].id;
  assert.notEqual(incoming.students[0].id, localId);
  setScore(modules, incoming.assessments[0], incoming.students[0].id, '2');
  const { state } = loadImportMerge(modules)(base, incoming);
  assert.deepEqual(Array.from(state.students, s => s.id), [localId]);
  assert.deepEqual(Array.from(state.courses[0].enrollments, e => e.studentId), [localId]);
  assert.equal(state.assessments.find(a => a.id === incoming.assessments[0].id).scores[localId].valueRaw, '2');
  const replay = csv.prepareCsvImport(text, state);
  assert.deepEqual(Array.from(replay.errors), []);
  assert.equal(replay.createdStudents + replay.createdEnrollments, 0);

  const merge = loadImportMerge(modules);
  incoming.students[0].birthDate = '2010-04-04';
  assert.throws(() => merge(base, incoming), /Schüler|Person/);
  incoming.students[0].birthDate = '2010-04-03';
  incoming.students.push({ ...incoming.students[0], id: 'other' });
  assert.throws(() => merge(base, incoming), /Schüler|Person/);
  assert.throws(() => merge(incoming, base), /Schüler|Person/);
});

test('R07 – CSV von A nach B, Sicherung zurück nach A', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const a = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const b = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  b.course.importKey = a.course.id;
  b.students[0].importKey = a.students[0].id;
  const original = addAssessment(modules, a, { categoryId: a.categoryIds.written, title: 'Klausur' });
  const exam = addAssessment(modules, b, { categoryId: b.categoryIds.written, title: 'Klausur' });
  setScore(modules, original, a.students[0].id, '0');
  setScore(modules, exam, b.students[0].id, '13');

  const { state, summary } = merge(a.state, b.state);
  assert.equal(summary.coursesAdded, 0);
  assert.equal(state.courses.length, 1);
  assert.equal(state.courses[0].id, a.course.id);
  assert.equal(state.courses[0].importKey, null);
  const returned = merge(b.state, state);
  assert.equal(returned.summary.coursesAdded, 0);
  assert.equal(returned.state.courses.length, 1);
  assert.equal(returned.state.courses[0].id, b.course.id);
  assert.equal(returned.state.courses[0].importKey, a.course.id);
  for (const [merged, local] of [[state, a], [returned.state, b]]) {
    assert.equal(merged.assessments.length, 2);
    for (const [assessment, raw] of [[original, '0'], [exam, '13']]) {
      const item = merged.assessments.find(entry => entry.id === assessment.id);
      assert.equal(item.courseId, local.course.id);
      assert.equal(item.scores[local.students[0].id].valueRaw, raw);
    }
  }
});

test('R07 – Kreuzvergleich von Kurs-ID und Importschlüssel bleibt auf Schuljahr, Schema und Archivstatus begrenzt', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  for (const difference of ['year', 'schema', 'archive']) {
    const a = buildCourseState(modules, { studentCount: 0 });
    const b = buildCourseState(modules, { studentCount: 0, schemaMode: difference === 'schema' ? 'uppersec' : 'grades' });
    a.course.schoolYearStartYear = 2026;
    b.course.schoolYearStartYear = difference === 'year' ? 2025 : 2026;
    b.course.importKey = a.course.id;
    if (difference === 'archive') modules.DomainModel.archiveCourse(a.state, a.course.id);
    assert.equal(merge(a.state, b.state).state.courses.length, 2, difference);
    assert.equal(merge(b.state, a.state).state.courses.length, 2, difference);
  }
});

test('R07 – zwei Ansprüche auf dasselbe Ziel oder mehrere Treffer brechen die Übernahme unverändert ab', () => {
  const modules = loadModules();
  const merge = loadImportMerge(modules);
  const local = modules.DomainModel.createEmptyState();
  const incoming = modules.DomainModel.createEmptyState();
  const course = (id, importKey) => modules.DomainModel.createCourse({ id, name: 'Bio', importKey });
  local.courses.push(course('kurs-a', 'extern'));
  incoming.courses.push(course('kurs-b', 'KURS-A'), course('kurs-c', 'extern'));
  const localBefore = structuredClone(local);
  const localAfter = structuredClone(localBefore);
  assert.throws(() => merge(localAfter, incoming), /mehrere eingehende Kurse.*denselben Zielkurs/i);
  assert.deepEqual(localAfter, localBefore);
  assert.throws(() => merge(incoming, localAfter), /Kursidentität.*widersprüchlich/i);
  assert.deepEqual(localAfter, localBefore);
});

test('C1: imported active Q4 courses keep their written role when category IDs are mapped', () => {
  const modules = loadModules();
  const base = modules.DomainModel.createEmptyState();
  const incoming = buildCourseState(modules, { schemaMode: 'uppersec' });
  incoming.course.upperSecContext = { courseType: 'basic', qualificationYear: 'q3-q4' };
  const source = incoming.state.settings.categories.find(category => category.id === incoming.categoryIds.written);
  source.name = 'Schriftliche Fachprüfung';
  base.settings.categories.push({ id: 'local-exam', name: source.name, active: true, part: 'ST', subcategories: [] });
  for (const [categoryId, score] of [[source.id, '15'], [incoming.categoryIds.oral, '8']]) {
    const assessment = addAssessment(modules, incoming, { categoryId, term: '2025-H2' });
    setScore(modules, assessment, incoming.students[0].id, score);
  }
  const { state } = loadImportMerge(modules)(base, incoming.state);
  const course = state.courses.find(item => item.id === incoming.course.id);
  assert.equal(state.assessments[0].categoryId, 'local-exam');
  const settings = modules.GradingLogic.getSettingsForCourse(course, state);
  assert.equal(modules.GradingLogic.computeWeightedOverallForAssessments(state.assessments, course, incoming.students[0].id, settings, '2025-H2'), 8);
  const conflicting = JSON.parse(JSON.stringify(incoming.state));
  conflicting.courses[0].categoryRoles = { upperSecWrittenCategoryId: incoming.categoryIds.oral };
  const repeated = loadImportMerge(modules)(state, conflicting);
  assert.equal(repeated.summary.upperSecContextConflicts, 1);
  assert.equal(repeated.state.courses[0].categoryRoles.upperSecWrittenCategoryId, 'local-exam');

  modules.DomainModel.archiveCourse(incoming.state, incoming.course.id, 'manual', {});
  const archived = loadImportMerge(modules)(base, incoming.state).state;
  const snapshot = JSON.stringify(archived.courses[0].archiveSnapshot);
  assert.equal(archived.assessments[0].categoryId, source.id);
  assert.equal(modules.DomainModel.restoreCourse(archived, incoming.course.id), true);
  assert.equal(JSON.stringify(archived.courses[0].archiveHistory.at(-1).snapshot), snapshot);
  assert.equal(archived.assessments[0].categoryId, 'local-exam');
  assert.equal(modules.GradingLogic.computeWeightedOverallForAssessments(archived.assessments, archived.courses[0],
    incoming.students[0].id, archived.settings, '2025-H2'), 8);
});

test('merge assigns newly imported dated automatic assessments to the effective local period', () => {
  const modules = loadModules();
  const ctx = buildCourseState(modules);
  const base = JSON.parse(JSON.stringify(ctx.state));
  base.courses[0].termCutoffs = { h2StartMonth: 2, h2StartDay: 1 };
  ctx.course.termCutoffs = { h2StartMonth: 2, h2StartDay: 15 };
  for (const [title, date, termAssignment] of [
    ['dated', '2027-02-08', 'auto'], ['manual', '2027-02-08', 'manual'], ['undated', null, 'auto']
  ]) {
    const assessment = addAssessment(modules, ctx, { categoryId: ctx.categoryIds.oral, title, term: '2026-H1', termAssignment });
    assessment.date = date;
  }
  const merge = loadImportMerge(modules);
  const first = merge(base, ctx.state);
  assert.deepEqual(Array.from(first.state.assessments, item => item.term), ['2026-H2', '2026-H1', '2026-H1']);
  assert.deepEqual(Array.from(first.summary.periodChanges, c => [c.title, c.from, c.to]), [['dated', '2026-H1', '2026-H2']]);
  assert.equal(merge(first.state, ctx.state).summary.periodChanges.length, 0);
  assert.equal(merge(first.state, ctx.state).summary.assessmentMetadataConflicts, 0);
});

test('module merge preserves both inputs and makes a repeated identical import idempotent', () => {
  const modules = loadModules();
  const base = modules.DomainModel.createEmptyState();
  const incoming = buildCourseState(modules);
  addAssessment(modules, incoming, { categoryId: incoming.categoryIds.oral, title: 'Importierte Leistung' });
  const beforeBase = JSON.stringify(base);
  const beforeIncoming = JSON.stringify(incoming.state);
  const mergeImportedStateIntoCurrent = loadImportMerge(modules);

  const first = mergeImportedStateIntoCurrent(base, incoming.state);

  assert.equal(JSON.stringify(base), beforeBase);
  assert.equal(JSON.stringify(incoming.state), beforeIncoming);
  const second = mergeImportedStateIntoCurrent(first.state, incoming.state);
  assert.equal(second.summary.studentsAdded, 0);
  assert.equal(second.summary.coursesAdded, 0);
  assert.equal(second.summary.assessmentsAdded, 0);
});

test('R03: distinct stable ids preserve same-name people, same-description courses and same-title assessments', () => {
  const modules = loadModules();
  const { DomainModel } = modules;
  const base = DomainModel.createEmptyState();
  const incoming = DomainModel.createEmptyState();
  const categoryId = incoming.settings.categories[0].id;
  for (const suffix of ['one', 'two']) {
    const student = DomainModel.createStudent({
      id: `student_${suffix}`,
      lastName: 'Gleichname',
      firstName: 'Mia',
      birthDate: null
    });
    const course = DomainModel.createCourse({
      id: `course_${suffix}`,
      name: 'Gleicher Kurs',
      subject: 'Biologie',
      classLabel: 'T1'
    });
    const assessment = DomainModel.createAssessment({
      id: `assessment_${suffix}`,
      courseId: course.id,
      categoryId,
      title: 'Gleiche Leistung',
      date: '2026-03-12'
    });
    DomainModel.addStudentToState(incoming, student);
    DomainModel.addCourseToState(incoming, course);
    DomainModel.enrollStudentInCourse(incoming, course.id, student.id);
    setScore(modules, assessment, student.id, suffix === 'one' ? '1' : '5');
    DomainModel.addAssessmentToState(incoming, assessment);
  }
  const beforeBase = JSON.stringify(base);
  const beforeIncoming = JSON.stringify(incoming);
  const merge = loadImportMerge(modules);

  const first = merge(base, incoming);

  assert.deepEqual(Array.from(first.state.students, item => item.id).sort(), ['student_one', 'student_two']);
  assert.deepEqual(Array.from(first.state.courses, item => item.id).sort(), ['course_one', 'course_two']);
  assert.deepEqual(Array.from(first.state.assessments, item => item.id).sort(), ['assessment_one', 'assessment_two']);
  assert.equal(first.state.assessments.find(item => item.id === 'assessment_one').scores.student_one.valueRaw, '1');
  assert.equal(first.state.assessments.find(item => item.id === 'assessment_two').scores.student_two.valueRaw, '5');
  assert.equal(JSON.stringify(base), beforeBase);
  assert.equal(JSON.stringify(incoming), beforeIncoming);

  const second = merge(first.state, incoming);
  assert.deepEqual({
    studentsAdded: second.summary.studentsAdded,
    coursesAdded: second.summary.coursesAdded,
    assessmentsAdded: second.summary.assessmentsAdded
  }, { studentsAdded: 0, coursesAdded: 0, assessmentsAdded: 0 });
  assert.deepEqual(second.state, first.state);
});

test('merge identity preflight rejects duplicate ids before normalization', () => {
  const modules = loadModules();
  const incoming = modules.DomainModel.createEmptyState();
  incoming.students.push(
    { id: 'student_duplicate', lastName: 'Eins', firstName: 'A' },
    { id: 'student_duplicate', lastName: 'Zwei', firstName: 'B' }
  );
  let normalizationCalls = 0;
  const merge = loadEsmGraph('src/transfer/import-merge.js').exports.createImportMerge({
    ensureStateShape(value) {
      normalizationCalls++;
      return modules.DomainModel.ensureStateShape(value);
    },
    createEmptyState: modules.DomainModel.createEmptyState,
    generateId: modules.DomainModel.generateId
  }).mergeImportedStateIntoCurrent;

  assert.throws(() => merge(modules.DomainModel.createEmptyState(), incoming), /Schüler: Doppelte ID/);
  assert.equal(normalizationCalls, 0);
});

test('merge preflight rejects contradictory and ambiguous course identity claims atomically', () => {
  const modules = loadModules();
  const { DomainModel } = modules;
  const base = DomainModel.createEmptyState();
  const first = DomainModel.createCourse({ id: 'course_first', name: 'Erster Kurs', subject: 'Biologie', classLabel: 'T1' });
  const second = DomainModel.createCourse({ id: 'course_second', name: 'Zweiter Kurs', subject: 'Chemie', classLabel: 'T1' });
  first.importKey = 'external-first';
  second.importKey = 'external-second';
  DomainModel.addCourseToState(base, first);
  DomainModel.addCourseToState(base, second);
  const merge = loadImportMerge(modules);

  const contradictory = DomainModel.createEmptyState();
  contradictory.courses.push({ ...JSON.parse(JSON.stringify(first)), importKey: second.importKey });
  const beforeContradictory = JSON.stringify(contradictory);
  assert.throws(() => merge(base, contradictory), /Kursidentität.*widersprüchlich/i);
  assert.equal(JSON.stringify(contradictory), beforeContradictory);

  const ambiguous = DomainModel.createEmptyState();
  ambiguous.courses.push(
    { ...JSON.parse(JSON.stringify(first)), importKey: null },
    { ...JSON.parse(JSON.stringify(first)), id: 'course_incoming_alias', importKey: first.importKey }
  );
  assert.throws(() => merge(base, ambiguous), /mehrere eingehende Kurse.*denselben Zielkurs/i);
});

test('merge preflight rejects course structure and assessment course collisions', () => {
  const modules = loadModules();
  const { DomainModel } = modules;
  const local = buildCourseState(modules, { studentCount: 1 });
  local.course.schoolYearStartYear = 2025;
  const merge = loadImportMerge(modules);

  const changedStructure = JSON.parse(JSON.stringify(local.state));
  changedStructure.courses[0].schoolYearStartYear = 2026;
  assert.throws(() => merge(local.state, changedStructure), /strukturellen Kurskontext/i);

  const otherCourse = DomainModel.createCourse({ id: 'course_other', name: 'Anderer Kurs', subject: 'Chemie', classLabel: 'T1' });
  DomainModel.addCourseToState(local.state, otherCourse);
  const localAssessment = addAssessment(modules, local, { id: 'assessment_shared', categoryId: local.categoryIds.oral, title: 'Lokal' });
  const incoming = JSON.parse(JSON.stringify(local.state));
  incoming.assessments = [{ ...JSON.parse(JSON.stringify(localAssessment)), courseId: otherCourse.id }];
  assert.throws(() => merge(local.state, incoming), /Leistungs-ID.*anderen Kurs/i);
});

test('same assessment id keeps local metadata and counts one metadata conflict separately from scores', () => {
  const modules = loadModules();
  const local = buildCourseState(modules, { studentCount: 1 });
  const assessment = addAssessment(modules, local, {
    id: 'assessment_stable',
    categoryId: local.categoryIds.oral,
    title: 'Lokaler Titel',
    date: '2026-02-01'
  });
  setScore(modules, assessment, local.students[0].id, '1');
  const incoming = JSON.parse(JSON.stringify(local.state));
  incoming.students[0].lastName = 'Geänderter Personenname';
  incoming.courses[0].name = 'Geänderter Kursname';
  incoming.assessments[0].title = 'Importierter Titel';
  incoming.assessments[0].date = '2026-02-03';
  incoming.assessments[0].weight = 3;
  incoming.assessments[0].scores[local.students[0].id].valueRaw = '5';

  const merged = loadImportMerge(modules)(local.state, incoming);

  assert.equal(merged.state.students.length, 1);
  assert.equal(merged.state.students[0].lastName, local.students[0].lastName);
  assert.equal(merged.state.courses.length, 1);
  assert.equal(merged.state.courses[0].name, local.course.name);
  assert.equal(merged.state.assessments.length, 1);
  assert.equal(merged.state.assessments[0].title, 'Lokaler Titel');
  assert.equal(merged.state.assessments[0].date, '2026-02-01');
  assert.equal(merged.state.assessments[0].scores[local.students[0].id].valueRaw, '1');
  assert.equal(merged.summary.assessmentMetadataConflicts, 1);
  assert.equal(merged.summary.scoreConflicts, 1);
});

test('D4: merge transports term provenance and keeps local provenance on one metadata conflict', () => {
  const modules = loadModules();
  const local = buildCourseState(modules, { studentCount: 1 });
  const localAssessment = addAssessment(modules, local, {
    id: 'assessment_d4_local', categoryId: local.categoryIds.oral,
    title: 'D4', date: '2026-02-05', term: '2025-H2', termAssignment: 'manual'
  });
  const incoming = JSON.parse(JSON.stringify(local.state));
  incoming.assessments[0].term = '2025-H1';
  incoming.assessments[0].termAssignment = 'auto';

  const merge = loadImportMerge(modules);
  const conflict = merge(local.state, incoming);
  assert.equal(conflict.summary.assessmentMetadataConflicts, 1);
  assert.equal(conflict.state.assessments[0].term, '2025-H2');
  assert.equal(conflict.state.assessments[0].termAssignment, 'manual');
  assert.equal(localAssessment.termAssignment, 'manual');

  const newIncoming = buildCourseState(modules, { studentCount: 1 });
  const added = addAssessment(modules, newIncoming, {
    id: 'assessment_d4_added', categoryId: newIncoming.categoryIds.oral,
    title: 'Auto', date: '2026-02-05', term: '2025-H1', termAssignment: 'auto'
  });
  const first = merge(modules.DomainModel.createEmptyState(), newIncoming.state);
  assert.equal(first.state.assessments[0].term, added.term);
  assert.equal(first.state.assessments[0].termAssignment, 'auto');
  const second = merge(first.state, newIncoming.state);
  assert.equal(second.summary.assessmentsAdded, 0);
  assert.deepEqual(second.state, first.state);
});

test('a unique contextual course import key maps different ids while another school year stays separate', () => {
  const modules = loadModules();
  const { DomainModel } = modules;
  const base = DomainModel.createEmptyState();
  const localCourse = DomainModel.createCourse({
    id: 'course_local', name: 'Lokaler Name', subject: 'Biologie', classLabel: 'T1', schoolYearStartYear: 2025
  });
  localCourse.importKey = 'external-course-key';
  DomainModel.addCourseToState(base, localCourse);
  const sameContext = DomainModel.createEmptyState();
  const alias = DomainModel.createCourse({
    id: 'course_foreign', name: 'Geänderter Importname', subject: 'Biologie', classLabel: 'T1', schoolYearStartYear: 2025
  });
  alias.importKey = localCourse.importKey;
  DomainModel.addCourseToState(sameContext, alias);
  const merge = loadImportMerge(modules);

  const mapped = merge(base, sameContext);
  assert.equal(mapped.state.courses.length, 1);
  assert.equal(mapped.state.courses[0].id, 'course_local');
  assert.equal(mapped.state.courses[0].name, 'Lokaler Name');

  const differentYear = DomainModel.createEmptyState();
  const later = DomainModel.createCourse({
    id: 'course_later', name: 'Lokaler Name', subject: 'Biologie', classLabel: 'T1', schoolYearStartYear: 2026
  });
  later.importKey = localCourse.importKey;
  DomainModel.addCourseToState(differentYear, later);
  const separated = merge(base, differentYear);
  assert.deepEqual(Array.from(separated.state.courses, course => course.id).sort(), ['course_later', 'course_local']);
});

test('D2 preserves metadata on existing local archives while carrying metadata onto new imported archives', () => {
  const modules = loadModules();
  const { DomainModel } = modules;
  const local = buildCourseState(modules, { studentCount: 1 });
  DomainModel.archiveCourse(local.state, local.course.id, 'manual', {});
  DomainModel.ensureStateShape(local.state);
  const archivedLocalCourseBefore = JSON.parse(JSON.stringify(local.course));
  const incoming = JSON.parse(JSON.stringify(local.state));
  const incomingLocalArchive = incoming.courses.find(course => course.id === local.course.id);
  const predecessor = DomainModel.createCourse({
    id: 'course_archive_predecessor', name: 'Vorgänger', subject: 'Biologie', classLabel: 'T0'
  });
  incoming.courses.push(predecessor);
  incomingLocalArchive.importKey = 'incoming-archive-key';
  incomingLocalArchive.carriedForwardFromCourseId = predecessor.id;

  const incomingArchive = DomainModel.createCourse({
    id: 'course_new_imported_archive', name: 'Neues Archiv', subject: 'Biologie', classLabel: 'T1'
  });
  DomainModel.addCourseToState(incoming, incomingArchive);
  DomainModel.archiveCourse(incoming, incomingArchive.id, 'manual', {});
  const newArchive = incoming.courses.find(course => course.id === incomingArchive.id);
  newArchive.importKey = 'new-archive-key';
  newArchive.carriedForwardFromCourseId = predecessor.id;
  const localBefore = JSON.stringify(local.state);
  const incomingBefore = JSON.stringify(incoming);
  const merge = loadImportMerge(modules);

  const first = merge(local.state, incoming);

  const archivedResult = first.state.courses.find(course => course.id === local.course.id);
  assert.deepEqual(JSON.parse(JSON.stringify(archivedResult)), archivedLocalCourseBefore);
  assert.equal(first.summary.archiveConflicts, 2, 'each discarded archive metadata addition is reported');
  assert.equal(first.summary.assessmentMetadataConflicts, 0, 'archive metadata is not counted as active-assessment metadata');
  const importedArchiveResult = first.state.courses.find(course => course.id === incomingArchive.id);
  assert.equal(importedArchiveResult.importKey, 'new-archive-key');
  assert.equal(importedArchiveResult.carriedForwardFromCourseId, predecessor.id);

  const repeated = merge(first.state, incoming);
  assert.deepEqual(repeated.state, first.state, 'repeating the merge does not alter either archive');
  assert.equal(repeated.summary.coursesAdded, 0);
  assert.equal(JSON.stringify(local.state), localBefore);
  assert.equal(JSON.stringify(incoming), incomingBefore);

  const identicalArchive = merge(local.state, JSON.parse(JSON.stringify(local.state)));
  assert.equal(identicalArchive.summary.archiveConflicts, 0, 'unchanged archive metadata remains conflict-free');
});

test('correction merge remaps private rows, survives replay and rejects conflicting identity or feedback',()=>{
  const m=loadModules(),merge=loadImportMerge(m);
  const local=buildCourseState(m,{studentCount:1});
  const student=local.students[0];
  const a=addAssessment(m,local,{categoryId:local.categoryIds.written,term:'2026-H1'});
  const incoming=JSON.parse(JSON.stringify(local.state));
  const other=incoming.students[0];
  other.importKey=student.id;
  other.id='external-student';
  incoming.courses[0].enrollments[0].studentId=other.id;
  const {createRow,createSheet}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  const sheet=createSheet(suggestProfile(local.course));
  sheet.rows.push({...createRow(other.id),comment:'Individuell'});
  incoming.assessments[0].correction=sheet;
  const merged=merge(local.state,incoming).state;
  assert.equal(merged.assessments[0].correction.rows[0].studentId,student.id);
  assert.equal(merge(merged,incoming).state.assessments[0].correction.rows.length,1);
  sheet.rows[0].comment='Abweichend';
  assert.throws(()=>merge(merged,incoming),/Korrektur/);
  assert.equal(a.correction,undefined);
  other.id=student.id;
  delete other.importKey;
  other.lastName='Andere Person';
  sheet.rows[0].studentId=student.id;
  incoming.courses[0].enrollments[0].studentId=student.id;
  assert.throws(()=>merge(local.state,incoming),/Identität/);
});

test('merge previews local weights and used grade values once, ignoring order, unused labels and replay', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m);
  c.course.weightTemplateId = 'individual';
  c.state.settings.weightTemplates.push({ id: 'individual', name: 'Fach', items: [
    { categoryId: c.categoryIds.written, weightPercent: 80 },
    { categoryId: c.categoryIds.oral, weightPercent: 20 }
  ] });
  c.state.settings.gradeMapping['2+'] = 1.75;
  const source = structuredClone(c.state);
  const items = source.settings.weightTemplates.at(-1).items.reverse();
  source.settings.gradeMapping['3+'] = 2.7;
  for (const { categoryId } of items) {
    const a = addAssessment(m, { ...c, state: source }, { categoryId });
    setScore(m, a, c.students[0].id, '2+');
  }
  assert.equal(merge(c.state, source).summary.calculationChanges.length, 0);
  items[0].weightPercent = 80;
  items[1].weightPercent = 20;
  source.settings.gradeMapping['2+'] = 1.7;
  const first = merge(c.state, source);
  const changes = first.summary.calculationChanges;
  assert.equal(changes.length, 3);
  assert.ok(changes.every(change => change.courseName.includes(c.course.name)));
  assert.deepEqual(Array.from(changes, x => [x.label, x.from, x.to]).sort(), [
    ['2+', 1.7, 1.75], ['Mündlich', 80, 20], ['Schriftlich', 20, 80]
  ]);
  assert.equal(first.state.courses[0].weightTemplateId, 'individual');
  assert.equal(merge(first.state, source).summary.calculationChanges.length, 0);
  const empty = m.DomainModel.createEmptyState();
  empty.settings.gradeMapping['2+'] = 1.75;
  assert.deepEqual(Array.from(merge(empty, source).summary.calculationChanges, x => x.label), ['2+']);
});

test('incompatible used subcategory weights stop the merge without mutation, equal weights reuse local IDs', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const local = buildCourseState(m), source = buildCourseState(m);
  for (const [ctx, suffix, weight] of [[local, 'L', 20], [source, 'S', 80]]) {
    const category = ctx.state.settings.categories.find(item => item.id === ctx.categoryIds.oral);
    category.subcategories = ['A', 'B'].map((name, i) => ({
      id: name + suffix, name, weightPercent: i ? 100 - weight : weight
    }));
    for (const sub of category.subcategories) {
      const a = addAssessment(m, ctx, { categoryId: category.id, subcategoryId: sub.id });
      setScore(m, a, ctx.students[0].id, sub.name === 'A' ? '1' : '5');
    }
  }
  const before = JSON.stringify([local.state, source.state]);
  assert.throws(() => merge(local.state, source.state), /Synthetischer Kurs.*Mündlich.*A.*80.*20/s);
  assert.equal(JSON.stringify([local.state, source.state]), before);
  const category = source.state.settings.categories.find(item => item.id === source.categoryIds.oral);
  category.subcategories.forEach(sub => { sub.weightPercent = 100 - sub.weightPercent; });
  const result = merge(local.state, source.state).state;
  assert.equal(result.settings.categories.find(item => item.id === local.categoryIds.oral).subcategories.length, 2);
  assert.deepEqual(Array.from(result.assessments, a => a.subcategoryId), ['AL', 'BL', 'AL', 'BL']);
});

test('existing assessments preview the actual destination of accepted scores and correction rows only', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m, { schemaMode: 'uppersec' });
  c.course.termCutoffs = { h2StartMonth: 2, h2StartDay: 1 };
  const sheet = loadEsmGraph('src/domain/exam-sheet.js').exports;
  const marking = loadEsmGraph('src/domain/exam-marking.js').exports;
  for (const title of ['auto', 'manual', 'correction', 'unchanged', 'conflict']) {
    const a = addAssessment(m, c, { title, categoryId: c.categoryIds.written, date: '2027-02-08',
      term: '2026-H2', termAssignment: title === 'manual' ? 'manual' : 'auto' });
    if (title === 'correction') a.correction = sheet.createSheet(marking.suggestProfile(c.course));
    if (title === 'conflict') setScore(m, a, c.students[0].id, '8');
  }
  const source = structuredClone(c.state);
  source.courses[0].termCutoffs.h2StartDay = 15;
  for (const a of source.assessments) {
    if (a.title !== 'unchanged') a.term = '2026-H1';
    if (a.correction) a.correction.rows.push(sheet.createRow(c.students[0].id));
    else setScore(m, a, c.students[0].id, '15');
  }
  const first = merge(c.state, source);
  assert.deepEqual(Array.from(first.summary.periodChanges, x => [x.title, x.from, x.to]),
    ['auto', 'manual', 'correction'].map(title => [title, '2026-H1', '2026-H2']));
  assert.equal(first.summary.scoreConflicts, 1);
  assert.equal(merge(first.state, source).summary.periodChanges.length, 0);
});

test('a new score checks weights of existing assessments in the same course category, including when adding a subcategory', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m);
  const category = c.state.settings.categories.find(item => item.id === c.categoryIds.oral);
  category.subcategories = ['A', 'B', 'C'].map((id, i) => ({ id, name: id, weightPercent: [20, 20, 60][i] }));
  const a = addAssessment(m, c, { categoryId: category.id, subcategoryId: 'A' });
  setScore(m, a, c.students[0].id, '1');
  addAssessment(m, c, { categoryId: category.id, subcategoryId: 'B' });
  const source = structuredClone(c.state);
  const subs = source.settings.categories.find(item => item.id === category.id).subcategories;
  subs[0].weightPercent = 60;
  subs[2].weightPercent = 20;
  assert.doesNotThrow(() => merge(c.state, source), 'no new data');
  setScore(m, source.assessments[1], c.students[0].id, '5');
  assert.throws(() => merge(c.state, source), /Mündlich.*A.*60.*20/s);
  c.state.assessments.pop();
  category.subcategories.splice(1, 1);
  assert.throws(() => merge(c.state, source), /Mündlich.*A.*60.*20/s);
  assert.equal(c.state.assessments.length, 1);
  assert.equal(category.subcategories.length, 2);
});

test('new scores for a reassigned assessment disclose the actual category and reject incompatible subcategories', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m);
  addAssessment(m, c, { categoryId: c.categoryIds.oral });
  const source = structuredClone(c.state);
  source.assessments[0].categoryId = c.categoryIds.written;
  setScore(m, source.assessments[0], c.students[0].id, '5');
  const first = merge(c.state, source);
  assert.deepEqual(Array.from(first.summary.calculationChanges, x => [x.from, x.to]), [['Schriftlich', 'Mündlich']]);
  assert.equal(merge(first.state, source).summary.calculationChanges.length, 0);
  source.settings.categories.find(item => item.id === c.categoryIds.written).subcategories =
    [{ id: 'A', name: 'Arbeit', weightPercent: 100 }];
  source.assessments[0].subcategoryId = 'A';
  assert.throws(() => merge(c.state, source), /Schriftlich.*Arbeit.*Mündlich/s);
});

test('extended courses compare shared grade labels but ignore discarded conflicting grades', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m);
  c.state.settings.gradeMapping['2+'] = 1.75;
  c.state.settings.gradeMapping['3+'] = 2.75;
  const a = addAssessment(m, c, { categoryId: c.categoryIds.oral });
  setScore(m, a, c.students[0].id, '2+');
  setScore(m, a, c.students[1].id, '4');
  const source = structuredClone(c.state);
  source.settings.gradeMapping['2+'] = 1.7;
  source.settings.gradeMapping['3+'] = 2.7;
  setScore(m, source.assessments[0], c.students[1].id, '3+');
  const b = addAssessment(m, { ...c, state: source }, { categoryId: c.categoryIds.written });
  setScore(m, b, c.students[0].id, '5');
  const first = merge(c.state, source);
  assert.deepEqual(Array.from(first.summary.calculationChanges, x => x.label), ['2+']);
  assert.equal(merge(first.state, source).summary.calculationChanges.length, 0);
});

test('even an empty assessment can disable subcategory weighting on either side of the merge', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  for (const subcategoryId of [null, 'zero']) {
    const c = buildCourseState(m);
    const category = c.state.settings.categories.find(item => item.id === c.categoryIds.oral);
    category.subcategories = ['A', 'B', 'zero'].map((id, i) => ({ id, name: id, weightPercent: [20, 80, 0][i] }));
    const empty = structuredClone(c.state);
    for (const [id, grade] of [['A', '1'], ['B', '5']]) {
      const a = addAssessment(m, c, { categoryId: category.id, subcategoryId: id, term: '2025-H1' });
      setScore(m, a, c.students[0].id, grade);
    }
    const extra = addAssessment(m, { ...c, state: empty }, { categoryId: category.id, subcategoryId, term: '2025-H1' });
    const before = JSON.stringify([c.state, empty]);
    for (const [local, source] of [[c.state, empty], [empty, c.state]]) {
      assert.throws(() => merge(local, source), /Mündlich.*2025-H1.*Unterkategorien/s);
    }
    assert.equal(JSON.stringify([c.state, empty]), before);
    extra.term = '2024-H1';
    assert.doesNotThrow(() => merge(c.state, empty));
    extra.term = '2025-H2';
    assert.throws(() => merge(c.state, empty), /2025.*Unterkategorien/s);
    extra.term = null;
    const fallback = m.DomainModel.ensureStateShape(structuredClone(empty)).assessments[0].term;
    for (const a of c.state.assessments) a.term = fallback;
    assert.throws(() => merge(c.state, empty), /Unterkategorien/);
  }
});

test('merge stops when ID and name collapse distinct used categories or subcategories onto one target', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  for (const nested of [true, false]) {
    const local = buildCourseState(m), source = buildCourseState(m);
    for (const [ctx, names] of [[local, [['x', 'A'], ['z', 'C']]], [source, [['x', 'B'], ['y', 'A']]]]) {
      const categories = ctx.state.settings.categories;
      const entries = names.map(([id, name]) => ({ id, name, active: true, subcategories: [], weightPercent: 50 }));
      if (nested) categories.find(item => item.id === ctx.categoryIds.oral).subcategories = entries;
      else categories.push(...entries);
    }
    for (const [id, grade] of [['x', '1'], ['x', '1'], ['y', '5']]) {
      const a = addAssessment(m, source, { categoryId: nested ? source.categoryIds.oral : id,
        subcategoryId: nested ? id : null, term: '2025-H1' });
      setScore(m, a, source.students[0].id, grade);
    }
    const before = JSON.stringify([local.state, source.state]);
    assert.throws(() => merge(local.state, source.state), /Synthetischer Kurs.*B.*A.*eindeutig/s);
    assert.equal(JSON.stringify([local.state, source.state]), before);
  }
});

test('category and subcategory IDs containing separators remain distinct pairs', () => {
  const m = loadModules(), merge = loadImportMerge(m);
  const c = buildCourseState(m);
  for (const [id, subId] of [['a|b', 'c'], ['a', 'b|c']]) {
    c.state.settings.categories.push({ id, name: id, active: true,
      subcategories: [{ id: subId, name: subId, weightPercent: 100 }] });
    addAssessment(m, c, { categoryId: id, subcategoryId: subId });
  }
  const result = merge(m.DomainModel.createEmptyState(), c.state);
  assert.deepEqual(Array.from(result.state.assessments, a => [a.categoryId, a.subcategoryId]),
    [['a|b', 'c'], ['a', 'b|c']]);
});
