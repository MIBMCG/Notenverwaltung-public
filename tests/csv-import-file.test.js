'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadDashboardUi, findByText, findByAttribute } = require('./harness/dashboard-app');
const { loadEsmGraph } = require('./harness/load-esm-graph');
const { loadModules } = require('./harness/load');
const { buildCourseState, addAssessment, setScore } = require('./harness/fixtures');
const fs = require('node:fs');
const path = require('node:path');
const fixture = name => fs.readFileSync(path.join(__dirname, 'fixtures', `acceptance-csv-${name}.csv`), 'utf8');
const VALID = fixture('valid');
const WARNING = fixture('warning');

test('file import keeps namesakes with distinct CSV IDs enrolled separately', async () => {
  const h = await harness();
  const file = { name: 'namen.csv', text: [
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag',
    'a;Bio;Bio;8a;one;Muster;Mia;', 'b;Bio;Bio;8b;two;Muster;Mia;'
  ].join('\n') };
  await h.select(file);
  await h.select(file);
  const state = await h.state();
  assert.equal(state.students.filter(person => person.lastName === 'Muster').length, 2);
  assert.notEqual(state.courses[0].enrollments[0].studentId, state.courses[1].enrollments[0].studentId);
});

async function harness(state) {
  const app = await loadDashboardUi({ state });
  const csvBlobs = [];
  const revokedUrls = [];
  app.sandbox.Blob = Blob;
  app.sandbox.URL = {
    createObjectURL(blob) {
      csvBlobs.push(blob);
      return 'blob:csv-transfer-test';
    },
    revokeObjectURL(url) { revokedUrls.push(url); }
  };
  const createElement = app.document.createElement.bind(app.document);
  app.document.createElement = tagName => {
    const element = createElement(tagName);
    if (String(tagName).toLowerCase() === 'a') element.click = () => {};
    return element;
  };
  app.sandbox.CsvImportOrchestrator = loadEsmGraph('src/transfer/csv-import-orchestrator.js')
    .exports.createCsvImportOrchestrator({ DomainModel: app.DomainModel });
  const person = app.DomainModel.createStudent({ lastName: 'Bestand', firstName: 'Fiktiv' });
  const initial = await app.Storage.loadState();
  app.DomainModel.addStudentToState(initial, person);
  await app.Storage.saveState(initial);
  await app.UiShell.init('app');
  const nav = app.root._find(item => item.classList.contains('nav-main'));
  await findByText(nav, 'Import / Export').dispatch('click');
  const input = findByAttribute(app.root, 'id', 'csv-import-file');
  const alerts = [];
  app.sandbox.window.alert = message => alerts.push(String(message));
  let readDone = Promise.resolve();
  let reads = 0;
  let textReads = 0;
  app.sandbox.FileReader = class {
    readAsArrayBuffer(file) {
      reads++;
      readDone = Promise.resolve().then(() => {
        if (file.error) {
          this.error = file.error;
          this.onerror?.({ target: this });
        } else {
          const bytes = file.bytes || new TextEncoder().encode(file.text || '');
          const copy = Uint8Array.from(bytes);
          this.onload({ target: { result: copy.buffer } });
        }
      });
    }
    readAsText() {
      textReads++;
      throw new Error('CSV files must be read as bytes');
    }
  };
  const originalSave = app.Storage.saveState;
  let saves = 0;
  let saved = Promise.resolve();
  app.Storage.saveState = (...args) => {
    saves++;
    saved = originalSave(...args);
    return saved;
  };
  const snapshot = JSON.stringify(await app.Storage.loadState());
  return {
    app, input, alerts, snapshot, csvBlobs, revokedUrls,
    reads: () => reads, textReads: () => textReads, saves: () => saves,
    state: () => app.Storage.loadState(),
    async settle() { await saved; await new Promise(resolve => setImmediate(resolve)); },
    async select(file) {
      const input = findByAttribute(app.root, 'id', 'csv-import-file');
      input.files = file ? [file] : [];
      input.value = file ? file.name : '';
      await input.dispatch('change');
      await readDone;
      await this.settle();
    },
    button(text) {
      return app.document.body._find(element => element.tagName === 'BUTTON' && element.textContent === text);
    }
  };
}

