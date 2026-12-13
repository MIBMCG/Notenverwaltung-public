'use strict';

// Builds a synthetic course with enrolled synthetic students.
// No real personal data is used anywhere in this file.
function buildCourseState(modules, { schemaMode = 'grades', studentCount = 2 } = {}) {
  const { DomainModel } = modules;
  const state = DomainModel.createEmptyState();

  const byName = name => (state.settings.categories.find(c => c.name === name) || {}).id;
  const categoryIds = {
    oral: byName('Mündlich'),
    written: byName('Schriftlich'),
    other: byName('Sonstiges')
  };

  const course = DomainModel.createCourse({
    name: 'Synthetischer Kurs',
    subject: 'Testfach',
    classLabel: 'T1',
    schemaMode: schemaMode === 'uppersec'
      ? DomainModel.SCHEMA_MODES.UPPERSEC
      : DomainModel.SCHEMA_MODES.GRADES
  });
  DomainModel.addCourseToState(state, course);

  const students = [];
  for (let index = 0; index < studentCount; index++) {
    const student = DomainModel.createStudent({
      lastName: `Testperson${index + 1}`,
      firstName: `Vorname${index + 1}`,
      birthDate: '2010-01-01',
      homeClass: 'T1'
    });
    DomainModel.addStudentToState(state, student);
    DomainModel.enrollStudentInCourse(state, course.id, student.id);
    students.push(student);
  }

  return { state, course, students, categoryIds };
}

function addAssessment(modules, ctx, options) {
  const { DomainModel } = modules;
  const assessmentInput = {
    courseId: ctx.course.id,
    categoryId: options.categoryId,
    subcategoryId: options.subcategoryId || null,
    title: options.title || 'Synthetische Leistung',
    date: options.date === undefined ? null : options.date,
    // Deliberately null: see the fixture rule in Global Constraints.
    term: options.term === undefined ? null : options.term,
    maxPoints: null,
    weight: options.weight === undefined ? 1 : options.weight,
    visible: options.visible === undefined ? true : options.visible
  };
  if (options.termAssignment !== undefined) assessmentInput.termAssignment = options.termAssignment;
  const assessment = DomainModel.createAssessment(assessmentInput);
  DomainModel.addAssessmentToState(ctx.state, assessment);
  return assessment;
}

function setScore(modules, assessment, studentId, raw, status) {
  const { DomainModel } = modules;
  assessment.scores[studentId] = DomainModel.createScoreEntry({
    valueRaw: raw,
    status: status || DomainModel.SCORE_STATUS.VALID
  });
}

function buildQ4GradeCase(modules, categoryOverrides = {}) {
  const ctx = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const { state, course, categoryIds } = ctx;
  const studentId = ctx.students[0].id;
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q3-q4' };
  const term = '2025-H2';
  const oral = addAssessment(modules, ctx, { categoryId: categoryIds.oral, title: 'Gespräch', term });
  const written = addAssessment(modules, ctx, { categoryId: categoryIds.written, title: 'Klausur', term });
  setScore(modules, oral, studentId, '13');
  setScore(modules, written, studentId, '2');
  const category = state.settings.categories.find(item => item.id === written.categoryId);
  Object.assign(category, categoryOverrides);
  return { ...ctx, written, oral, studentId, category, term };
}

function buildHistoricalArchive(modules) {
  const { loadEsmGraph } = require('./load-esm-graph.js');
  const { createSheet, createRow } = loadEsmGraph('src/domain/exam-sheet.js').exports;
  const { suggestProfile } = loadEsmGraph('src/domain/exam-marking.js').exports;
  const { previewTransfer, applyTransfer } = loadEsmGraph('src/domain/exam-transfer.js').exports;
  const { state, course, written, studentId } = buildQ4GradeCase(modules);
  course.subject = 'Bio';
  course.enrollments[0].writtenExamSubjectQ4 = true;
  written.correction = createSheet(suggestProfile(course, 'Q4'));
  written.correction.tasks.push({ id: 'a', title: 'Aufgabe', max: 2 });
  written.correction.rows.push({ ...createRow(studentId), points: { a: 2 }, comment: 'Sicher gelöst', language: 15 });
  applyTransfer(state, previewTransfer(state, written.id, [studentId]), '2027-04-06T10:00:00.000Z');
  modules.DomainModel.archiveCourse(state, course.id);
  // The target has its own category IDs. Archived assessments retain the original IDs.
  const merged = modules.ImportMerge.mergeImportedStateIntoCurrent(modules.DomainModel.createEmptyState(), state);
  return JSON.parse(JSON.stringify(merged.state));
}

module.exports = { buildCourseState, addAssessment, setScore, buildQ4GradeCase, buildHistoricalArchive };
