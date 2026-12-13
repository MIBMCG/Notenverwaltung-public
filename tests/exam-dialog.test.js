'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load');
const { buildCourseState, addAssessment } = require('./harness/fixtures');
const { loadDashboardUi, findByAttribute } = require('./harness/dashboard-app');
const { loadEsmGraph } = require('./harness/load-esm-graph');
const { createSheet } = loadEsmGraph('src/domain/exam-sheet.js').exports;
const { suggestProfile } = loadEsmGraph('src/domain/exam-marking.js').exports;

const button = (parent, text) => parent.querySelectorAll('button').find(b => b.textContent === text);
const click = (parent, text) => button(parent, text).dispatch('click');
async function enter(input, value) {
  input.validity = { badInput: false };
  input.value = value;
  await input.dispatch('input');
}
async function fixture(schemaMode = 'grades', {
  withSecondCourse = false, max = 2, studentCount, extraTaskIds = [], currentTerm, nextTerm, dateImpl = Date
} = {}) {
  const modules = loadModules({ dateImpl });
  const ctx = buildCourseState(modules, { schemaMode, studentCount });
  const { course, state } = ctx;
  state.lastGradesheetCourseId = course.id;
  const options = { categoryId: ctx.categoryIds.written, title: 'Arbeit', term: currentTerm };
  if (nextTerm) addAssessment(modules, ctx, { ...options, title: 'Folgearbeit', term: nextTerm });
  const empty = addAssessment(modules, ctx, options);
  const exam = addAssessment(modules, ctx, options);
  exam.correction = createSheet({ ...suggestProfile(course), reviewed: true });
  exam.correction.tasks.push({ id: 'a', title: 'Aufgabe', max });
  for (const id of extraTaskIds) exam.correction.tasks.push({ id, title: 'Aufgabe ' + id, max });
  let otherExam;
  if (withSecondCourse) {
    const otherCourse = modules.DomainModel.createCourse({ name: 'Anderer Kurs', classLabel: 'T2' });
    modules.DomainModel.addCourseToState(state, otherCourse);
    modules.DomainModel.enrollStudentInCourse(state, otherCourse.id, ctx.students[0].id);
    otherExam = addAssessment(modules, { ...ctx, course: otherCourse }, options);
  }
  const app = await loadDashboardUi({ state, dateImpl });
  await app.UiShell.init('app');
  await click(findByAttribute(app.root, 'data-course-id', course.id), 'Noten öffnen');
  const header = (id = exam.id) => app.root.querySelectorAll('.gradesheet-assessment-header')
    .find(h => h.dataset.assessmentId === id);
  const trigger = id => button(header(id), 'Gutachten');
  async function open(id) {
    const action = trigger(id);
    assert.ok(action, 'Gutachten in der ausgewählten Spalte');
    await action.dispatch('click');
    const dialog = app.root.querySelector('.exam-dialog');
    assert.ok(dialog?.open);
    return dialog;
  }
  const saved = async () => (await app.Storage.loadState()).assessments.find(a => a.id === exam.id);
  return { app, open, trigger, saved, empty, exam, course, otherExam };
}