test('R04 – bestehendes Q4-Kennzeichen ändert die Wertung erst nach Bestätigung und bleibt nach Neustart erhalten', async () => {
  const modules = loadModules();
  const ctx = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  const { course, students: [student], categoryIds, state } = ctx;
  course.importKey = 'bio';
  course.upperSecContext = { courseType: 'basic', qualificationYear: 'q3-q4' };
  student.importKey = 's1';
  modules.DomainModel.setWrittenExamSubjectQ4(state, course.id, student.id, true);
  const term = '2026-H2';
  const score = (categoryId, raw) => {
    const assessment = addAssessment(modules, ctx, { categoryId, term, date: '2027-03-01' });
    setScore(modules, assessment, student.id, raw);
    return assessment.id;
  };
  score(categoryIds.oral, '14');
  const writtenId = score(categoryIds.written, '2');
  const grade = data => modules.GradingLogic.computeOverallGrade(data.courses[0], student.id, data, term);
  assert.equal(grade(state), 10);
  const h = await harness(state);
  const file = flag => ({ name: 'q4.csv', text: [
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag;Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich;Stammklasse;CSV-Schutz',
    `bio;Synthetischer Kurs;Testfach;T1;s1;Testperson1;Vorname1;2010-01-01;Sek II;GK;Q3/Q4;${flag};T1;nv1:0`,
    'bio;Synthetischer Kurs;Testfach;T1;s2;Beispiel;Ben;2010-01-01;Sek II;GK;Q3/Q4;Nein;T1;nv1:0'
  ].join('\n') });
  await h.select(file('Nein'));
  assert.equal(h.saves(), 0, 'ohne Bestätigung darf auch die Neuanmeldung nicht gespeichert werden');
  const preview = h.app.document.body.children.at(-1).textContent;
  for (const text of ['Synthetischer Kurs', 'Testperson1', 'Vorname1', 'Ja → Nein', 'schriftlich']) {
    assert.ok(preview.includes(text), text);
  }
  await h.button('Abbrechen').dispatch('click');
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  const afterCancel = grade(await h.state());
  assert.equal(afterCancel, 10);
  await h.select(file('Nein'));
  await h.button('Änderungen übernehmen').dispatch('click');
  assert.equal(h.saves(), 1);
  assert.match(h.alerts.at(-1), /Geänderte Q4-Kennzeichen: 1/);
  const { storage, password, lockManager } = h.app;
  await h.app.Storage.lockSession();
  const reader = loadModules({ storage, password, lockManager });
  await reader.sessionCoordinator.acquire();
  const reloaded = await reader.Storage.loadState();
  await reader.Storage.lockSession();
  const after = grade(reloaded);
  assert.ok(Math.abs(after - 14) < 1e-10);
  assert.equal(reloaded.assessments.find(item => item.id === writtenId).scores[student.id].valueRaw, '2');
  const reverse = await harness(reloaded);
  await reverse.select(file('Ja'));
  assert.equal(reverse.saves(), 0);
  await reverse.button('Änderungen übernehmen').dispatch('click');
  assert.equal(grade(await reverse.state()), 10);
});

