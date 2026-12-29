'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load');
const { buildCourseState, addAssessment, setScore } = require('./harness/fixtures');

const {
  loadDashboardUi,
  loadGeneratedDashboardUi,
  findByText,
  findByAttribute
} = require('./harness/dashboard-app');

async function settleRender() {
  await new Promise(resolve => setImmediate(resolve));
}

async function openCourses(app) {
  await app.UiShell.init('app');
  await findByText(app.root, 'Kurse').dispatch('click');
  await settleRender();
}

async function reloadApp(app) {
  await app.Storage.lockSession();
  const reloaded = await loadDashboardUi({
    lockManager: app.lockManager,
    storage: app.storage,
    useExistingStorage: true
  });
  await openCourses(reloaded);
  return reloaded;
}

function rawStorageSnapshot(storage) {
  return Object.fromEntries(storage._keys().sort().map(key => [key, storage.getItem(key)]));
}

function activeCourseCard(app, courseId) {
  return findByAttribute(app.root, 'data-course-id', courseId);
}

async function openCourseEditor(app, courseId) {
  const card = activeCourseCard(app, courseId);
  assert.ok(card, `aktive Kurskarte ${courseId} fehlt`);
  const edit = findByAttribute(card, 'data-role', 'edit');
  assert.ok(edit, `Bearbeiten-Schaltfläche für ${courseId} fehlt`);
  await edit.dispatch('click');
  return app.root._find(element => element.tagName === 'DETAILS' &&
    element.classList && element.classList.contains('courses-editor'));
}

function currentOverlay(app) {
  const overlay = app.document.body.children.at(-1);
  assert.ok(overlay && overlay !== app.root, 'erwarteter Dialog fehlt');
  return overlay;
}

function archiveMetadataControls(overlay) {
  const retention = overlay._find(element => element.tagName === 'INPUT' && element.type === 'date');
  const note = overlay._find(element => element.tagName === 'TEXTAREA');
  assert.ok(retention, 'Aufbewahrungsdatum fehlt');
  assert.ok(note, 'Archivnotiz fehlt');
  return { retention, note };
}

async function startManualArchive(app, courseId) {
  const editor = await openCourseEditor(app, courseId);
  const button = findByText(editor, 'Kurs archivieren');
  assert.ok(button, 'Archivieren-Schaltfläche fehlt');
  const completion = button.dispatch('click');
  return { completion, overlay: currentOverlay(app) };
}

async function openSchoolYearAssistant(app) {
  const trigger = findByText(app.root, 'Schuljahreswechsel');
  assert.ok(trigger, 'Schuljahreswechsel-Schaltfläche fehlt');
  await trigger.dispatch('click');
  const overlay = currentOverlay(app);
  const dialog = overlay.children[0];
  const apply = findByText(dialog, 'Vorschau bestätigen und durchführen');
  assert.ok(apply, 'Ausführen-Schaltfläche des Schuljahreswechsels fehlt');
  return { overlay, dialog, apply };
}

function createLifecycleState(app) {
  const state = app.DomainModel.createEmptyState();
  state.settings.halfYearSettings.seckI.schoolYearStartYear = 2025;
  state.settings.halfYearSettings.seckII.schoolYearStartYear = 2025;
  const student = app.DomainModel.createStudent({
    id: 'lifecycle-student',
    firstName: 'Emmy',
    lastName: 'Noether',
    homeClass: '8a'
  });
  const course = app.DomainModel.createCourse({
    id: 'lifecycle-course',
    name: 'Biologie 8a',
    subject: 'Biologie',
    classLabel: '8a',
    schoolYearStartYear: 2025
  });
  const assessment = app.DomainModel.createAssessment({
    id: 'lifecycle-assessment',
    courseId: course.id,
    categoryId: state.settings.categories[0].id,
    title: 'Ökologie-Test',
    date: '2026-01-15',
    term: '2025-H1'
  });
  assessment.scores[student.id] = app.DomainModel.createScoreEntry({ valueRaw: '2' });
  app.DomainModel.addStudentToState(state, student);
  app.DomainModel.addCourseToState(state, course);
  app.DomainModel.enrollStudentInCourse(state, course.id, student.id);
  app.DomainModel.addAssessmentToState(state, assessment);
  return { state, student, course, assessment };
}

async function lifecycleApp() {
  const probe = await loadDashboardUi();
  const fixture = createLifecycleState(probe);
  const app = await loadDashboardUi({ state: fixture.state });
  await openCourses(app);
  return { app, ...fixture };
}

