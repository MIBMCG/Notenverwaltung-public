'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load.js');
const { loadCsvImporter } = require('./harness/csv-transfer.js');
const { createCsvDocumentStub, collectCsvElementText } = require('./harness/csv-document.js');

const HEADER_8 = 'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag';
const clone = value => JSON.parse(JSON.stringify(value));

function button(element, label) {
  if (!element) return null;
  if (element.tagName === 'BUTTON' && element.textContent.includes(label)) return element;
  for (const child of element.children || []) {
    const found = button(child, label);
    if (found) return found;
  }
  return null;
}

function setup(base) {
  const modules = loadModules();
  const document = createCsvDocumentStub();
  modules.sandbox.document = document;
  const alerts = [];
  const saved = [];
  modules.sandbox.window.alert = text => alerts.push(String(text));
  modules.Storage.saveState = async candidate => saved.push(clone(candidate));
  const importer = loadCsvImporter(modules, base || modules.DomainModel.createEmptyState());
  return { modules, document, alerts, saved, importer };
}

test('all warned records skipped leaves published state untouched and does not save', async () => {
  const h = setup();
  const before = clone(h.importer.getState());
  h.importer.importCsvText([HEADER_8, 'bio;Biologie;Biologie;9a;student-1;Muster;;2010-04-03'].join('\n'));
  assert.ok(button(h.document.body, 'Fehlerhafte Zeilen überspringen'));

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();

  assert.deepEqual(h.saved, []);
  assert.deepEqual(clone(h.importer.getState()), before);
  assert.ok(h.alerts.some(message => message.includes('Keine gültigen Zeilen übernommen')));
});

function setupQ4() {
  const h = setup();
  const domain = h.modules.DomainModel;
  const base = h.importer.getState();
  const student = domain.createStudent({ id: 's1', lastName: 'Muster', firstName: 'Mia', birthDate: '2008-04-03' });
  const course = domain.createCourse({ id: 'c1', name: 'Biologie GK', subject: 'Biologie', schemaMode: domain.SCHEMA_MODES.UPPERSEC,
    upperSecContext: { courseType: domain.UPPERSEC_COURSE_TYPES.BASIC, qualificationYear: domain.QUALIFICATION_YEARS.Q3_Q4 } });
  course.importKey = 'bio-q4';
  domain.addStudentToState(base, student);
  domain.addCourseToState(base, course);
  domain.enrollStudentInCourse(base, 'c1', 's1');
  domain.setWrittenExamSubjectQ4(base, 'c1', 's1', false);
  const header = `${HEADER_8};Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich`;
  const existing = 'bio-q4;Biologie GK;Biologie;;s1;Muster;Mia;2008-04-03;Sek II;GK;Q3/Q4;Ja';
  const added = 'bio-q4;Biologie GK;Biologie;;external-s2;Beispiel;Ben;2008-05-04;Sek II;GK;Q3/Q4;Nein';
  return { h, header, existing, added };
}

test('C1 – Q4-Vorschau unterscheidet Gleichnamige im ganzen Kurs auch bei nur einer Änderung', () => {
  for (const external of [false, true]) {
    const { h, header, existing } = setupQ4();
    const state = h.importer.getState();
    const domain = h.modules.DomainModel;
    const second = domain.createStudent({ ...state.students[0], id: 's2' });
    domain.addStudentToState(state, second);
    domain.enrollStudentInCourse(state, 'c1', second.id);
    if (external) {
      state.students[0].importKey = 'Kennung-A';
      second.importKey = 'Kennung-B';
    }
    h.importer.importCsvText([header, existing.replace(';s1;', external ? ';Kennung-A;' : ';s1;')].join('\n'));
    const text = collectCsvElementText(h.document.body);
    assert.match(text, external ? /Kennung-A/ : /\bs1\b/);
    assert.doesNotMatch(text, /Kennung-B|\bs2\b/);
    assert.match(text, /Nein → Ja/);
  }
});

test('C1 – Q4-Vorschau trennt die vorgesehene Klausur von der Kursgewichtung', () => {
  const { h, header, existing } = setupQ4();
  const state = h.importer.getState();
  state.settings.categories.find(item => item.name === 'Schriftlich').active = false;
  h.importer.importCsvText([header, existing].join('\n'));
  const text = collectCsvElementText(h.document.body);
  assert.match(text, /in Q4 vorgesehen/i);
  assert.match(text, /Kursgewichtung/);
  assert.doesNotMatch(text, /zählen in Q4 mit/);
});