test('B1: a transferred CSV and the original roster update the same people in another installation', async () => {
  const roster = { name: 'stammliste.csv', text: [
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag',
    'a;Bio;Bio;8a;extern-a;Muster;Mia;', 'b;Bio;Bio;8b;extern-b;Muster;Mia;'
  ].join('\n') };
  const source = await harness();
  await source.select(roster);
  findByAttribute(source.app.root, 'id', 'transfer-course-select').value = '__all__';
  await source.button('CSV für Import exportieren').dispatch('click');
  assert.equal(source.csvBlobs.length, 1, source.alerts.join('\n'));

  const target = await harness();
  await target.select({ name: 'transfer.csv', text: await source.csvBlobs[0].text() });
  const before = await target.state();
  assert.equal(before.students.filter(student => student.lastName === 'Muster').length, 2);
  await target.select(roster);
  const after = await target.state();
  assert.equal(after.students.length, before.students.length);
  assert.deepEqual(after.courses.map(course => course.enrollments), before.courses.map(course => course.enrollments));
});

test('R07 – CSV von A nach B, Sicherung zurück nach A', async () => {
  const modules = loadModules();
  const ctx = buildCourseState(modules, { schemaMode: 'uppersec', studentCount: 1 });
  ctx.course.upperSecContext = { courseType: 'basic', qualificationYear: 'q3-q4' };
  const a = await harness(ctx.state);
  findByAttribute(a.app.root, 'id', 'transfer-course-select').value = '__all__';
  await a.button('CSV für Import exportieren').dispatch('click');
  const file = { name: 'transfer.csv', text: await a.csvBlobs[0].text() };
  const b = await harness();
  await b.select(file);
  const backup = await b.state();
  assert.equal(backup.courses[0].importKey, ctx.course.id);
  assert.notEqual(backup.courses[0].id, ctx.course.id);
  const exam = backup.assessments[0];
  setScore(modules, exam, backup.courses[0].enrollments[0].studentId, '13');
  const { state, summary } = modules.ImportMerge.mergeImportedStateIntoCurrent(await a.state(), backup);
  assert.equal(summary.coursesAdded, 0);
  assert.equal(state.courses.length, 1);
  const imported = state.assessments.find(item => item.id === exam.id);
  assert.equal(imported.courseId, ctx.course.id);
  assert.equal(imported.scores[ctx.students[0].id].valueRaw, '13');

  const replay = await harness(state);
  await replay.select(file);
  assert.equal(replay.saves(), 1, replay.alerts.join('\n'));
  const after = await replay.state();
  assert.equal(after.courses.length, 1);
  assert.equal(after.courses[0].enrollments.length, 1);
  assert.equal(after.courses[0].enrollments[0].studentId, ctx.students[0].id);
});

test('B3: reimported CSV course cannot overwrite an archive identity by archiving, rollover or restoration', async () => {
  const h = await harness();
  const { app } = h;
  const go = label => h.button(label).dispatch('click');
  const file = { name: 'course.csv', text: VALID };
  const startArchive = async () => {
    await app.root.querySelectorAll('[data-role="edit"]')[0].dispatch('click');
    const completion = go('Kurs archivieren');
    const overlay = app.document.body.children.at(-1);
    await findByText(overlay, 'Kurs archivieren').dispatch('click');
    return { overlay, completion };
  };
  await h.select(file);
  await go('Kurse');
  const first = await startArchive();
  await first.completion;
  await go('Import / Export');
  await h.select(file);
  const base = await h.state();
  assert.equal(base.courses.length, 2);
  assert.equal(base.courses[0].importKey, base.courses[1].importKey);
  const bytes = app.storage.getItem('notenverwaltung_v1_state_enc');
  await go('Kurse');
  const other = await startArchive();
  assert.match(other.overlay.textContent, /Kurskennung.*CSV-ABNAHME/i);
  assert.equal(app.storage.getItem('notenverwaltung_v1_state_enc'), bytes);
  await findByText(other.overlay, 'Abbrechen').dispatch('click');
  await other.completion;
  app.sandbox.window.confirm = () => true;
  await go('Wiederherstellen');
  assert.match(h.alerts.at(-1), /Kurskennung.*CSV-ABNAHME/i);
  assert.equal(app.storage.getItem('notenverwaltung_v1_state_enc'), bytes);
  await go('Schuljahreswechsel');
  const applying = go('Vorschau bestätigen und durchführen');
  const metadata = app.document.body.children.at(-1);
  await findByText(metadata, 'Angaben übernehmen').dispatch('click');
  assert.match(metadata.textContent, /Kurskennung.*CSV-ABNAHME/i);
  assert.equal(app.storage.getItem('notenverwaltung_v1_state_enc'), bytes);
  await findByText(metadata, 'Abbrechen').dispatch('click');
  await applying;
});

