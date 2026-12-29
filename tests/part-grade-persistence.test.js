'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load.js');
const { buildCourseState, addAssessment } = require('./harness/fixtures.js');
const { loadEsmGraph } = require('./harness/load-esm-graph.js');
const { validateImportedState, validateRawTermResults, assertImportPreserved } = loadEsmGraph('src/transfer/import-validation.js').exports;
const { createImportMerge } = loadEsmGraph('src/transfer/import-merge.js').exports;
const { createInitialAssessmentsForCourse } = loadEsmGraph('src/domain/initial-assessments.js').exports;

const plain = value => JSON.parse(JSON.stringify(value));
const term = '2026-H2';

function setup(schemaMode = 'uppersec') {
  const modules = loadModules();
  const model = modules.DomainModel;
  const context = buildCourseState(modules, { schemaMode });
  const { state, course, students } = context;
  const studentId = students[0].id;
  const set = (value, part = 'AT', period = term) => model.setPartGrade(state, course.id, studentId, period, part, value);
  return { ...context, modules, model, studentId, set };
}

test('AT/ST sind für jede Kategorie gesetzt und die Klausurrolle hat bei Altbeständen Vorrang', () => {
  const { state, model, course } = setup();
  const [oral, written, other] = state.settings.categories;
  assert.deepEqual(plain(state.settings.categories.map(item => item.part)), ['AT', 'ST', 'AT']);
  assert.equal(model.createCategory({ name: 'Test', part: 'ST' }).part, 'ST');
  assert.equal(model.createCategory({ name: 'Projekt' }).part, 'AT');
  assert.throws(() => model.createCategory({ name: 'Projekt', part: 'X' }), /AT.*ST/);
  delete oral.part;
  delete written.part;
  written.name = 'Theorie';
  course.categoryRoles = { upperSecWrittenCategoryId: other.id };
  const migrated = model.ensureStateShape(plain(state));
  assert.deepEqual(plain(migrated.settings.categories.map(item => item.part)), ['AT', 'ST', 'AT']);
  assert.deepEqual(plain(model.ensureStateShape(plain(migrated))), plain(migrated));
});

test('Anfangsleistungen folgen der Zuordnung nach Umbenennen und Deaktivieren', () => {
  const { model, state, course } = setup('grades');
  const [oral, written, other] = state.settings.categories;
  oral.active = false;
  written.name = 'Theorie';
  other.name = 'Praxis';
  createInitialAssessmentsForCourse(model, state, course, term);
  assert.deepEqual(plain(state.assessments.map(item => item.categoryId)), [other.id, written.id]);
  state.assessments = [];
  written.active = false;
  createInitialAssessmentsForCourse(model, state, course, term);
  assert.deepEqual(plain(state.assessments.map(item => item.categoryId)), [other.id]);
});

test('Teilnoten werden separat nach Person, Halbjahr und Teil gespeichert, geändert und gelöscht', () => {
  const { model, course, studentId, students, set } = setup();
  assert.equal(model.getPartGrade(course, studentId, term, 'AT'), null);
  assert.equal(set(0), 0);
  assert.equal(model.getPartGrade(course, studentId, term, 'AT'), 0);
  set(15, 'ST');
  set(3, 'AT', '2026-H1');
  set(4);
  assert.equal(course.partGradeOverrides.length, 3);
  assert.equal(model.getPartGrade(course, studentId, term, 'AT'), 4);
  assert.equal(model.getPartGrade(course, students[1].id, term, 'AT'), null);
  assert.equal(set(null), null);
  assert.equal(model.getPartGrade(course, studentId, term, 'AT'), null);
  assert.equal(model.getPartGrade(course, studentId, term, 'ST'), 15);
  assert.equal(model.getPartGrade(course, studentId, '2026-H1', 'AT'), 3);
  assert.equal(course.termResults.length, 0);
});

test('Teilnoten prüfen Kurs, Einschreibung, Teil, Halbjahr und ganzzahlige Notenbereiche', () => {
  for (const [mode, values] of [['grades', [0, 7]], ['uppersec', [-1, 16]]]) {
    const { course, set, state, model } = setup(mode);
    for (const value of [...values, 1.5, '2', undefined]) assert.throws(() => set(value), /ganzzahlig/);
    assert.throws(() => set(1, 'X'), /AT.*ST/);
    assert.throws(() => set(1, 'AT', '2026-H3'), /Halbjahr/);
    assert.throws(() => model.setPartGrade(state, course.id, 'missing', term, 'AT', 1), /Person/);
    course.enrollments[0].withdrawn = true;
    assert.throws(() => set(1), /eingeschrieben/);
    assert.equal(course.partGradeOverrides.length, 0);
  }
});