test('Gutachten bindet gleichnamige Spalten per ID und kehrt nach Übernahme zur gefilterten Tabelle zurück', async () => {
  const { app, open, trigger, saved, empty, course } = await fixture();
  const search = () => app.root.querySelector('.gradesheet-student-search');
  const scroll = () => trigger().closest('table').parentNode;
  assert.ok(trigger());
  await enter(search(), 'Testperson1');
  scroll().scrollLeft = 121;
  scroll().scrollTop = 42;
  const dialog = await open();
  assert.ok(dialog.textContent.includes(course.name));
  assert.match(dialog.textContent, /Arbeit/);
  assert.doesNotMatch(dialog.textContent, /Kurs oder Klasse|Schriftliche Leistung|Zur Notentabelle/);
  assert.equal(dialog.querySelector('.exam-calculator'), null);
  assert.equal(button(dialog, 'Kursübersicht').getAttribute('aria-pressed'), 'true');
  await click(dialog, 'Einzelkorrektur');
  await enter(dialog.querySelector('[data-task]'), '2');
  await click(dialog, 'Note übernehmen');
  assert.equal(app.root.querySelector('.exam-dialog'), dialog);
  assert.equal(Object.keys((await saved()).scores).length, 1);
  await click(dialog, 'Schließen');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
  assert.equal(app.document.activeElement, trigger());
  assert.equal(search().value, 'Testperson1');
  assert.equal(scroll().scrollLeft, 121);
  assert.equal(scroll().scrollTop, 42);
  assert.ok(app.root.querySelectorAll('.gradesheet-input').some(input => input.value === '1+'));
  const setup = await open(empty.id);
  assert.ok(setup.querySelector('.exam-task-max'));
  await enter(setup.querySelector('.exam-task-max'), '3');
  await setup.dispatch('cancel');
  assert.ok(app.root.querySelector('.exam-dialog'));
  assert.match(setup.textContent, /Einrichtung bitte übernehmen/);
  await click(setup, 'Änderungen verwerfen');
  await setup.dispatch('cancel');
  assert.equal(app.document.activeElement, trigger(empty.id));
});

test('R14 – eingeklapptes Folgesemester', async t => {
  for (const [mode, date, currentTerm, nextTerm, block] of [
    ['uppersec', '2026-12-13', '2026-H1', '2026-H2', '2026-H1'],
    ['grades', '2027-03-15', '2026-H2', '2027-H1', 'combined']
  ]) {
    class FixedDate extends Date {
      constructor(...args) { super(...(args.length ? args : [date + 'T12:00:00'])); }
    }
    const { app, exam, trigger } = await fixture(mode, { currentTerm, nextTerm, dateImpl: FixedDate });
    const termToggle = () => findByAttribute(app.root, 'aria-controls', 'gradesheet-term-' + nextTerm);
    const search = () => app.root.querySelector('.gradesheet-student-search');
    const scroll = () => trigger().closest('table').parentNode;
    const list = () => app.root.querySelector('.gradesheet-assessment-management');
    assert.equal(trigger().dataset.blockId, block);
    for (const fromList of [false, true]) {
      await t.test(block + (fromList ? ' · Leistungsliste' : ' · Spaltenkopf'), async () => {
        if (termToggle().getAttribute('aria-expanded') === 'true') await termToggle().dispatch('click');
        assert.equal(termToggle().getAttribute('aria-expanded'), 'false');
        await enter(search(), 'Testperson1');
        scroll().scrollLeft = 121;
        if (fromList) list().open = true;
        const action = () => fromList ? list().querySelectorAll('[data-correction-id]')
          .find(item => item.dataset.correctionId === exam.id) : trigger();
        await action().dispatch('click');
        await click(app.root.querySelector('.exam-dialog'), 'Schließen');
        const q2 = termToggle();
        assert.equal(q2.getAttribute('aria-expanded'), 'false');
        assert.ok(app.document.getElementById(q2.getAttribute('aria-controls')).classList.contains('hidden'));
        assert.equal(search().value, 'Testperson1');
        assert.equal(app.document.activeElement, action());
        assert.equal(scroll().scrollLeft, 121);
      });
    }
  }
});

test('Gutachten aus der Leistungsliste stellt die geöffnete Liste, den Entwurf und den Fokus wieder her', async () => {
  const { app, exam } = await fixture();
  const management = () => app.root.querySelector('.gradesheet-assessment-management');
  management().open = true;
  const title = () => app.document.getElementById('gradesheet-new-title');
  title().value = 'Nächste Arbeit';
  const trigger = () => management().querySelectorAll('[data-correction-id]').find(b => b.dataset.correctionId === exam.id);
  assert.ok(trigger());
  await trigger().dispatch('click');
  const dialog = app.root.querySelector('.exam-dialog');
  await enter(dialog.querySelector('[data-task]'), '2');
  await click(dialog, 'Schließen');
  assert.equal(app.document.activeElement, trigger());
  assert.equal(management().open, true);
  assert.equal(title().value, 'Nächste Arbeit');
});