test('the real CSV template download uses the protected fourteen-column format', async () => {
  const h = await harness();
  const download = h.button('CSV-Vorlage herunterladen');
  assert.ok(download);
  assert.equal(download._listeners('click').length, 1);

  await download.dispatch('click');

  assert.equal(h.csvBlobs.length, 1, JSON.stringify({ alerts: h.alerts }));
  const lines = (await h.csvBlobs[0].text()).replace(/^\uFEFF/, '').split('\n');
  assert.equal(
    lines[0],
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag;Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich;Stammklasse;CSV-Schutz'
  );
  assert.equal(lines.length, 21);
  assert.ok(lines.slice(1).every(line => line === ';;;;;;;;;;;;;nv1:0'));
  assert.deepEqual(h.revokedUrls, ['blob:csv-transfer-test']);
});

test('CSV file read errors explain failure, preserve stored data and allow retry of the same file', async () => {
  const h = await harness();
  await h.select({ name: 'test.csv', error: new Error('Synthetischer Lesefehler') });
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  assert.equal(h.saves(), 0);
  assert.deepEqual(h.alerts, ['CSV-Datei konnte nicht gelesen werden. Der bisherige Datenbestand bleibt erhalten. Bitte wählen Sie die Datei erneut aus.']);
  assert.equal(h.input.value, '');
  await h.select({ name: 'test.csv', text: VALID });
  assert.equal(h.textReads(), 0);
  assert.equal(h.saves(), 1);
  assert.deepEqual(Array.from((await h.state()).students, item => item.lastName).sort(), ['Bestand', 'Müller']);
  assert.equal(h.alerts.filter(item => /CSV-Import abgeschlossen/.test(item)).length, 1);
});

function windows1252CsvWithUmlaut() {
  const before = new TextEncoder().encode(
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag\n' +
    'bio-9;Biologie 9;Biologie;9a;S1;M'
  );
  const after = new TextEncoder().encode('ller;Mia;2010-04-03');
  return Uint8Array.from([...before, 0xfc, ...after]);
}

test('invalid UTF-8 offers an explicit Windows-1252 preview and saves only after apply', async () => {
  const h = await harness();
  await h.select({ name: 'windows.csv', bytes: windows1252CsvWithUmlaut() });

  assert.equal(h.reads(), 1);
  assert.equal(h.saves(), 0, 'strict UTF-8 failure must not prepare or save an import');
  assert.equal(h.alerts.some(item => /CSV-Import abgeschlossen/.test(item)), false);
  const retry = h.button('Als Windows-1252 erneut lesen');
  assert.ok(retry, 'the existing import card must offer the explicit retry');

  await retry.dispatch('click');
  await h.settle();

  assert.equal(h.reads(), 1, 'retry must decode the already read byte sequence');
  assert.equal(h.saves(), 0, 'the decoded retry must remain a preview until explicitly applied');
  const preview = findByAttribute(h.app.root, 'id', 'csv-import-decode-preview');
  assert.match(preview.textContent, /Müller/);
  const apply = h.button('CSV-Vorschau übernehmen');
  assert.ok(apply);
  await apply.dispatch('click');
  await h.settle();

  assert.equal(h.saves(), 1);
  assert.deepEqual(Array.from((await h.state()).students, item => item.lastName).sort(), ['Bestand', 'Müller']);
});