test('R04 – bestehendes Q4-Kennzeichen bleibt nach Überspringen der betroffenen Zeile unverändert', async () => {
  const { h, header, existing, added } = setupQ4();
  const csv = [header, existing.replace(';Mia;', ';;'), added].join('\n');
  const prepare = h.modules.sandbox.__csvImportOrchestrator.prepareCsvImport;
  assert.equal(prepare(csv, h.importer.getState()).writtenExamChanges.length, 1);
  const appliedChanges = prepare(csv, h.importer.getState(), { excludeStartLines: [2] }).writtenExamChanges;
  assert.equal(appliedChanges.length, 0);
  h.importer.importCsvText(csv);
  assert.ok(button(h.document.body, 'Fehlerhafte Zeilen überspringen'));

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();

  assert.equal(h.saved.length, 1);
  assert.equal(h.importer.getState().courses[0].enrollments[0].writtenExamSubjectQ4, false);
  assert.equal(h.importer.getState().courses[0].enrollments.length, 2);
  assert.ok(h.alerts.some(message => /übersprungen \(1\)/.test(message)));
  assert.match(h.alerts.at(-1), /Geänderte Q4-Kennzeichen: 0/);
});

test('R04 – bestehendes Q4-Kennzeichen braucht nach beiden Warnentscheidungen eine Bestätigung', async () => {
  for (const skip of [true, false]) {
    const { h, header, existing, added } = setupQ4();
    const rows = skip ? [existing, added.replace(';Ben;', ';;')] : [existing.replace(';Mia;', ';;'), added];
    h.importer.importCsvText([header, ...rows].join('\n'));
    await button(h.document.body, skip ? 'Fehlerhafte Zeilen überspringen' : 'Trotz Fehler übernehmen').click();
    assert.equal(h.saved.length, 0);
    assert.match(collectCsvElementText(h.document.body), /Nein → Ja/);
    await button(h.document.body, 'Änderungen übernehmen').click();
    assert.equal(h.saved.length, 1);
    assert.equal(h.saved[0].courses[0].enrollments[0].writtenExamSubjectQ4, true);
    assert.equal(h.saved[0].students.length, skip ? 1 : 2);
    assert.match(h.alerts.at(-1), skip ? /übersprungen \(1\)/ : /übernommen \(1\)/);
    assert.match(h.alerts.at(-1), /Geänderte Q4-Kennzeichen: 1/);
  }
});

test('R04 – bestehendes Q4-Kennzeichen benötigt nach einer Bestandsänderung eine neue Entscheidung', async () => {
  for (const flagChanged of [false, true]) {
    const { h, header, existing, added } = setupQ4();
    h.importer.importCsvText([header, existing, added].join('\n'));
    const old = button(h.document.body, 'Änderungen übernehmen');
    assert.ok(old);
    const pending = h.importer.commitOtherChange(candidate => {
      candidate.settings.schoolProfile.name = 'Neuer Stand';
      if (flagChanged) h.modules.DomainModel.setWrittenExamSubjectQ4(candidate, 'c1', 's1', true);
    });
    await Promise.all([pending, old.click()]);
    assert.equal(h.saved.length, 1);
    const fresh = button(h.document.body, flagChanged ? 'CSV-Vorschau übernehmen' : 'Änderungen übernehmen');
    assert.ok(fresh);
    assert.notEqual(fresh, old);
    await fresh.click();
    assert.equal(h.saved.length, 2);
    assert.equal(h.saved[1].settings.schoolProfile.name, 'Neuer Stand');
    assert.match(h.alerts.at(-1), flagChanged ? /Geänderte Q4-Kennzeichen: 0/ : /Geänderte Q4-Kennzeichen: 1/);
  }
});

test('R04 – bestehendes Q4-Kennzeichen wird nach Überspringen und Namensänderung erneut vorgelegt', async () => {
  const { h, header, existing, added } = setupQ4();
  h.importer.importCsvText([header, existing, added.replace(';Ben;', ';;')].join('\n'));
  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();
  const old = button(h.document.body, 'Änderungen übernehmen');
  h.importer.getState().courses[0].name = 'Umbenannter Kurs';
  await old.click();
  assert.equal(h.saved.length, 0);
  assert.match(collectCsvElementText(h.document.body), /Umbenannter Kurs/);
  assert.equal(button(h.document.body, 'Fehlerhafte Zeilen überspringen'), null);
  const fresh = button(h.document.body, 'Änderungen übernehmen');
  assert.notEqual(fresh, old);
  await fresh.click();
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].students.length, 1);
  assert.match(h.alerts.at(-1), /übersprungen \(1\)/);
});

