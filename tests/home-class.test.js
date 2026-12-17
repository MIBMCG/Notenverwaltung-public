'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModules } = require('./harness/load');
const { loadDashboardUi, findByAttribute, findByText } = require('./harness/dashboard-app');

function fixture(options) {
  const { DomainModel: domain } = loadModules(options);
  const state = domain.createEmptyState();
  state.settings.halfYearSettings.seckI.schoolYearStartYear = 2025;
  const students = ['Ada', 'Emmy', 'Ida'].map(name =>
    domain.createStudent({ id: name, firstName: name, lastName: 'Demo', homeClass: '7n' }));
  students.forEach(student => domain.addStudentToState(state, student));
  function course(id, year, participants, homeClass) {
    const item = domain.createCourse({ id, name: 'Bio ' + id, schoolYearStartYear: year, classLabel: 'Mischkurs' });
    domain.addCourseToState(state, item);
    participants.forEach(s => domain.enrollStudentInCourse(state, id, s.id, null, homeClass));
    const mark = domain.createAssessment({ id: 'm-' + id, title: 'Test ' + id,
      categoryId: state.settings.categories[0].id, term: year + '-H1', courseId: id });
    for (const student of participants) mark.scores[student.id] = domain.createScoreEntry({ valueRaw: '2' });
    domain.addAssessmentToState(state, mark);
    return item;
  }
  const archive = course('alt', 2025, students, '7n');
  domain.archiveCourse(state, archive.id, 'school-year-change');
  state.settings.halfYearSettings.seckI.schoolYearStartYear = 2026;
  const current = course('neu', 2026, students.slice(0, 2), '7n');
  return { domain, state, archive, current, students, course };
}

test('Sammelkorrektur schützt Archiv, Ausnahmen und abweichende Einschreibungen', () => {
  const { domain, state, archive, current, students, course } = fixture();
  const mixed = course('andere', 2026, students.slice(0, 1), '8b');
  const former = course('reaktiviert', 2025, students.slice(0, 1), '7n');
  const before = JSON.stringify([archive, state.assessments, former]);
  domain.correctHomeClasses(state, '7n', '8n', ['Ada']);
  assert.deepEqual(students.map(s => s.homeClass), ['8n', '7n', '7n']);
  assert.deepEqual(Array.from(current.enrollments, e => e.homeClassAtEnrollment), ['8n', '7n']);
  assert.equal(mixed.enrollments[0].homeClassAtEnrollment, '8b');
  assert.equal(JSON.stringify([archive, state.assessments, former]), before);
  assert.throws(() => domain.correctHomeClasses(state, '7n', '9n', ['Emmy', 'Ada']), /geändert/);
  assert.equal(students[1].homeClass, '7n');
  assert.throws(() => domain.correctHomeClasses(state, '7n', '8n', ['Ida']), /geändert/);
});

test('Ohne Berichtskurse erscheinen Stammdaten nur im aktuellen Schuljahr oder ohne Zeitfilter', () => {
  const { domain, state } = fixture();
  const student = domain.createStudent({ id: 'ohne', homeClass: '8n' });
  const label = term => domain.reportHomeClass(state, student, [], term);
  assert.equal(label('2025-H1'), '–');
  assert.equal(label('2026-H2'), '8n');
  assert.equal(label('2027-H1'), '–');
  assert.equal(label(null), '8n');
});

test('Ein künftiger Kurs berechtigt weder zur Versetzung noch zur Sammelkorrektur', () => {
  const { domain, state, students, course } = fixture();
  const future = course('geplant', 2027, students, '7n');
  assert.equal(domain.homeClassRoster(state).has('Ida'), false);
  assert.throws(() => domain.correctHomeClasses(state, '7n', '8n', ['Ida']), /geändert/);
  domain.correctHomeClasses(state, '7n', '8n', ['Ada']);
  assert.equal(future.enrollments[0].homeClassAtEnrollment, '7n');
});