test('cancelling a decode retry discards pending bytes and cannot create a later preview', async () => {
  const h = await harness();
  await h.select({ name: 'windows.csv', bytes: windows1252CsvWithUmlaut() });
  const retry = h.button('Als Windows-1252 erneut lesen');
  assert.ok(retry);
  await retry.dispatch('click');
  const cancel = h.button('Abbrechen');
  const apply = h.button('CSV-Vorschau übernehmen');
  assert.ok(cancel);
  assert.ok(apply);
  assert.match(findByAttribute(h.app.root, 'id', 'csv-import-decode-preview').textContent, /Müller/);

  await cancel.dispatch('click');
  assert.equal(retry.parentNode.parentNode.style.display, 'none');
  assert.equal(findByAttribute(h.app.root, 'id', 'csv-import-decode-preview').textContent, '');
  await apply.dispatch('click');
  await h.settle();

  assert.equal(h.reads(), 1);
  assert.equal(h.saves(), 0);
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  assert.equal(h.alerts.some(item => /CSV-Import abgeschlossen/.test(item)), false);
});

test('legacy formula apostrophes remain data and the successful summary explains the ambiguity', async () => {
  const h = await harness();
  const legacy = [
    'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag',
    "musik-9;Musik 9;Musik;9a;S1;'=Chor;Mia;2010-04-03"
  ].join('\n');

  await h.select({ name: 'legacy.csv', text: legacy });

  assert.equal(h.saves(), 1);
  assert.ok((await h.state()).students.some(student => student.lastName === "'=Chor"));
  assert.match(
    h.alerts.find(item => /CSV-Import abgeschlossen/.test(item)) || '',
    /Führende Apostrophe.*beibehalten.*ohne CSV-Schutz/i
  );
});

test('closing a CSV warning through the rendered file handler preserves the encrypted original', async () => {
  const h = await harness();
  await h.select({ name: 'warnung.csv', text: WARNING });
  assert.equal(h.saves(), 0);
  const close = h.button('Schließen');
  assert.ok(close);
  await close.dispatch('click');
  await h.settle();
  assert.equal(h.saves(), 0);
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  assert.ok(h.alerts.some(item => /Import abgebrochen/.test(item)));
  assert.equal(h.alerts.some(item => /CSV-Import abgeschlossen/.test(item)), false);
});

test('skipping CSV warning rows commits only valid additions through real encrypted storage', async () => {
  const h = await harness();
  await h.select({ name: 'warnung.csv', text: WARNING });
  const skip = h.button('Fehlerhafte Zeilen überspringen');
  assert.ok(skip);
  await skip.dispatch('click');
  await h.settle();
  const state = await h.state();
  assert.equal(h.saves(), 1);
  assert.deepEqual(Array.from(state.students, item => item.lastName).sort(), ['Bestand', 'Müller']);
  assert.equal(state.courses.length, 1);
  assert.equal(state.courses[0].enrollments.length, 1);
});

test('fatal contradictory student identity from a CSV file leaves the entire original unchanged', async () => {
  const h = await harness();
  await h.select({ name: 'konflikt.csv', text: fixture('conflict') });
  assert.equal(h.saves(), 0);
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  assert.ok(h.button('Schließen'), 'fatal conflict must show its actual dialog');
  assert.equal(h.button('Trotz Fehler übernehmen'), null);
  assert.equal(h.alerts.some(item => /CSV-Import abgeschlossen/.test(item)), false);
});

test('cancelled file selection and unsupported Excel file never read or change stored data', async () => {
  const h = await harness();
  await h.select(null);
  assert.deepEqual(h.alerts, []);
  await h.select({ name: 'test.xlsx', text: VALID });
  assert.equal(h.reads(), 0);
  assert.equal(h.saves(), 0);
  assert.equal(JSON.stringify(await h.state()), h.snapshot);
  assert.equal(h.input.value, '');
  assert.ok(h.alerts.some(item => /CSV-Datei/.test(item)));
});