test('R04 – bestehendes Q4-Kennzeichen bleibt bei Speicherfehler und Sitzungssperre unverändert', async () => {
  const { h, header, existing } = setupQ4();
  const before = clone(h.importer.getState());
  h.importer.importCsvText([header, existing].join('\n'));
  const apply = button(h.document.body, 'Änderungen übernehmen');
  assert.ok(apply);
  const save = h.modules.Storage.saveState;
  h.modules.Storage.saveState = async () => { throw new Error('Testfehler'); };
  await apply.click();
  assert.deepEqual(clone(h.importer.getState()), before);
  assert.match(h.alerts.at(-1), /nicht gespeichert/);
  h.modules.Storage.saveState = save;
  h.importer.invalidateStateEpoch();
  await apply.click();
  assert.equal(h.saved.length, 0);
  assert.equal(button(h.document.body, 'Änderungen übernehmen'), null);
  assert.deepEqual(clone(h.importer.getState()), before);
});

test('a different published state invalidates both warning choices and opens a fresh warning preview', async () => {
  for (const label of ['Fehlerhafte Zeilen überspringen', 'Trotz Fehler übernehmen']) {
    const h = setup();
    h.importer.importCsvText([HEADER_8, 'bio;Biologie;Biologie;9a;student-1;Muster;;2010-04-03'].join('\n'));
    const oldButton = button(h.document.body, label);
    assert.ok(oldButton);
    await h.importer.commitOtherChange(candidate => { candidate.settings.schoolProfile.name = 'Neuer Bestand'; });
    assert.equal(h.saved.length, 1);

    await oldButton.click();

    assert.equal(h.saved.length, 1, `${label} must not save against stale consent`);
    assert.equal(h.importer.getState().settings.schoolProfile.name, 'Neuer Bestand');
    assert.ok(button(h.document.body, label), 'current state needs a new choice');
    assert.notEqual(button(h.document.body, label), oldButton);
  }
});

test('an in-place debug save cannot reuse an older CSV warning decision', async () => {
  const h = setup();
  h.importer.importCsvText([HEADER_8, 'bio;Biologie;Biologie;9a;student-1;Muster;;2010-04-03'].join('\n'));
  const oldSkip = button(h.document.body, 'Fehlerhafte Zeilen überspringen');
  h.importer.getState().settings.schoolProfile.name = 'Debugänderung';
  await h.modules.Storage.saveState(h.importer.getState());
  assert.equal(h.saved.length, 1);

  await oldSkip.click();

  assert.equal(h.saved.length, 1);
  assert.equal(h.importer.getState().settings.schoolProfile.name, 'Debugänderung');
  const renewedSkip = button(h.document.body, 'Fehlerhafte Zeilen überspringen');
  assert.ok(renewedSkip);
  assert.notEqual(renewedSkip, oldSkip);
  assert.equal(h.alerts.some(message => message.includes('Keine gültigen Zeilen übernommen')), false);
});

test('a stale warning that became clean still requires a new explicit choice', async () => {
  const h = setup();
  const csv = [HEADER_8, 'bio;;Biologie;9a;student-1;Muster;Mia;2010-04-03'].join('\n');
  h.importer.importCsvText(csv);
  const oldAccept = button(h.document.body, 'Trotz Fehler übernehmen');
  assert.ok(oldAccept);
  await h.importer.commitOtherChange(candidate => {
    const course = h.modules.DomainModel.createCourse({ id: 'bio-course', name: 'Biologie', subject: 'Biologie' });
    course.importKey = 'bio';
    h.modules.DomainModel.addCourseToState(candidate, course);
  });
  assert.equal(h.saved.length, 1);

  await oldAccept.click();

  assert.equal(h.saved.length, 1);
  assert.ok(button(h.document.body, 'CSV-Vorschau übernehmen'));
  assert.equal(h.importer.getState().students.length, 0);

  await button(h.document.body, 'CSV-Vorschau übernehmen').click();
  assert.equal(h.saved.length, 2);
  assert.equal(h.importer.getState().students.length, 1);
});