function delayFirstSave(app) {
  const original = app.Storage.saveState;
  const pending = {};
  app.Storage.saveState = candidate => new Promise((resolve, reject) => {
    app.Storage.saveState = original;
    pending.release = () => resolve(original.call(app.Storage, candidate));
    pending.fail = () => reject(Error('Speicher voll'));
  });
  return pending;
}

function startCreation(app, exam) {
  const list = app.root.querySelector('.gradesheet-assessment-management');
  list.open = true;
  app.document.getElementById('gradesheet-new-category').value = exam.categoryId;
  app.document.getElementById('gradesheet-new-title').value = 'Neue Arbeit';
  return click(list, 'Leistung hinzufügen');
}

test('R02 – Leistung wird noch gespeichert', async () => {
  const { app, exam, open, trigger, saved } = await fixture();
  const pending = delayFirstSave(app);
  const creating = startCreation(app, exam);
  await new Promise(setImmediate);
  assert.ok(pending.release, 'Die Speicherung der Anlage hat begonnen');
  const list = app.root.querySelector('.gradesheet-assessment-management');
  const fromList = list.querySelectorAll('[data-correction-id]').find(b => b.dataset.correctionId === exam.id);
  for (const action of [fromList, trigger()]) {
    await action.dispatch('click');
    const dialog = app.root.querySelector('.exam-dialog')?.className ?? null;
    assert.equal(dialog, null);
    assert.equal(action.disabled, true);
  }
  pending.release();
  await creating;
  assert.ok((await app.Storage.loadState()).assessments.some(a => a.title === 'Neue Arbeit'));
  assert.equal(trigger().disabled, false);
  const ready = await open();
  await enter(ready.querySelector('[data-task]'), '2');
  await click(ready, 'Schließen');
  const savedRow = (await saved()).correction.rows[0];
  assert.equal(savedRow.points.a, 2);
});

for (const path of ['direkt', 'über Kurse', 'während des Editorabschlusses']) {
  test(`R02 – Gutachtenreiter bleibt bei laufender Anlage gesperrt (${path})`, async () => {
    const { app, exam, saved } = await fixture();
    const tab = () => button(app.root, 'Klausuren & Gutachten');
    const pending = delayFirstSave(app);
    if (path === 'während des Editorabschlusses') tab().dispatch('click');
    const creating = startCreation(app, exam);
    await new Promise(setImmediate);
    assert.ok(pending.release);
    if (path === 'über Kurse') {
      await click(app.root, 'Kurse');
      await new Promise(setImmediate);
      assert.equal(button(app.root, 'Kurse').getAttribute('aria-current'), 'page');
    }
    if (path !== 'während des Editorabschlusses') await tab().dispatch('click');
    await new Promise(setImmediate);
    assert.equal(app.root.querySelector('.exam-workspace')?.className ?? null, null);
    assert.equal(tab().disabled, true);
    if (path === 'über Kurse') pending.fail();
    else pending.release();
    await creating;
    assert.equal(tab().disabled, false);
    await tab().dispatch('click');
    await new Promise(setImmediate);
    const select = app.root.querySelectorAll('select').find(s => s.parentNode.textContent.startsWith('Schriftliche Leistung'));
    select.value = exam.id;
    await select.dispatch('change');
    let saveDraft;
    app.sandbox.setTimeout = (callback, delay) => {
      if (delay === 250) saveDraft = callback;
    };
    await enter(app.root.querySelector('[data-task]'), '2');
    await saveDraft();
    assert.equal((await saved()).correction.rows[0].points.a, 2);
  });
}