test('Abbrechen der manuellen Archivangaben lässt den verschlüsselten Bestand unverändert', async () => {
  const { app, course } = await lifecycleApp();
  const before = JSON.stringify(await app.Storage.loadState());
  const rawBefore = rawStorageSnapshot(app.storage);
  const { completion, overlay } = await startManualArchive(app, course.id);

  const { retention, note } = archiveMetadataControls(overlay);
  retention.value = '2032-07-31';
  note.value = 'Darf nach Abbruch nicht gespeichert werden';
  await findByText(overlay, 'Abbrechen').dispatch('click');
  await completion;

  assert.equal(JSON.stringify(await app.Storage.loadState()), before);
  assert.deepEqual(rawStorageSnapshot(app.storage), rawBefore,
    'ein Abbruch darf den verschlüsselten Payload nicht neu schreiben');
  assert.ok(activeCourseCard(app, course.id), 'der abgebrochene Kurs muss aktiv bleiben');
  assert.doesNotMatch(app.root.textContent, /Archivierte Kurse \(1\)/);
});

test('manuelles Archivieren und Wiederherstellen überleben jeweils ein frisches Entsperren', async () => {
  const { app, course, student, assessment } = await lifecycleApp();
  const { completion, overlay } = await startManualArchive(app, course.id);
  const { retention, note } = archiveMetadataControls(overlay);
  retention.value = '2032-07-31';
  note.value = '  Aufbewahrung bis zur Abnahme  ';
  await findByText(overlay, 'Kurs archivieren').dispatch('click');
  await completion;

  const archivedApp = await reloadApp(app);
  const archivedState = await archivedApp.Storage.loadState();
  const archived = archivedApp.DomainModel.findCourseById(archivedState, course.id);
  assert.ok(archived.archivedAt);
  assert.equal(archived.archiveReason, 'manual');
  assert.equal(archived.archiveRetentionUntil, '2032-07-31');
  assert.equal(archived.archiveNote, 'Aufbewahrung bis zur Abnahme');
  assert.ok(archived.archiveSnapshot, 'der unveränderliche Archiv-Snapshot fehlt');
  assert.equal(archivedState.assessments[0].id, assessment.id);
  assert.equal(archivedState.assessments[0].scores[student.id].valueRaw, '2');

  archivedApp.sandbox.window.confirm = () => true;
  const restore = findByText(archivedApp.root, 'Wiederherstellen');
  assert.ok(restore, 'Wiederherstellen-Schaltfläche fehlt');
  await restore.dispatch('click');

  const restoredApp = await reloadApp(archivedApp);
  const restoredState = await restoredApp.Storage.loadState();
  const restored = restoredApp.DomainModel.findCourseById(restoredState, course.id);
  assert.equal(restored.archivedAt, null);
  assert.equal(restored.archiveRetentionUntil, null);
  assert.equal(restored.archiveNote, null);
  assert.equal(restored.archiveSnapshot, null);
  assert.equal(restored.archiveHistory.length, 1);
  assert.equal(restored.archiveHistory[0].archiveRetentionUntil, '2032-07-31');
  assert.equal(restored.archiveHistory[0].archiveNote, 'Aufbewahrung bis zur Abnahme');
  assert.equal(restoredState.assessments[0].scores[student.id].valueRaw, '2');
  assert.ok(activeCourseCard(restoredApp, course.id), 'wiederhergestellter Kurs muss wieder aktiv sein');
});

test('R05 – Wechsel Februar auf Januar nach Wiederherstellung, Sperre und Neustart', async () => {
  const modules = loadModules();
  const { DomainModel, GradingLogic } = modules;
  const ctx = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const { state, course, categoryIds, students: [student] } = ctx;
  course.schoolYearStartYear = 2026;
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q3-q4' };
  DomainModel.setWrittenExamSubjectQ4(state, course.id, student.id, true);
  const january = { ...state.settings.halfYearSettings.seckII, schoolYearStartYear: 2026, h1EndYear: 2026, h2StartYear: 2027 };
  state.settings.halfYearSettings.seckII = {
    ...january, h1EndYear: 2027, h1EndMonth: 1, h1EndDay: 31, h2StartMonth: 2, h2StartDay: 1
  };
  const add = (title, categoryId, date, value) => {
    const assessment = addAssessment(modules, ctx, { title, categoryId, date, term: '2026-H1', termAssignment: 'auto' });
    setScore(modules, assessment, student.id, value);
  };
  add('Januarklausur', categoryIds.written, '2027-01-15', '3');
  add('Mündlich', categoryIds.oral, '2026-11-17', '13');
  DomainModel.setTermResult(state, course.id, student.id, '2026-H1', 9);
  DomainModel.archiveCourse(state, course.id);
  state.settings.halfYearSettings.seckII = january;
  const q3 = GradingLogic.computeOverallGrade(course, student.id, state, '2026-H1');
  assert.equal(q3, (2 * 13 + 3) / 3);

  const app = await loadDashboardUi({ state });
  await openCourses(app);
  const before = rawStorageSnapshot(app.storage);
  app.sandbox.window.confirm = message => !message.includes('Januarklausur');
  await findByText(app.root, 'Wiederherstellen').dispatch('click');
  assert.deepEqual(rawStorageSnapshot(app.storage), before);
  assert.ok((await app.Storage.loadState()).courses[0].archivedAt);
  const messages = [];
  app.sandbox.window.confirm = message => { messages.push(message); return true; };
  await findByText(app.root, 'Wiederherstellen').dispatch('click');
  const reopened = await reloadApp(app);
  const saved = await reopened.Storage.loadState();
  const [exam] = saved.assessments;
  assert.equal(exam.term, '2026-H2');
  assert.equal(exam.termAssignment, 'auto');
  assert.match(messages.join('\n'), /Januarklausur.*2027-01-15\)\n26\/27 Q3 → 26\/27 Q4\nFestsetzungen bleiben erhalten/);
  const restored = saved.courses[0];
  assert.equal(restored.archivedAt, null);
  assert.equal(restored.archiveHistory.length, 1);
  assert.equal(restored.archiveHistory[0].snapshot.halfYearSettings.seckII.h2StartMonth, 2);
  assert.equal(DomainModel.getTermResult(restored, student.id, '2026-H1'), 9);
  const q3After = GradingLogic.computeOverallGrade(restored, student.id, saved, '2026-H1');
  assert.equal(q3After, 13);
  assert.equal(GradingLogic.computeOverallGrade(restored, student.id, saved, '2026-H2'), 3);
});