test('a stale warning that became fatal cannot save and displays the new fatal preview', async () => {
  const h = setup();
  const csv = [HEADER_8, 'bio;;Biologie;9a;student-1;Muster;Mia;2010-04-03'].join('\n');
  h.importer.importCsvText(csv);
  const oldAccept = button(h.document.body, 'Trotz Fehler übernehmen');
  await h.importer.commitOtherChange(candidate => {
    const course = h.modules.DomainModel.createCourse({ id: 'bio-course', name: 'Mathematik', subject: 'Mathematik' });
    course.importKey = 'bio';
    h.modules.DomainModel.addCourseToState(candidate, course);
  });

  await oldAccept.click();

  assert.equal(h.saved.length, 1);
  assert.match(collectCsvElementText(h.document.body), /fatale Fehler|fatal/i);
  assert.equal(h.importer.getState().students.length, 0);
});

test('Skip reveals a new warning in a retained record and requires another decision', async () => {
  const h = setup();
  const csv = [
    HEADER_8,
    'bio;Biologie;Biologie;9a;student-1;Muster;;2010-04-03',
    'bio;;Biologie;9a;student-1;Muster;Mia;2010-04-03'
  ].join('\n');
  h.importer.importCsvText(csv);
  assert.ok(button(h.document.body, 'Fehlerhafte Zeilen überspringen'));

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();

  assert.equal(h.saved.length, 0);
  assert.equal(h.importer.getState().courses.length, 0);
  assert.match(collectCsvElementText(h.document.body), /Zeile 3:/);
  assert.ok(button(h.document.body, 'Fehlerhafte Zeilen überspringen'));

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();
  assert.equal(h.saved.length, 0);
  assert.equal(h.importer.getState().courses.length, 0);
  assert.ok(h.alerts.some(message => message.includes('Keine gültigen Zeilen übernommen')));
});

test('a queued state change preserves earlier excluded records in either renewed decision', async () => {
  const csv = [
    HEADER_8,
    'bio;Biologie;Biologie;9a;student-1;Muster;;2010-04-03',
    'bio;;Biologie;9a;student-1;Muster;Mia;2010-04-03'
  ].join('\n');
  for (const secondChoice of ['Fehlerhafte Zeilen überspringen', 'Trotz Fehler übernehmen']) {
    const h = setup();
    h.importer.importCsvText(csv);
    await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();
    assert.match(collectCsvElementText(h.document.body), /Zeile 3:/);
    assert.doesNotMatch(collectCsvElementText(h.document.body), /Zeile 2:/);
    const oldChoice = button(h.document.body, secondChoice);
    assert.ok(oldChoice);

    await h.importer.commitOtherChange(candidate => { candidate.settings.schoolProfile.name = 'Nach der ersten Entscheidung'; });
    assert.equal(h.saved.length, 1);
    await oldChoice.click();

    const freshText = collectCsvElementText(h.document.body);
    assert.equal(h.saved.length, 1, `${secondChoice} cannot commit with stale consent`);
    assert.match(freshText, /Zeile 3:/);
    assert.doesNotMatch(freshText, /Zeile 2:/);
    assert.notEqual(button(h.document.body, secondChoice), oldChoice);
    assert.equal(h.importer.getState().students.length, 0);

    await button(h.document.body, 'Trotz Fehler übernehmen').click();
    assert.equal(h.saved.length, 2);
    assert.equal(h.importer.getState().courses.length, 0, 'the earlier excluded course record stays excluded');
  }
});

test('multiple warnings on one physical record count as one skipped line', async () => {
  const h = setup();
  const csv = [
    HEADER_8,
    'bio;Biologie;Biologie;9a;student-1;Muster;Mia;2010-04-03',
    ';;;;student-1;Muster;;2010-04-03'
  ].join('\n');
  h.importer.importCsvText(csv);
  assert.match(collectCsvElementText(h.document.body), /Fehlzeilen \(2\)/);

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();

  assert.equal(h.saved.length, 1);
  assert.equal(h.importer.getState().courses.length, 1);
  assert.ok(h.alerts.some(message => /übersprungen \(1\)/.test(message)));
});

test('Skip summary omits a legacy apostrophe hint from an excluded record', async () => {
  const h = setup();
  const csv = [
    HEADER_8,
    "bio;Biologie;Biologie;9a;student-1;'=Muster;;2010-04-03",
    'chem;Chemie;Chemie;9a;student-2;Beispiel;Ben;2010-05-04'
  ].join('\n');
  h.importer.importCsvText(csv);

  await button(h.document.body, 'Fehlerhafte Zeilen überspringen').click();

  const summary = h.alerts.find(message => message.includes('CSV-Import abgeschlossen'));
  assert.ok(summary);
  assert.doesNotMatch(summary, /Führende Apostrophe/);
  assert.equal(h.importer.getState().students.length, 1);
  assert.equal(h.importer.getState().students[0].lastName, 'Beispiel');
});