test('R02 – Abgelehnte Anlage gibt beide Gutachtenaktionen wieder frei', async () => {
  const { app, exam, open } = await fixture();
  const pending = delayFirstSave(app);
  const creating = startCreation(app, exam);
  await new Promise(setImmediate);
  pending.fail();
  await creating;
  assert.match(app.root.textContent, /Speicher voll/);
  assert.ok(app.root.querySelectorAll('[data-correction-id]').every(b => !b.disabled));
  await click(await open(), 'Schließen');
});

test('R02 – Kurswechsel während der Anlage gibt nur die aktuelle Tabelle frei', async () => {
  const { app, exam, trigger, open, otherExam } = await fixture('grades', { withSecondCourse: true });
  const previous = trigger();
  const pending = delayFirstSave(app);
  const creating = startCreation(app, exam);
  await new Promise(setImmediate);
  const chooser = app.document.getElementById('current-course-select');
  chooser.value = otherExam.courseId;
  await chooser.dispatch('change');
  await new Promise(setImmediate);
  assert.equal(trigger(otherExam.id).disabled, true);
  pending.release();
  await creating;
  await previous.dispatch('click');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
  assert.equal(trigger(otherExam.id).disabled, false);
  await click(await open(otherExam.id), 'Schließen');
});

test('R02 – Während des Editorabschlusses begonnene Anlage verhindert das Öffnen', async () => {
  const { app, exam, trigger } = await fixture();
  const pending = delayFirstSave(app);
  const opening = trigger().dispatch('click');
  const creating = startCreation(app, exam);
  await opening;
  assert.equal(app.root.querySelector('.exam-dialog')?.className ?? null, null);
  await new Promise(setImmediate);
  pending.release();
  await creating;
});

test('Ungültige Tabelleneingabe blockiert das Öffnen, ungültige BE das Schließen', async () => {
  const { app, trigger, open, saved } = await fixture();
  const input = app.root.querySelector('.gradesheet-input');
  input.value = '99';
  await input.dispatch('change');
  assert.ok(trigger());
  await trigger().dispatch('click');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
  input.value = '2';
  await input.dispatch('change');
  const dialog = await open();
  const points = dialog.querySelector('[data-task]');
  await enter(points, '3');
  await dialog.dispatch('cancel');
  assert.ok(app.root.querySelector('.exam-dialog'));
  assert.equal(app.document.activeElement, points);
  await enter(points, '0');
  await dialog.dispatch('cancel');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
  assert.equal((await saved()).correction.rows[0].points.a, 0);
  assert.equal((await open()).querySelector('[data-task]').value, 0);
});

async function nativeEscape(dialog, beforeClose) {
  // The DOM fixture does not perform Chrome's default action or post a close event.
  await dialog.dispatch('cancel', { cancelable: true });
  await dialog.dispatch('cancel', { cancelable: true });
  const pending = dialog.dispatch('cancel', { cancelable: false });
  dialog.open = false;
  beforeClose?.();
  await dialog.dispatch('close');
  await pending;
}

test('R03 – nicht abbrechbarer Dialogschluss', async () => {
  const { app, open } = await fixture('grades', { max: 10 });
  const dialog = await open();
  const input = dialog.querySelector('[data-task]');
  await enter(input, '12');
  await nativeEscape(dialog);
  assert.equal(dialog.open, true);
  assert.equal(input.value, '12');
  assert.ok(app.root.querySelector('.exam-dialog') === dialog);
  assert.ok(app.document.activeElement === input);
  await enter(input, '0');
  await click(dialog, 'Schließen');
  assert.ok(!app.root.querySelector('.exam-dialog'));
  const reopened = await open();
  assert.equal(reopened.querySelector('[data-task]').value, 0);
  await click(reopened, 'Schließen');
  await click(app.root, 'Kurse');
  await new Promise(setImmediate);
  assert.ok(!app.root.querySelector('.gradesheet-workspace'));
});