test('Abbrechen der letzten Schuljahreswechsel-Abfrage verwirft Vorschau und Archivangaben vollständig', async () => {
  const { app } = await lifecycleApp();
  const before = JSON.stringify(await app.Storage.loadState());
  const rawBefore = rawStorageSnapshot(app.storage);
  let confirmationText = null;
  app.sandbox.window.confirm = message => {
    confirmationText = String(message);
    return false;
  };
  const { overlay: assistantOverlay, dialog, apply } = await openSchoolYearAssistant(app);
  const year = dialog._find(element => element.tagName === 'INPUT' && element.type === 'number');
  year.value = '2026';
  await year.dispatch('input');

  const applyCompletion = apply.dispatch('click');
  const metadataOverlay = currentOverlay(app);
  const { retention, note } = archiveMetadataControls(metadataOverlay);
  retention.value = '2033-07-31';
  note.value = 'Nicht übernehmen';
  await findByText(metadataOverlay, 'Angaben übernehmen').dispatch('click');
  await applyCompletion;

  assert.match(confirmationText, /1 alte Kurse archivieren und 1 leere Nachfolgekurse/);
  assert.equal(assistantOverlay.parentNode, app.document.body,
    'die Vorschau soll nach dem Abbruch weiter offen bleiben');
  assert.equal(JSON.stringify(await app.Storage.loadState()), before);
  assert.deepEqual(rawStorageSnapshot(app.storage), rawBefore,
    'der letzte Abbruch darf den verschlüsselten Payload nicht neu schreiben');
});

test('Schuljahreswechsel speichert Archiv, Klassenfortschreibung und leeren Nachfolgekurs atomar', async () => {
  const { app, course, student, assessment } = await lifecycleApp();
  const realSaveState = app.Storage.saveState;
  let saveCalls = 0;
  app.Storage.saveState = candidate => {
    saveCalls += 1;
    return realSaveState(candidate);
  };
  app.sandbox.window.confirm = () => true;
  const { dialog, apply } = await openSchoolYearAssistant(app);
  const year = dialog._find(element => element.tagName === 'INPUT' && element.type === 'number');
  year.value = '2026';
  await year.dispatch('input');

  const applyCompletion = apply.dispatch('click');
  const metadataOverlay = currentOverlay(app);
  const { retention, note } = archiveMetadataControls(metadataOverlay);
  retention.value = '2033-07-31';
  note.value = 'Schuljahreswechsel 2026';
  await findByText(metadataOverlay, 'Angaben übernehmen').dispatch('click');
  await applyCompletion;

  const reloaded = await reloadApp(app);
  const stored = await reloaded.Storage.loadState();
  const oldCourse = reloaded.DomainModel.findCourseById(stored, course.id);
  const active = reloaded.DomainModel.listActiveCourses(stored);
  assert.equal(oldCourse.archiveReason, 'school-year-change');
  assert.equal(oldCourse.archiveRetentionUntil, '2033-07-31');
  assert.equal(oldCourse.archiveNote, 'Schuljahreswechsel 2026');
  assert.ok(oldCourse.archiveSnapshot);
  assert.equal(stored.assessments.length, 1);
  assert.equal(stored.assessments[0].id, assessment.id);
  assert.equal(stored.assessments[0].courseId, oldCourse.id);

  assert.equal(active.length, 1);
  const successor = active[0];
  assert.equal(successor.carriedForwardFromCourseId, oldCourse.id);
  assert.equal(successor.schoolYearStartYear, 2026);
  assert.equal(successor.name, 'Biologie 9a');
  assert.equal(successor.classLabel, '9a');
  assert.deepEqual(Array.from(successor.termResults), []);
  assert.equal(stored.assessments.some(item => item.courseId === successor.id), false);
  assert.deepEqual(Array.from(successor.enrollments, enrollment => ({
    studentId: enrollment.studentId,
    homeClassAtEnrollment: enrollment.homeClassAtEnrollment
  })), [{ studentId: student.id, homeClassAtEnrollment: '9a' }]);
  assert.equal(stored.students[0].homeClass, '9a');
  assert.equal(saveCalls, 1, 'Archiv, Nachfolger, Klassen und Zeiträume müssen gemeinsam gespeichert werden');
  for (const level of ['seckI', 'seckII']) {
    assert.equal(stored.settings.halfYearSettings[level].schoolYearStartYear, 2026);
    assert.equal(stored.settings.halfYearSettings[level].h1EndYear, level === 'seckII' ? 2026 : 2027);
    assert.equal(stored.settings.halfYearSettings[level].h2StartYear, 2027);
  }
});