test('Migration übernimmt nur gültige, eindeutige Teilnoten und erhält null Punkte', () => {
  const { model, state, course, studentId } = setup();
  const item = { studentId, term, part: 'ST', value: 0 };
  course.partGradeOverrides = [item, { ...item, value: 4 }, { ...item, studentId: 'missing' },
    { ...item, part: 'AT', value: -1 }, null];
  assert.deepEqual(plain(model.ensureStateShape(plain(state)).courses[0].partGradeOverrides), [item]);
  delete course.partGradeOverrides;
  assert.deepEqual(plain(model.ensureStateShape(plain(state)).courses[0].partGradeOverrides), []);
});

test('Import weist ungültige Zuordnungen, doppelte und ungültige Teilnoten vor der Migration ab', () => {
  const { state, course, studentId } = setup();
  const item = { studentId, term, part: 'AT', value: 0 };
  course.partGradeOverrides = [item];
  assert.equal(validateImportedState(state), true);
  for (const invalid of [[item, item], [{ ...item, studentId: 'missing' }], [{ ...item, value: 16 }],
    [{ ...item, part: 'X' }], [{ ...item, term: '2026-H3' }], null]) {
    course.partGradeOverrides = invalid;
    assert.throws(() => validateImportedState(state), /Teilnote/);
    assert.throws(() => validateRawTermResults(state), /Teilnote/);
  }
  course.partGradeOverrides = [item];
  state.settings.categories[0].part = 'X';
  assert.throws(() => validateImportedState(state), /AT.*ST/);
});

test('Import prüft vor der Übernahme, dass Teilnoten im Kurs und Archiv erhalten bleiben', () => {
  const { state, course, set, model } = setup();
  set(0, 'ST');
  model.archiveCourse(state, course.id);
  const restored = model.ensureStateShape(plain(state));
  assertImportPreserved(state, restored);
  const changed = restored.courses[0];
  changed.partGradeOverrides[0].value = 1;
  assert.throws(() => validateImportedState(restored), /Teilnote/);
  assert.throws(() => assertImportPreserved(state, restored), /Teilnote/);
  changed.partGradeOverrides[0].value = 0;
  changed.archiveSnapshot.partGradeOverrides.length = 0;
  assert.throws(() => assertImportPreserved(state, restored), /Teilnote/);
  delete course.archiveSnapshot.partGradeOverrides;
  assert.equal(model.ensureStateShape(plain(state)).courses[0].archiveSnapshot.partGradeOverrides[0].value, 0);
});

test('Archiv schützt Teilnoten, friert die Zuordnung ein und erhält beide bei Reaktivierung', () => {
  const { state, course, studentId, set, model } = setup();
  set(0);
  model.archiveCourse(state, course.id);
  state.settings.categories[0].part = 'ST';
  assert.equal(course.archiveSnapshot.categories[0].part, 'AT');
  assert.throws(() => set(2), /aktiv/);
  assert.equal(model.removeStudentFromState(state, studentId), false);
  model.restoreCourse(state, course.id);
  assert.equal(model.getPartGrade(course, studentId, term, 'AT'), 0);
  set(8);
  assert.equal(course.archiveHistory[0].snapshot.partGradeOverrides[0].value, 0);
});

test('Personenlöschung entfernt auch manuelle Teilnoten', () => {
  const { state, model, course, studentId, set } = setup();
  set(1);
  model.removeStudentFromState(state, studentId);
  assert.equal(course.partGradeOverrides.length, 0);
});

test('Löschen schützt Leistungen, Gewichte, Klausurrollen und entfernt reine Nullreferenzen', () => {
  const context = setup();
  const { model, state, course, modules, categoryIds } = context;
  const remove = id => model.deleteCategory(state, id);
  assert.equal(model.isRequiredWrittenCategory(state, categoryIds.written), true);
  assert.equal(model.isRequiredWrittenCategory(state, categoryIds.other), false);
  assert.throws(() => remove(categoryIds.written), /Klausur/);
  assert.throws(() => remove(categoryIds.other), /Gewicht/);
  const category = model.createCategory({ name: 'Projekt' });
  state.settings.categories.push(category);
  for (const template of state.settings.weightTemplates) template.items.push({ categoryId: category.id, weightPercent: 0 });
  course.categoryRoles = { upperSecWrittenCategoryId: category.id };
  assert.equal(model.isRequiredWrittenCategory(state, category.id), false);
  assert.throws(() => remove(category.id), /Klausur/);
  delete course.categoryRoles;
  assert.equal(model.isRequiredWrittenCategory(state, category.id), false);
  addAssessment(modules, context, { categoryId: category.id });
  assert.throws(() => remove(category.id), /Leistung/);
  model.archiveCourse(state, course.id);
  assert.throws(() => remove(category.id), /Leistung/);
  state.assessments = [];
  remove(category.id);
  assert.ok(!state.settings.categories.some(item => item.id === category.id));
  assert.ok(state.settings.weightTemplates.every(template => !template.items.some(item => item.categoryId === category.id)));
  assert.equal(validateImportedState(state), true);
});