test('R03 – gleichzeitige Sperre verhindert die Rückkehr des Gutachtens', async () => {
  const { app, open } = await fixture('grades', { max: 10 });
  const { root } = app;
  const dialog = await open();
  await enter(dialog.querySelector('[data-task]'), '12');
  let locked;
  await nativeEscape(dialog, () => { locked = app.Storage.lockSession(); });
  await locked;
  assert.equal(root.querySelector('.exam-dialog'), null);
  assert.equal(dialog.open, false);
  assert.doesNotMatch(root.textContent, /Testperson/);
});

test('R03 – nativer Dialogschluss während laufender Speicherung erhält den Entwurf', async () => {
  const { app, open } = await fixture();
  const dialog = await open();
  const input = dialog.querySelector('[data-task]');
  const pending = delayFirstSave(app);
  await enter(input, '1');
  const closing = click(dialog, 'Schließen');
  await new Promise(setImmediate);
  await nativeEscape(dialog);
  assert.equal(dialog.open, true);
  pending.fail();
  await closing;
  assert.match(dialog.textContent, /Speicher voll/);
  assert.equal(input.value, '1');
  await click(dialog, 'Schließen');
  assert.ok(!app.root.querySelector('.exam-dialog'));
});

test('R03 – nach gelöschter Leistung reaktiviert ein natives close keinen veralteten Dialog', async () => {
  const { app, open, exam } = await fixture();
  const dialog = await open();
  let published;
  const save = app.Storage.saveState;
  app.Storage.saveState = candidate => {
    published = candidate;
    return save.call(app.Storage, candidate);
  };
  await enter(dialog.querySelector('[data-task]'), '1');
  await click(dialog, 'Einzelkorrektur');
  app.Storage.saveState = save;
  published.assessments = published.assessments.filter(a => a.id !== exam.id);
  dialog.open = false;
  await dialog.dispatch('close');
  assert.equal(dialog.open, false);
  assert.ok(!app.root.querySelector('.exam-dialog'), 'Der gelöschten Leistung bleibt kein unsichtbarer Editor zugeordnet');
  await click(app.root, 'Kurse');
  await new Promise(setImmediate);
  assert.ok(!app.root.querySelector('.gradesheet-workspace'));
});

test('Escape schließt zuerst die Sprachmatrix, die Sitzungssperre entfernt auch offene Unterdialoge', async () => {
  const { app, open } = await fixture('uppersec');
  const dialog = await open();
  await click(dialog, 'Einzelkorrektur');
  await click(dialog, 'Sprachmatrix öffnen');
  await dialog.querySelector('.exam-matrix').dispatch('cancel');
  assert.equal(dialog.querySelector('.exam-matrix'), null);
  assert.ok(app.root.querySelector('.exam-dialog'));
  await click(dialog, 'Sprachmatrix öffnen');
  await dialog.querySelector('.exam-matrix').querySelector('button').dispatch('click');
  await app.Storage.lockSession();
  assert.equal(app.root.querySelector('.exam-dialog'), null);
  assert.equal(dialog.querySelector('dialog'), null);
  assert.doesNotMatch(app.root.textContent, /Testperson/);
  assert.match(app.root.textContent, /letzte Eingabe wurde nicht gespeichert/);
});

test('Tab und Umschalt+Tab bleiben im jeweils obersten Dialog', async () => {
  const { open } = await fixture('uppersec');
  const dialog = await open();
  await click(dialog, 'Einzelkorrektur');
  async function checkCycle(modal) {
    const buttons = modal.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons.at(-1);
    first.focus();
    await modal.dispatch('keydown', { key: 'Tab', shiftKey: true, target: first });
    assert.ok(modal.ownerDocument.activeElement === last, 'Rückwärts zum letzten Element');
    await modal.dispatch('keydown', { key: 'Tab', target: last });
    assert.ok(modal.ownerDocument.activeElement === first, 'Vorwärts zum ersten Element');
  }
  await checkCycle(dialog);
  await click(dialog, 'Sprachmatrix öffnen');
  await checkCycle(dialog.querySelector('.exam-matrix'));
});