test('Künftige Berichte verwenden nur die persönliche Einschreibung, auch nach dem Wiederöffnen', () => {
  const { domain, state, students, course } = fixture();
  const future = course('geplant', 2027, students, '9b');
  future.enrollments[1].homeClassAtEnrollment = null;
  const reopened = domain.ensureStateShape(JSON.parse(JSON.stringify(state)));
  const next = domain.findCourseById(reopened, future.id);
  assert.equal(domain.reportHomeClass(reopened, reopened.students[0], [next], '2027-H1'), '9b');
  assert.equal(domain.reportHomeClass(reopened, reopened.students[1], [next], '2027-H1'), '–');
});

test('Kurse ohne eigenes Schuljahr übernehmen weiterhin die aktuelle Stammklasse', () => {
  for (const year of [null, 0]) {
    const { domain, state, current } = fixture();
    current.schoolYearStartYear = year;
    current.enrollments[0].homeClassAtEnrollment = null;
    const reopened = domain.ensureStateShape(JSON.parse(JSON.stringify(state)));
    const course = domain.findCourseById(reopened, current.id);
    assert.equal(course.enrollments[0].homeClassAtEnrollment, '7n');
    domain.correctHomeClasses(reopened, '7n', '8n', ['Ada']);
    assert.equal(course.enrollments[0].homeClassAtEnrollment, '8n');
  }
});

class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [2026, 11, 17, 12])); }
}

test('Undatierter CSV-Kurs nutzt trotz altem Startjahr das heutige Schuljahr und schützt das Archiv', () => {
  const { domain, state, current, archive, students } = fixture({ dateImpl: FixedDate });
  state.settings.halfYearSettings.seckI.schoolYearStartYear = 2025;
  const label = (courses, term) => domain.reportHomeClass(state, students[0], courses, term);
  current.schoolYearStartYear = null;
  domain.correctHomeClasses(state, '7n', '8n', ['Ada']);
  for (const year of [null, 0]) {
    current.schoolYearStartYear = year;
    assert.equal(label([current], '2026-H1'), '8n');
    assert.equal(label([current], '2025-H1'), '–');
    assert.equal(label([current, archive], '2025-H1'), '7n');
    assert.equal(label([current, archive], '2026-H1'), '8n');
    assert.equal(label([current, archive], null), '8n (2026/27) · 7n (2025/26)');
    assert.equal(current.schoolYearStartYear, year);
  }
  current.schoolYearStartYear = 2026;
  current.enrollments[0].homeClassAtEnrollment = '9b';
  assert.equal(label([current], '2026-H1'), '9b');
});