test('Zusammenführen ordnet Teilnoten zu, erhält 0 und weist widersprechende Teilnoten und Kategorien ab', () => {
  const { state, model, course, studentId, set } = setup();
  const { mergeImportedStateIntoCurrent: merge } = createImportMerge(model);
  const incoming = plain(state);
  incoming.students[0].importKey = studentId;
  incoming.students[0].id = 'external';
  incoming.courses[0].enrollments[0].studentId = 'external';
  incoming.courses[0].partGradeOverrides = [{ studentId: 'external', term, part: 'ST', value: 0 }];
  const result = merge(state, incoming).state;
  assert.equal(model.getPartGrade(result.courses[0], studentId, term, 'ST'), 0);
  assert.equal(merge(result, incoming).state.courses[0].partGradeOverrides.length, 1);
  set(1, 'ST');
  assert.throws(() => merge(state, incoming), /Teilnote/);
  assert.equal(model.getPartGrade(course, studentId, term, 'ST'), 1);
  incoming.settings.categories[0].part = 'ST';
  assert.throws(() => merge(state, incoming), /AT.*ST/);
});

test('Übernahme eines Archivs ordnet die Teilnoten auch im Snapshot und nach Reaktivierung zu', () => {
  const { state, model, course, studentId, set } = setup();
  const { mergeImportedStateIntoCurrent: merge } = createImportMerge(model);
  const base = plain(state);
  base.courses = [];
  base.students[0].importKey = studentId;
  base.students[0].id = 'local';
  set(0, 'ST');
  model.archiveCourse(state, course.id);
  const archive = merge(base, state).state;
  const imported = archive.courses[0];
  assert.equal(imported.archiveSnapshot.partGradeOverrides[0].studentId, 'local');
  assert.equal(model.getPartGrade(imported, 'local', term, 'ST'), 0);
  assert.equal(validateImportedState(archive), true);
  model.restoreCourse(archive, course.id);
  assert.equal(imported.archiveHistory[0].snapshot.partGradeOverrides[0].studentId, 'local');
  assert.equal(model.getPartGrade(imported, 'local', term, 'ST'), 0);
});

test('Eine eigene Klausurrolle bleibt beim Import und Reaktivieren auf den betroffenen Kurs begrenzt', () => {
  const { state, model, course, categoryIds } = setup();
  const local = plain(state);
  local.courses[0].id = 'local';
  const { mergeImportedStateIntoCurrent: merge } = createImportMerge(model);
  course.categoryRoles = { upperSecWrittenCategoryId: categoryIds.other };
  const merged = merge(local, state).state;
  const imported = merged.courses.find(item => item.id === course.id);
  const otherPart = () => merged.settings.categories.find(item => item.id === categoryIds.other).part;
  assert.equal(otherPart(), 'AT');
  assert.equal(model.resolveUpperSecWrittenCategoryId(merged.settings, imported), categoryIds.other);
  assert.equal(model.resolveUpperSecWrittenCategoryId(merged.settings, merged.courses[0]), categoryIds.written);
  model.archiveCourse(merged, imported.id);
  assert.equal(imported.archiveSnapshot.categories.find(item => item.id === categoryIds.other).part, 'ST');
  model.restoreCourse(merged, imported.id);
  assert.equal(otherPart(), 'AT');
  assert.equal(model.resolveUpperSecWrittenCategoryId(merged.settings, imported), categoryIds.other);
});

test('Eine ausdrücklich als AT importierte globale Klausurrolle wird vor der Migration abgelehnt', () => {
  const { state, course, set, model } = setup('grades');
  set(1);
  const written = state.settings.categories[1];
  written.part = 'AT';
  assert.throws(() => validateImportedState(state), /Klausurkategorie/);
  const rawCheck = loadEsmGraph('src/transfer/import-validation.js').exports.validateRawUpperSecContexts;
  assert.throws(() => rawCheck(state), /Klausurkategorie/);
  delete written.part;
  assert.doesNotThrow(() => rawCheck(state));
  const restored = model.ensureStateShape(plain(state));
  model.archiveCourse(restored, course.id);
  restored.courses[0].archiveSnapshot.categories[1].part = 'AT';
  assert.throws(() => rawCheck(restored), /Klausurkategorie/);
  assert.throws(() => validateImportedState(restored), /Klausurkategorie/);
});