test('Nach Speicherfehler bleiben Entwurf und letzte Speicherung bis zum ausdrücklichen Verwerfen erhalten', async () => {
  const { app, open, saved } = await fixture();
  const dialog = await open();
  const realSave = app.Storage.saveState;
  await enter(dialog.querySelector('[data-task]'), '1');
  await click(dialog, 'Einzelkorrektur');
  app.Storage.saveState = async () => { throw Error('Speicher voll'); };
  await enter(dialog.querySelector('[data-task]'), '2');
  await click(dialog, 'Schließen');
  assert.match(dialog.textContent, /Speicher voll/);
  assert.equal(dialog.querySelector('[data-task]').value, '2');
  const discard = () => click(dialog, 'Ungespeicherte Änderungen verwerfen');
  const cancel = discard();
  await new Promise(setImmediate);
  const warning = dialog.querySelector('.exam-confirm');
  assert.match(warning.textContent, /verloren/);
  await click(warning, 'Abbrechen');
  await cancel;
  assert.equal(dialog.querySelector('[data-task]').value, '2');
  const approve = discard();
  await new Promise(setImmediate);
  await click(dialog.querySelector('.exam-confirm'), 'Verwerfen');
  await approve;
  assert.equal(dialog.querySelector('[data-task]').value, 1);
  assert.equal((await saved()).correction.rows[0].points.a, 1);
  app.Storage.saveState = realSave;
  await click(dialog, 'Schließen');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
});

for (const conflict of ['Leistung gelöscht', 'Kurs gelöscht', 'schriftliche Zuordnung entfernt']) {
  test('Verwerfen kehrt bei geändertem Ziel zur Tabelle zurück – ' + conflict, async () => {
    const { app, open, exam } = await fixture();
    const dialog = await open();
    let current;
    const realSave = app.Storage.saveState;
    app.Storage.saveState = candidate => {
      current = candidate;
      return realSave.call(app.Storage, candidate);
    };
    await enter(dialog.querySelector('[data-task]'), '1');
    await click(dialog, 'Einzelkorrektur');
    app.Storage.saveState = realSave;
    await enter(dialog.querySelector('[data-task]'), '2');
    // Simulate a concurrent change to the published state at the persistence boundary.
    if (conflict === 'Leistung gelöscht') current.assessments = current.assessments.filter(a => a.id !== exam.id);
    if (conflict === 'Kurs gelöscht') current.courses = [];
    if (conflict === 'schriftliche Zuordnung entfernt') {
      current.assessments.find(a => a.id === exam.id).categoryId = current.settings.categories.find(c => c.name === 'Mündlich').id;
    }
    await click(dialog, 'Schließen');
    assert.match(dialog.textContent, /zwischenzeitlich geändert/);
    const discard = click(dialog, 'Ungespeicherte Änderungen verwerfen');
    await new Promise(setImmediate);
    await click(dialog.querySelector('.exam-confirm'), 'Verwerfen');
    await discard;
    assert.ok(!app.root.querySelector('.exam-dialog'), 'Der Dialog muss geschlossen sein');
    assert.ok(app.root.querySelector('.gradesheet-workspace'));
    if (conflict === 'Kurs gelöscht') assert.match(app.root.textContent, /kein Kurs ausgewählt/);
    else assert.ok(app.document.activeElement === app.root.querySelector('.gradesheet-student-search'));
    await click(app.root, 'Kurse');
    await new Promise(setImmediate);
    assert.ok(!app.root.querySelector('.gradesheet-workspace'), 'Die Navigation bleibt benutzbar');
  });
}

