'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load');
const { loadEsmGraph } = require('./harness/load-esm-graph');
const { buildCourseState, addAssessment, setScore } = require('./harness/fixtures');
const modules = loadModules();
const { DomainModel } = modules;
const repair = () => loadEsmGraph('src/ui/term-repair.js').exports;

function damaged(schemaMode = 'uppersec') {
  const ctx = buildCourseState(modules, { schemaMode });
  const assessment = addAssessment(modules, ctx, {
    categoryId: ctx.categoryIds.written, date: '0207-03-11', term: '206-H2', termAssignment: 'auto'
  });
  return { ...ctx, assessment };
}

test('R01 – Reparatur nur an Kopie: ausschließlich Datum und Halbjahr, inklusive historischer Gutachten', () => {
  const { findRepairableTerms, repairTermCopy } = repair();
  const { state, course, assessment, students } = damaged();
  const student = students[0];
  course.subject = 'Chemie';
  DomainModel.setTermResult(state, course.id, student.id, '2026-H2', 0);
  const sheet = loadEsmGraph('src/domain/exam-sheet.js').exports;
  const marking = loadEsmGraph('src/domain/exam-marking.js').exports;
  assessment.correction = sheet.createSheet(marking.suggestProfile(course, 'Q2'));
  assessment.correction.tasks = [{ id: 'a', title: '1', max: 10 }];
  const row = { ...sheet.createRow(student.id), points: { a: 0 }, language: 0, comment: 'Hinweis' };
  assessment.correction.rows = [row];
  row.lastAccepted = sheet.snapshotFor({ course, assessment, student, settings: state.settings }, row, '2026-12-10T12:00:00.000Z');
  assessment.scores[student.id] = row.lastAccepted.cell;
  const archive = DomainModel.createCourse({ name: 'Archiv' });
  DomainModel.addCourseToState(state, archive);
  DomainModel.archiveCourse(state, archive.id);
  const before = JSON.stringify(state);
  assert.deepEqual(structuredClone(findRepairableTerms(state)), [
    { assessmentId: assessment.id, date: '0207-03-11', term: '206-H2' }
  ]);
  const copy = repairTermCopy(state, { [assessment.id]: '2027-03-11' });
  const repaired = copy.assessments[0];
  assert.equal(repaired.term, '2026-H2');
  const expected = JSON.parse(before);
  Object.assign(expected.assessments[0], { date: '2027-03-11', term: '2026-H2' });
  assert.deepEqual(structuredClone(copy), expected);
  assert.equal(JSON.stringify(state), before);
  assert.notEqual(copy.courses[0].termResults, course.termResults);
  assert.notEqual(repaired.correction.rows[0].lastAccepted, row.lastAccepted);
  assert.equal(findRepairableTerms(copy).length, 0);
});

test('R01 – Reparatur nur an Kopie: eine gültige Null braucht keinen vorberechneten Zahlenwert', () => {
  const { repairTermCopy } = repair();
  const { state, assessment, students } = damaged();
  setScore(modules, assessment, students[0].id, '0');
  setScore(modules, assessment, students[1].id, null, 'excused');
  const before = structuredClone(assessment.scores);
  const copy = repairTermCopy(state, { [assessment.id]: '2027-03-11' });
  assert.deepEqual(structuredClone(copy.assessments[0].scores), before);
  assert.equal(DomainModel.ensureStateShape(copy).assessments[0].scores[students[0].id].valueNumeric, 0);
});

test('R01 – Reparatur nur an Kopie: ungültige Sek-I-Note sperrt die Reparatur, offene Noten bleiben erhalten', () => {
  const { repairTermCopy } = repair();
  const ctx = damaged('grades');
  const { state, assessment, students } = ctx;
  const other = addAssessment(modules, ctx, { categoryId: ctx.categoryIds.oral, term: '2026-H1' });
  const dates = { [assessment.id]: '2027-03-11' };
  setScore(modules, other, students[0].id, null);
  setScore(modules, other, students[1].id, '19');
  assert.throws(() => repairTermCopy(state, dates));
  setScore(modules, other, students[1].id, '2+');
  const copy = repairTermCopy(state, dates);
  assert.deepEqual(structuredClone(copy.assessments[1].scores), structuredClone(other.scores));
});

test('R01 – Reparatur nur an Kopie: jede ID genau einmal, Kursstichtag und gültiges Zieljahr', () => {
  const { findRepairableTerms, repairTermCopy } = repair();
  const ctx = damaged();
  const { state, course, assessment: first } = ctx;
  course.termCutoffs = { h2StartMonth: 4, h2StartDay: 1 };
  first.term = '206-H1';
  const second = addAssessment(modules, ctx, {
    categoryId: ctx.categoryIds.oral, date: '1000-05-01', term: '999-H2', termAssignment: 'auto'
  });
  assert.equal(findRepairableTerms(state).length, 2);
  const dates = { [first.id]: '2027-03-11', [second.id]: '2028-05-01' };
  assert.throws(() => repairTermCopy(state, { [first.id]: dates[first.id] }));
  assert.throws(() => repairTermCopy(state, { ...dates, other: '2027-03-11' }));
  for (const invalid of ['', '0207-03-11', '1000-03-11', '2027-02-29', '2027-03-11T00:00:00Z']) {
    assert.throws(() => repairTermCopy(state, { ...dates, [second.id]: invalid }));
  }
  const copy = repairTermCopy(state, dates);
  assert.deepEqual(Array.from(copy.assessments, a => a.term), ['2026-H1', '2027-H2']);
});

test('R01 – Reparatur nur an Kopie: manuell, Archiv, abweichendes Althalbjahr und weitere Schäden sperren die Ausgabe', () => {
  const { repairTermCopy } = repair();
  for (const damage of [
    ({ assessment }) => { assessment.termAssignment = 'manual'; },
    ({ assessment }) => { delete assessment.termAssignment; },
    ({ assessment }) => { assessment.date = null; },
    ({ assessment }) => { assessment.date = '0207-02-29'; },
    ({ assessment }) => { assessment.term = '206-H1'; },
    ({ state, course }) => DomainModel.archiveCourse(state, course.id),
    ({ state, course }) => { state.courses.push(structuredClone(course)); },
    ({ assessment }) => { assessment.scores.unknown = { status: 'valid', valueRaw: '9' }; },
    ({ assessment, students }) => { assessment.scores[students[0].id] = { status: 'valid', valueRaw: '19' }; },
    ({ course }) => { course.termResults = [{ studentId: 'unknown', term: '2026-H2', points: 2 }]; },
    ({ assessment }) => { assessment.correction = {}; },
    ctx => addAssessment(modules, ctx, { categoryId: ctx.categoryIds.oral, date: '0207-03-11', termAssignment: 'auto' }),
    ctx => addAssessment(modules, ctx, { categoryId: ctx.categoryIds.oral, term: '???' })
  ]) {
    const ctx = damaged();
    damage(ctx);
    const before = JSON.stringify(ctx.state);
    assert.throws(() => repairTermCopy(ctx.state, { [ctx.assessment.id]: '2027-03-11' }), String(damage));
    assert.equal(JSON.stringify(ctx.state), before);
  }
});