test('CSV-Kurs behält beim Archivieren und Wiederöffnen das belegte Klassenjahr unabhängig von der Kurskennung', () => {
  const { domain, state, current } = fixture({ dateImpl: FixedDate });
  state.settings.halfYearSettings.seckI.schoolYearStartYear = 2025;
  current.schoolYearStartYear = null;
  domain.correctHomeClasses(state, '7n', '8n', ['Ada']);
  function classes(data) {
    const courses = domain.listStudentReportCourses(data, 'Ada');
    return ['2025-H1', '2026-H1', null].map(term => domain.reportHomeClass(data, data.students[0], courses, term));
  }
  const expected = ['7n', '8n', '8n (2026/27) · 7n (2025/26)'];
  assert.deepEqual(classes(state), expected);
  domain.archiveCourse(state, current.id);
  assert.equal(current.schoolYearStartYear, 2025);
  assert.deepEqual(classes(state), expected);
  state.students[0].homeClass = '9n';
  const reopened = domain.ensureStateShape(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(classes(reopened), expected);
  assert.equal(domain.restoreCourse(reopened, current.id), true);
  assert.deepEqual(classes(reopened), expected);
  assert.equal(domain.homeClassRoster(reopened).has('Ada'), false);
  assert.equal(domain.archiveCourse(reopened, current.id), true);
  assert.deepEqual(classes(reopened), expected);
  assert.deepEqual(classes(domain.ensureStateShape(JSON.parse(JSON.stringify(reopened)))), expected);
});

test('Bericht verwendet historische Einschreibung, unterscheidet Jahre und rät bei Konflikten keine Klasse', () => {
  const { domain, state, archive, students, course } = fixture();
  students[0].homeClass = '8n';
  const label = term => domain.reportHomeClass(state, students[0],
    domain.listStudentReportCourses(state, 'Ada'), term);
  assert.equal(label('2025-H1'), '7n');
  assert.equal(label('2026-H1'), '8n');
  assert.match(label(null), /8n \(2026\/27\).*7n \(2025\/26\)/);
  archive.enrollments[0].homeClassAtEnrollment = '9x';
  assert.equal(label('2025-H2'), '7n');
  const other = course('konflikt', 2025, [students[0]], '7b');
  domain.archiveCourse(state, other.id);
  assert.equal(label('2025-H1'), '–');
});

test('Beim Wiederöffnen wird keine fehlende historische Klasse aus heutigen Stammdaten erfunden', () => {
  const { domain, state, archive, students } = fixture();
  students[0].homeClass = '8n';
  archive.enrollments[0].homeClassAtEnrollment = null;
  archive.archiveSnapshot.enrollments[0].homeClassAtEnrollment = null;
  const reopened = domain.ensureStateShape(JSON.parse(JSON.stringify(state)));
  const old = domain.findCourseById(reopened, archive.id);
  assert.equal(old.enrollments[0].homeClassAtEnrollment, null);
  assert.equal(domain.reportHomeClass(reopened, reopened.students[0], [old], '2025-H1'), '–');
});

async function studentsApp() {
  const { state } = fixture();
  const app = await loadDashboardUi({ state });
  await app.UiShell.init('app');
  await findByText(app.root.querySelector('.nav-main'), 'Stammdaten').dispatch('click');
  await new Promise(resolve => setImmediate(resolve));
  const select = findByAttribute(app.root, 'id', 'students-class-filter');
  select.value = '7n';
  await select.dispatch('change');
  return app;
}

test('Klassendruck schließt frühere Mitglieder aus und lässt den Sammeldruck aller angezeigten Personen unverändert', async () => {
  const { domain, state, students, course } = fixture({ dateImpl: FixedDate });
  students[2].homeClass = '8n';
  domain.archiveCourse(state, course('Idas Vorjahr', 2025, [students[2]], '8n').id);
  domain.correctHomeClasses(state, '7n', '8n', ['Ada']);
  const app = await loadDashboardUi({ state, dateImpl: FixedDate });
  await app.UiShell.init('app');
  await findByText(app.root.querySelector('.nav-main'), 'Stammdaten').dispatch('click');
  await new Promise(resolve => setImmediate(resolve));
  const select = findByAttribute(app.root, 'id', 'students-class-filter');
  select.value = '8n';
  await select.dispatch('change');
  const scope = app.root.querySelector('.students-class-print');
  const term = findByAttribute(app.root, 'id', 'students-report-term');
  const reports = [];
  app.sandbox.window.open = () => ({ closed: false, focus() {}, print() {},
    document: { images: [], open() {}, close() {}, write(html) { reports.push(html); } } });
  term.value = '';
  await term.dispatch('change');
  await findByText(scope, 'Ganze Klasse drucken').dispatch('click');
  assert.match(reports[0], /Demo, Ada/);
  assert.equal(reports[0].includes('Ida'), false);
  assert.match(reports[0], /Test alt/);
  assert.match(reports[0], /Test neu/);
  assert.match(scope.textContent, /8n.*1 Person\b.*Alle Halbjahre.*1 Person.*ausgeschlossen/);
  await findByText(app.root, 'PDF für alle angezeigten Schüler drucken').dispatch('click');
  assert.match(reports[1], /Demo, Ida/);
  assert.match(reports[1], /Test Idas Vorjahr/);
  term.value = '2025-H1';
  await term.dispatch('change');
  assert.match(scope.textContent, /25\/26 H1/);
  await findByText(scope, 'Ganze Klasse drucken').dispatch('click');
  assert.match(reports[2], /Test alt/);
  assert.doesNotMatch(reports[2], /Test neu|Ida/);
});

test('Vorschau 7n → 8n lässt Ausnahmen zu und speichert nur einmal, danach ist 8n ausgewählt', async () => {
  const app = await studentsApp();
  const button = findByText(app.root, 'Stammklasse korrigieren');
  assert.ok(button && !button.hidden);
  await button.dispatch('click');
  const dialog = app.document.body.querySelector('dialog.students-class-dialog');
  assert.ok(dialog.open);
  assert.equal(dialog.querySelector('[type="text"]').value, '8n');
  assert.match(dialog.textContent, /Ada/);
  assert.doesNotMatch(dialog.textContent, /Ida/);
  const boxes = dialog.querySelectorAll('[type="checkbox"]');
  assert.equal(boxes.length, 2);
  boxes[1].checked = false;
  await boxes[1].dispatch('change');
  let saves = 0;
  const save = app.Storage.saveState;
  app.Storage.saveState = candidate => { saves++; return save(candidate); };
  const submit = findByText(dialog, 'Änderungen übernehmen');
  await Promise.all([submit.dispatch('click'), submit.dispatch('click')]);
  const stored = await app.Storage.loadState();
  assert.equal(saves, 1);
  assert.deepEqual(Array.from(stored.students, s => s.homeClass), ['8n', '7n', '7n']);
  assert.equal(findByAttribute(app.root, 'id', 'students-class-filter').value, '8n');
  assert.equal(app.document.body.querySelector('dialog.students-class-dialog'), null);
});

test('Leeres Ziel, Speicherfehler und Abbruch der Klassenvorschau ändern keine Stammdaten', async () => {
  const app = await studentsApp();
  const button = findByText(app.root, 'Stammklasse korrigieren');
  assert.ok(button);
  await button.dispatch('click');
  const dialog = app.document.body.querySelector('dialog.students-class-dialog');
  const target = dialog.querySelector('[type="text"]');
  const submit = findByText(dialog, 'Änderungen übernehmen');
  target.value = ' ';
  await target.dispatch('input');
  assert.equal(submit.disabled, true);
  target.value = '8b';
  await target.dispatch('input');
  app.Storage.saveState = async () => { throw new Error('Speicher voll'); };
  await submit.dispatch('click');
  assert.match(dialog.textContent, /Speicher voll/);
  assert.equal(submit.disabled, false);
  await findByText(dialog, 'Abbrechen').dispatch('click');
  assert.equal(app.document.activeElement, button);
  assert.equal(app.document.body.querySelector('dialog.students-class-dialog'), null);
  assert.equal((await app.Storage.loadState()).students[0].homeClass, '7n');
});

test('Schülerdetails, Einzel- und Sammeldruck zeigen im Vorjahr 7n, im neuen Schuljahr 8n', async () => {
  const { state, students } = fixture();
  students[0].homeClass = '8n';
  const app = await loadDashboardUi({ state });
  await app.UiShell.init('app');
  await findByText(app.root.querySelector('.nav-main'), 'Stammdaten').dispatch('click');
  await new Promise(resolve => setImmediate(resolve));
  const select = findByAttribute(app.root, 'id', 'students-class-filter');
  select.value = '8n';
  await select.dispatch('change');
  let html = '';
  app.sandbox.window.open = () => ({ closed: false, focus() {}, print() {},
    document: { images: [], open() {}, close() {}, write(text) { html = text; } } });
  for (const [term, expected] of [['2025-H1', '7n'], ['2026-H1', '8n']]) {
    const batch = findByAttribute(app.root, 'id', 'students-report-term');
    batch.value = term;
    await batch.dispatch('change');
    await findByText(app.root, 'PDF für alle angezeigten Schüler drucken').dispatch('click');
    assert.ok(html.includes('Klasse:</strong> ' + expected + ' |'), term + ' Sammeldruck');
    html = '';
    await findByText(app.root, 'Details').dispatch('click');
    const details = app.document.body.querySelector('.students-detail-dialog');
    const filter = details.querySelector('select');
    filter.value = term;
    await filter.dispatch('change');
    assert.ok(details.textContent.includes('Klasse: ' + expected + ' |'), term + ' Detailansicht');
    await findByText(details, '📄 PDF Notenübersicht drucken').dispatch('click');
    assert.ok(html.includes('Klasse:</strong> ' + expected + ' |'), term + ' Einzeldruck');
    await findByText(details, 'Schließen').dispatch('click');
  }
});