test('Erneut versuchen wartet auf die Speicherung und sperrt konkurrierende Aktionen', async () => {
  const { app, open, saved } = await fixture();
  const dialog = await open();
  await click(dialog, 'Einzelkorrektur');
  const realSave = app.Storage.saveState;
  app.Storage.saveState = async () => { throw Error('Speicher voll'); };
  await enter(dialog.querySelector('[data-task]'), '1');
  await dialog.dispatch('cancel');
  let release;
  app.Storage.saveState = candidate => new Promise(resolve => {
    release = () => resolve(realSave.call(app.Storage, candidate));
  });
  const retry = click(dialog, 'Erneut versuchen');
  await new Promise(setImmediate);
  await dialog.dispatch('cancel');
  await click(dialog, 'Kursübersicht');
  await click(dialog, 'Note übernehmen');
  assert.ok(app.root.querySelector('.exam-dialog'));
  assert.ok(dialog.querySelector('.exam-individual'));
  release();
  await retry;
  assert.equal(button(dialog, 'Erneut versuchen'), undefined);
  assert.equal((await saved()).correction.rows[0].points.a, 1);
  assert.equal(Object.keys((await saved()).scores).length, 0);
  await click(dialog, 'Schließen');
  assert.equal(app.root.querySelector('.exam-dialog'), null);
});

async function removeFirstTaskInDialog(filterId) {
  const { app, open, exam } = await fixture('grades', { studentCount: 6, extraTaskIds: ['b', 'c', 'd'] });
  const chooser = label => app.root.querySelectorAll('select').find(s => s.parentNode.textContent.startsWith(label));
  await click(app.root, 'Klausuren & Gutachten');
  await new Promise(setImmediate);
  const assessment = chooser('Schriftliche Leistung');
  assessment.value = exam.id;
  await assessment.dispatch('change');
  const filter = chooser('Aufgabenansicht');
  filter.value = filterId;
  await filter.dispatch('change');
  assert.equal(app.root.querySelectorAll('[data-task]').length, 6);
  const person = app.root.querySelector('.exam-check').querySelector('input');
  person.checked = true;
  await person.dispatch('change');

  await click(app.root, 'Noten');
  await new Promise(setImmediate);
  const dialog = await open();
  await click(dialog, 'Einrichten');
  await click(dialog, 'Entfernen');
  await click(dialog, 'Schema bestätigen und starten');
  await click(dialog, 'Schließen');
  await click(app.root, 'Klausuren & Gutachten');
  await new Promise(setImmediate);
  return { root: app.root, select: chooser('Aufgabenansicht'), fields: app.root.querySelectorAll('[data-task]') };
}

test('R11 – gelöschter Aufgabenfilter', async () => {
  const { root, select, fields } = await removeFirstTaskInDialog('a');
  assert.equal(fields.length, 18);
  assert.equal(select.value, '');
  assert.equal(root.querySelector('.exam-check').querySelector('input').checked, true);
  assert.equal(root.querySelector('.exam-print').textContent, 'Sammeldruck · Auswahl (1)');
});

test('R11 – Filter für eine weiterhin vorhandene Aufgabe bleibt erhalten', async () => {
  const { select, fields } = await removeFirstTaskInDialog('b');
  assert.equal(select.value, 'b');
  assert.equal(fields.length, 6);
  assert.ok(fields.every(field => field.dataset.task === 'b'));
});