test('opening and reopening retains a stored automatic January assignment under newer upper limits', async () => {
  const { state, course, assessment } = createLifecycleState(await loadDashboardUi());
  course.schemaMode = 'uppersec';
  assessment.termAssignment = 'auto';
  const app = await loadDashboardUi({ state });
  await openCourses(app);
  const reopened = await reloadApp(app);
  const stored = await reopened.Storage.loadState();
  assert.equal(stored.assessments[0].term, '2025-H1');
  assert.equal(stored.assessments[0].termAssignment, 'auto');
});

test('generated HTML previews all January changes and freezes the adopted dates on rollover', async () => {
  const { buildArtifact } = await import('../scripts/build.mjs');
  const artifact = await buildArtifact();
  const fresh = await loadGeneratedDashboardUi({ artifact, encrypted: false });
  await fresh.start();
  const initial = (await fresh.Storage.loadState()).settings.halfYearSettings;
  assert.equal(initial.seckII.h2StartMonth, 1);
  assert.equal(initial.seckI.h2StartMonth, 2);
  await fresh.Storage.lockSession();

  const { state, course, assessment } = createLifecycleState(await loadDashboardUi());
  state.settings.halfYearSettings.seckII = { ...state.settings.halfYearSettings.seckI };
  course.schemaMode = 'uppersec';
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q1-q2' };
  assessment.termAssignment = 'auto';
  for (let i = 1; i <= 25; i++) {
    state.assessments.push({ ...assessment, id: 'a' + i, title: 'Januar ' + i });
  }
  const app = await loadGeneratedDashboardUi({ artifact, state });
  await app.start();
  await findByText(app.root, 'Einstellungen').dispatch('click');
  await findByAttribute(app.root, 'data-settings-stage', 'seckII').dispatch('click');
  await findByText(app.root, 'Sek-II-Standard einsetzen').dispatch('click');
  for (const accept of [false, true]) {
    const saving = findByText(app.root, 'Zeiträume für Sek I und Sek II speichern').dispatch('click');
    const preview = app.root._find('DIALOG');
    assert.match(preview.textContent, /Januar 25[\s\S]*Q1 → .*Q2/);
    await findByText(preview, accept ? 'Übernehmen' : 'Abbrechen').dispatch('click');
    await saving;
    assert.ok((await app.Storage.loadState()).assessments.every(item => item.term === (accept ? '2025-H2' : '2025-H1')));
  }
  await app.Storage.lockSession();
  const reopened = await loadGeneratedDashboardUi({
    artifact, storage: app.storage, lockManager: app.lockManager, useExistingStorage: true
  });
  await reopened.start();
  await findByText(reopened.root, 'Kurse').dispatch('click');
  reopened.sandbox.window.confirm = () => true;
  const { dialog, apply } = await openSchoolYearAssistant(reopened);
  dialog._find(element => element.type === 'checkbox' && !element.disabled).checked = true;
  const applying = apply.dispatch('click');
  await findByText(currentOverlay(reopened), 'Angaben übernehmen').dispatch('click');
  await applying;
  const saved = await reopened.Storage.loadState();
  const frozen = saved.courses.find(item => item.id === course.id).archiveSnapshot.halfYearSettings.seckII;
  assert.deepEqual([frozen.h1EndYear, frozen.h2StartYear], [2025, 2026]);
  const next = saved.settings.halfYearSettings.seckII;
  assert.deepEqual([next.h1EndYear, next.h2StartYear], [2026, 2027]);
  assert.ok(saved.assessments.every(item => item.term === '2025-H2'));
});