test('Im Reiter verhindert eine laufende Übernahme den konkurrierenden Wechsel zur Tabelle', async () => {
  const { app, open, exam, saved } = await fixture();
  const dialog = await open();
  await enter(dialog.querySelector('[data-task]'), '2');
  await click(dialog, 'Schließen');
  await click(app.root, 'Klausuren & Gutachten');
  await new Promise(setImmediate);
  const select = app.root.querySelectorAll('select').find(s => s.parentNode.textContent.startsWith('Schriftliche Leistung'));
  select.value = exam.id;
  await select.dispatch('change');
  await click(app.root, 'Einzelkorrektur');
  assert.equal(app.root.querySelector('[data-task]').value, 2);
  const realSave = app.Storage.saveState;
  let release;
  app.Storage.saveState = candidate => new Promise(resolve => {
    release = () => resolve(realSave.call(app.Storage, candidate));
  });
  const transfer = click(app.root, 'Note übernehmen');
  await new Promise(setImmediate);
  await click(app.root, 'Noten');
  await new Promise(setImmediate);
  assert.ok(app.root.querySelector('.exam-individual'));
  release();
  await transfer;
  assert.equal(Object.keys((await saved()).scores).length, 1);
  await click(app.root, 'Noten');
  await new Promise(setImmediate);
  assert.ok(app.root.querySelector('.gradesheet-workspace'));
});

for (const saveFailed of [true, false]) {
  const timing = saveFailed ? 'nach einem Speicherfehler' : 'vor der automatischen Speicherung';
  test(`Globaler Kurswechsel erhält den Entwurf im Gutachtenreiter ${timing}`, async () => {
    const { app, exam, course, saved, otherExam } = await fixture('grades', { withSecondCourse: true });
    await click(app.root, 'Klausuren & Gutachten');
    await new Promise(setImmediate);
    const chooser = label => app.root.querySelectorAll('select').find(s => s.parentNode.textContent.startsWith(label));
    const examSelect = chooser('Schriftliche Leistung');
    examSelect.value = exam.id;
    await examSelect.dispatch('change');
    await click(app.root, 'Einzelkorrektur');

    let saveDraft;
    app.sandbox.setTimeout = (callback, delay) => {
      if (delay === 250) saveDraft = callback;
    };
    const realSave = app.Storage.saveState;
    if (saveFailed) app.Storage.saveState = async () => { throw Error('Speicher voll'); };
    const points = app.root.querySelector('[data-task]');
    await enter(points, '2');
    assert.ok(saveDraft, 'Die automatische Speicherung ist vorgemerkt');
    if (saveFailed) {
      await saveDraft();
      assert.match(app.root.textContent, /Speicher voll/);
    }
    assert.equal((await saved()).correction.rows.length, 0);

    const globalCourse = () => app.document.getElementById('current-course-select');
    globalCourse().value = otherExam.courseId;
    await globalCourse().dispatch('change');
    assert.ok(app.root.querySelector('[data-task]') === points, 'Der aktive Entwurf bleibt geöffnet');
    assert.equal(points.value, '2');
    assert.equal(chooser('Kurs oder Klasse').value, course.id);
    assert.equal(chooser('Schriftliche Leistung').value, exam.id);
    assert.equal(globalCourse().value, otherExam.courseId);

    if (saveFailed) {
      assert.match(app.root.textContent, /Speicher voll/);
      app.Storage.saveState = realSave;
      await click(app.root, 'Erneut versuchen');
      assert.equal(button(app.root, 'Erneut versuchen'), undefined);
    } else {
      await saveDraft();
    }
    assert.equal((await saved()).correction.rows[0].points.a, 2);
    await click(app.root, 'Note übernehmen');
    const persisted = await app.Storage.loadState();
    assert.equal(Object.keys(persisted.assessments.find(a => a.id === exam.id).scores).length, 1);
    const otherSaved = persisted.assessments.find(a => a.id === otherExam.id);
    assert.equal(otherSaved.correction, undefined);
    assert.equal(Object.keys(otherSaved.scores).length, 0);
    await click(app.root, 'Noten');
    await new Promise(setImmediate);
    assert.ok(app.root.querySelectorAll('.gradesheet-assessment-header')
      .some(header => header.dataset.assessmentId === otherExam.id));
    assert.equal(globalCourse().options.find(option => option.selected)?.value, otherExam.courseId);
  });
}
