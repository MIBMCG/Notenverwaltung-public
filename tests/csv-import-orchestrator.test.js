'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEsmGraph } = require('./harness/load-esm-graph.js');
const { loadModules } = require('./harness/load.js');

const HEADER_8 = 'KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag';
const HEADER_12 = `${HEADER_8};Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich`;
const HEADER_13 = `${HEADER_12};Stammklasse`;
const HEADER_14 = `${HEADER_13};CSV-Schutz`;
const clone = value => JSON.parse(JSON.stringify(value));

test('R09 – namenlose Zeile mit bekannter ID', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  const bio = 'c1;Bio;Bio;8a;s;;;';
  const mathe = 'c2;Mathe;Mathe;8a;s;Demo;Mia;';
  for (const rows of [[bio, mathe], [mathe, bio]]) {
    const csv = [HEADER_8, ...rows].join('\n');
    const line = rows.indexOf(bio) + 2;
    const { createdEnrollments, createdStudents, errors, importCandidate } = orchestrator.prepareCsvImport(csv, base);
    assert.deepEqual(clone(errors), [{ line, issues: ['Vorname oder Nachname fehlt.'] }]);
    assert.equal(createdEnrollments, 2);
    assert.equal(createdStudents, 1);
    assert.ok(importCandidate.courses.every(course => course.enrollments[0].studentId === importCandidate.students[0].id));

    const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [line] });
    assert.deepEqual(clone(skipped.errors), []);
    assert.equal(skipped.createdEnrollments, 1);
    assert.deepEqual(clone(skipped.importCandidate.courses.map(course => course.name)), ['Mathe']);
    const withoutNames = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [rows.indexOf(mathe) + 2] });
    assert.equal(withoutNames.createdStudents, 0);
    assert.equal(withoutNames.createdEnrollments, 0);
    assert.match(withoutNames.errors[0].issues.join(' '), /SchuelerID.*nicht zugeordnet/);
  }
});

for (const [field, header, partial] of [
  ['Kursname', HEADER_8, 'c1;;Bio;8a;s;;;'],
  ['Fach', HEADER_8, 'c1;Bio;;8a;s;;;'],
  ['Kurskontext', HEADER_12, 'c1;Bio;Bio;8a;s;;;;;;;'],
  ['Kursart', HEADER_12, 'c1;Bio;Bio;8a;s;;;;Sek II;;Q3/Q4;']
]) {
  test('R09 – Fehlendes Feld ' + field + ' derselben KursID wird nur aus zugelassenen Zeilen ergänzt', () => {
    const { modules, orchestrator } = createSubject();
    const base = modules.DomainModel.createEmptyState();
    const upper = header === HEADER_12;
    const math = 'c2;Mathe;Mathe;8a;s;Demo;Mia;' + (upper ? ';Sek I;;;' : '');
    const bio = 'c1;Bio;Bio;8a;t;Demo;Till;' + (upper ? ';Sek II;GK;Q3/Q4;Ja' : '');
    for (const rows of [[partial, math, bio], [bio, math, partial]]) {
      const csv = [header, ...rows].join('\n');
      const summary = orchestrator.prepareCsvImport(csv, base);
      const sourceLine = rows.indexOf(partial) + 2;
      assert.deepEqual(clone(summary.errors), [{ line: sourceLine, issues: ['Vorname oder Nachname fehlt.'] }]);
      assert.equal(summary.createdEnrollments, 3);
      const { courses, students } = summary.importCandidate;
      const course = courses.find(c => c.importKey === 'c1');
      assert.equal(course.name, 'Bio');
      assert.equal(course.subject, 'Bio');
      assert.equal(course.schemaMode, upper ? 'uppersec' : 'grades');
      if (upper) assert.equal(course.upperSecContext.courseType, 'basic');
      assert.deepEqual(clone(course.enrollments.map(e => [
        students.find(s => s.id === e.studentId).importKey, !!e.writtenExamSubjectQ4
      ]).sort()), [['s', false], ['t', upper]]);
      const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [sourceLine] });
      assert.equal(skipped.createdEnrollments, 2);
      assert.deepEqual(clone(skipped.errors), []);
      const incomplete = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [rows.indexOf(bio) + 2] });
      const remainingBio = incomplete.importCandidate.courses.find(c => c.importKey === 'c1');
      if (field === 'Kursname') assert.equal(remainingBio, undefined);
      if (field === 'Fach') assert.equal(remainingBio.subject, '');
      if (field === 'Kurskontext') assert.equal(remainingBio.schemaMode, 'grades');
      if (field === 'Kursart') assert.ok(incomplete.errors.some(error => error.fatal));
    }
  });
}

test('R09 – Bio und BIO ergänzen ein leeres Fach derselben KursID in jeder Zeilenfolge', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  const blank = 'c1;Kurs A;;8a;s;Demo;Mia;';
  const bio = 'c1;Kurs A;Bio;8a;t;Demo;Till;';
  const upper = 'c1;Kurs A;BIO;8a;u;Demo;Lena;';
  for (const [first, second, subject] of [[bio, upper, 'Bio'], [upper, bio, 'BIO']]) {
    for (const rows of [[blank, first, second], [first, blank, second], [first, second, blank]]) {
      const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), base);
      assert.deepEqual(clone(result.errors), []);
      assert.equal(result.createdCourses, 1);
      assert.equal(result.createdStudents, 3);
      assert.equal(result.createdEnrollments, 3);
      assert.equal(result.importCandidate.courses[0].subject, subject);
    }
  }
});

test('R09 – bei leerem Fach derselben KursID bleibt ein echter Fachkonflikt bis zum Zeilenausschluss fatal', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  const csv = [
    HEADER_8,
    'c1;Kurs A;;8a;s;Demo;Mia;',
    'c1;Kurs A;Chemie;8a;t;Demo;Till;',
    'c1;Kurs A;BIO;8a;u;Demo;Lena;'
  ].join('\n');
  const result = orchestrator.prepareCsvImport(csv, base);
  assert.ok(result.errors.some(error => error.fatal && /Fach/.test(error.issues.join(' '))));
  const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [3] });
  assert.deepEqual(clone(skipped.errors), []);
  assert.equal(skipped.createdEnrollments, 2);
  assert.equal(skipped.importCandidate.courses[0].subject, 'BIO');
});

test('R09 – Widersprüchliche Fach- und Kontextfelder derselben KursID bleiben fatal', () => {
  const { modules, orchestrator } = createSubject();
  const first = 'c1;Bio;Bio;8a;t;Demo;Till;;Sek II;GK;Q3/Q4;Ja';
  for (const other of ['Chemie;8a;s;Demo;Mia;;Sek II;GK;Q3/Q4;', 'Bio;8a;s;Demo;Mia;;Sek I;;;']) {
    const second = 'c1;Bio;' + other;
    for (const rows of [[first, second], [second, first]]) {
      const result = orchestrator.prepareCsvImport([HEADER_12, ...rows].join('\n'), modules.DomainModel.createEmptyState());
      assert.ok(result.errors.some(issue => issue.fatal));
    }
  }
});

for (const matheClass of ['', '8b']) {
  test(`R09 – Stammklasse bei namenloser Bio-Zeile und Mathe-Klasse ${matheClass || 'leer'} in beiden Reihenfolgen`, () => {
    const { modules, orchestrator } = createSubject();
    const base = modules.DomainModel.createEmptyState();
    const bio = 'c1;Bio;Bio;8a;s;;;';
    const mathe = `c2;Mathe;Mathe;${matheClass};s;Demo;Mia;`;
    for (const rows of [[bio, mathe], [mathe, bio]]) {
      const csv = [HEADER_8, ...rows].join('\n');
      const line = rows.indexOf(bio) + 2;
      const result = orchestrator.prepareCsvImport(csv, base);
      assert.deepEqual(clone(result.errors), [{ line, issues: ['Vorname oder Nachname fehlt.'] }]);
      const { students, courses } = result.importCandidate;
      assert.deepEqual(clone(courses.map(course => [
        course.name, course.classLabel, course.enrollments[0].homeClassAtEnrollment
      ]).sort()), [['Bio', '8a', '8a'], ['Mathe', matheClass, matheClass || '8a']]);
      assert.equal(students[0].homeClass, matheClass ? '' : '8a');

      const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [line] });
      assert.deepEqual(clone(skipped.errors), []);
      assert.equal(skipped.importCandidate.students[0].homeClass, matheClass);
      assert.equal(skipped.importCandidate.courses[0].enrollments[0].homeClassAtEnrollment, matheClass || null);
    }
  });
}

test('R09 – ein fehlender Name und eine doppelte Anmeldung erhalten die explizite Klasse je Kurs', () => {
  const { modules, orchestrator } = createSubject();
  const bio = 'c1;Bio;Bio;8a;s;;Mia;';
  const mathe = 'c2;Mathe;Mathe;8b;s;Demo;Mia;';
  const blank = 'c2;Mathe;Mathe;;s;Demo;Mia;';
  for (const rows of [[blank, bio, mathe], [mathe, bio, blank]]) {
    const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), modules.DomainModel.createEmptyState());
    assert.deepEqual(clone(result.errors), [{ line: 3, issues: ['Vorname oder Nachname fehlt.'] }]);
    assert.equal(result.createdEnrollments, 2);
    assert.equal(result.importCandidate.students[0].homeClass, '');
    assert.deepEqual(clone(result.importCandidate.courses.map(course => [
      course.name, course.enrollments[0].homeClassAtEnrollment
    ]).sort()), [['Bio', '8a'], ['Mathe', '8b']]);
  }
});

test('R09 – widersprüchliche Stammklassen derselben Anmeldung sind bei unvollständigen Namen fatal', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const local = domain.createEmptyState();
  domain.addStudentToState(local, domain.createStudent({ id: 's', lastName: 'Demo', firstName: 'Mia', homeClass: '10a' }));
  domain.addCourseToState(local, domain.createCourse({ id: 'c1', name: 'Bio', subject: 'Bio', classLabel: '8a' }));
  domain.enrollStudentInCourse(local, 'c1', 's', null, '7a');
  const incomplete = 'c1;Bio;Bio;8a;s;;;;Sek I;;;;9b';
  const complete = 'c1;Bio;Bio;8a;s;Demo;Mia;;Sek I;;;;9c';
  for (const base of [domain.createEmptyState(), local]) {
    const before = clone(base);
    for (const rows of [[incomplete, complete], [complete, incomplete]]) {
      const csv = [HEADER_13, ...rows].join('\n');
      const result = orchestrator.prepareCsvImport(csv, base);
      const fatal = result.errors.filter(error => error.fatal);
      assert.equal(fatal.length, 1);
      assert.equal(fatal[0].line, 3);
      assert.match(fatal[0].issues.join(' '), /Widersprüchliche Angaben zur Stammklasse/);
      assert.doesNotMatch(fatal[0].issues.join(' '), /9b|9c|Demo|Mia/);
      const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [rows.indexOf(incomplete) + 2] });
      assert.deepEqual(clone(skipped.errors), []);
      assert.equal(skipped.importCandidate.courses[0].enrollments[0].homeClassAtEnrollment, base === local ? '7a' : '9c');
      assert.deepEqual(clone(base), before);
    }
  }
});

test('R09 – identische oder ergänzbare Stammklassen dürfen dieselbe Anmeldung wiederholen', () => {
  const { modules, orchestrator } = createSubject();
  const complete = 'c1;Bio;Bio;8a;s;Demo;Mia;;Sek I;;;;9c';
  for (const value of ['', '9c']) {
    const incomplete = 'c1;Bio;Bio;8a;s;;;;Sek I;;;;' + value;
    for (const rows of [[incomplete, complete], [complete, incomplete]]) {
      const csv = [HEADER_13, ...rows].join('\n');
      const result = orchestrator.prepareCsvImport(csv, modules.DomainModel.createEmptyState());
      assert.deepEqual(clone(result.errors), [{ line: rows.indexOf(incomplete) + 2, issues: ['Vorname oder Nachname fehlt.'] }]);
      assert.equal(result.createdEnrollments, 1);
      assert.equal(result.importCandidate.courses[0].enrollments[0].homeClassAtEnrollment, '9c');
    }
  }
});

test('R09 – getrennte Stammklasse hat Vorrang, lokale Angaben und bestehende Einschreibungen bleiben erhalten', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const base = domain.createEmptyState();
  domain.addStudentToState(base, domain.createStudent({ id: 's', lastName: 'Demo', firstName: 'Mia', homeClass: '10a' }));
  domain.addCourseToState(base, domain.createCourse({ id: 'c1', name: 'Bio', subject: 'Bio', classLabel: '8a' }));
  domain.enrollStudentInCourse(base, 'c1', 's', null, '7a');
  const before = clone(base);
  const bio = 'c1;Bio;Bio;8a;s;;;;Sek I;;;;';
  const mathe = 'c2;Mathe;Mathe;8b;s;Demo;Mia;;Sek I;;;;9c';
  for (const rows of [[bio, mathe], [mathe, bio]]) {
    const csv = [HEADER_13, ...rows].join('\n');
    const fresh = orchestrator.prepareCsvImport(csv, domain.createEmptyState()).importCandidate;
    assert.equal(fresh.students[0].homeClass, '9c');
    assert.deepEqual(clone(fresh.courses.map(course => course.enrollments[0].homeClassAtEnrollment)), ['9c', '9c']);
    const existing = orchestrator.prepareCsvImport(csv, base).importCandidate;
    assert.equal(existing.students[0].homeClass, '10a');
    assert.deepEqual(clone(existing.courses.map(course => course.enrollments[0].homeClassAtEnrollment)), ['7a', '9c']);
  }
  assert.deepEqual(clone(base), before);
});

test('R09 – unbekannte ID ohne Namen beansprucht keine Person über leere Felder oder ein Geburtsdatum', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const base = domain.createEmptyState();
  domain.addStudentToState(base, domain.createStudent({ id: 'local', lastName: 'Demo', firstName: 'Mia', birthDate: '2008-05-04' }));
  const rows = ['c1;Bio;Bio;8a;s;;;', 'c2;Mathe;Mathe;8a;t;;;2008-05-04', 'c3;Sport;Sport;8a;;;;'];
  const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), base);
  assert.deepEqual(clone(result.errors.map(error => error.line)), [2, 3]);
  for (const error of result.errors) {
    assert.ok(!error.fatal);
    assert.match(error.issues.join(' '), /SchuelerID.*nicht zugeordnet/);
  }
  assert.equal(result.createdCourses, 3);
  assert.equal(result.createdStudents, 0);
  assert.equal(result.createdEnrollments, 0);
  assert.deepEqual(clone(result.importCandidate.students), clone(base.students));
});

test('R09 – lokale ID und Importkennung bleiben eindeutig, Ausschluss entfernt die Q4-Änderung', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const base = domain.createEmptyState();
  const student = domain.createStudent({ id: 'local', lastName: 'Demo', firstName: 'Mia' });
  student.importKey = 's';
  domain.addStudentToState(base, student);
  const course = domain.createCourse({ id: 'c1', name: 'Bio', subject: 'Bio', schemaMode: domain.SCHEMA_MODES.UPPERSEC,
    upperSecContext: { courseType: 'basic', qualificationYear: 'q3-q4' } });
  domain.addCourseToState(base, course);
  domain.enrollStudentInCourse(base, 'c1', 'local');
  const before = clone(base);
  for (const key of ['local', 's']) {
    const row = `c1;Bio;Bio;;${key};;;;Sek II;GK;Q3/Q4;Ja`;
    const result = orchestrator.prepareCsvImport([HEADER_12, row].join('\n'), base);
    assert.deepEqual(clone(result.errors), [{ line: 2, issues: ['Vorname oder Nachname fehlt.'] }]);
    assert.equal(result.createdStudents, 0);
    assert.deepEqual(clone(result.writtenExamChanges), [{ courseId: 'c1', studentId: 'local', from: false, to: true }]);
    const csv = [HEADER_12, row, `c2;Mathe;Mathe;;${key};Demo;Mia;;Sek II;GK;Q3/Q4;Nein`].join('\n');
    const skipped = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [2] });
    assert.deepEqual(clone(skipped.errors), []);
    assert.deepEqual(clone(skipped.writtenExamChanges), []);
    assert.equal(skipped.importCandidate.courses[0].enrollments[0].writtenExamSubjectQ4, false);
    assert.equal(skipped.createdEnrollments, 1);
  }
  const bio = 'c1;Bio;Bio;;s;;;';
  const mathe = 'c2;Mathe;Mathe;;local;Demo;Mia;';
  for (const rows of [[bio, mathe], [mathe, bio]]) {
    const conflict = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), base);
    assert.ok(conflict.errors.some(error => error.fatal && error.line === rows.indexOf(bio) + 2));
  }
  assert.deepEqual(clone(base), before);
});

test('R09 – widersprüchliche Geburtsdaten derselben ID bleiben auch ohne lokalen Geburtstag fatal', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const base = domain.createEmptyState();
  domain.addStudentToState(base, domain.createStudent({ id: 's', lastName: 'Demo', firstName: 'Mia' }));
  const bio = 'c1;Bio;Bio;8a;s;;;2008-05-04';
  const mathe = 'c2;Mathe;Mathe;8a;s;Demo;Mia;2008-05-05';
  for (const rows of [[bio, mathe], [mathe, bio]]) {
    const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), base);
    assert.ok(result.errors.some(error => error.fatal && /Geburtsdatum/.test(error.issues.join(' '))));
  }
});

test('R04 – bestehendes Q4-Kennzeichen wird je Einschreibung genau einmal verglichen', () => {
  const { modules, orchestrator } = createSubject();
  const row = 'bio;Biologie GK;Biologie;;s1;Muster;Mia;2008-04-03;Sek II;GK;Q3/Q4;';
  const prepare = (base, ...rows) => orchestrator.prepareCsvImport([HEADER_12, ...rows].join('\n'), base);
  const initial = prepare(modules.DomainModel.createEmptyState(), row + 'Ja', row + 'Ja');
  const base = initial.importCandidate;
  const courseId = base.courses[0].id;
  const studentId = base.students[0].id;
  const changed = prepare(base, row, row + 'Nein', row + 'Nein');
  const changes = changed.writtenExamChanges;
  assert.equal(changes.length, 1);
  assert.deepEqual(clone(changes), [{ courseId, studentId, from: true, to: false }]);
  assert.equal(base.courses[0].enrollments[0].writtenExamSubjectQ4, true);
  assert.deepEqual(clone(prepare(changed.importCandidate, row + 'Ja').writtenExamChanges),
    [{ courseId, studentId, from: false, to: true }]);
  for (const result of [initial, prepare(base, row), prepare(base, row + 'Ja'),
    prepare(base, row.replace('s1;Muster', 's2;Beispiel') + 'Ja')]) {
    assert.deepEqual(clone(result.errors), []);
    assert.deepEqual(clone(result.writtenExamChanges), []);
  }
  assert.ok(prepare(base, row + 'Nein', row + 'Ja').errors.some(issue => issue.fatal));
});

test('ID-free CSV with explicit course classes keeps the same separate enrollments in either order', () => {
  const { modules, orchestrator } = createSubject();
  const rows = [';Bio;Biologie;8a;one;Muster;Mia;;Sek I;;;;8c',
    ';Bio;Biologie;8b;two;Beispiel;Ben;;Sek I;;;;8d'];
  for (const order of [rows, rows.slice().reverse()]) {
    const csv = [HEADER_13, ...order].join('\n');
    const result = orchestrator.prepareCsvImport(csv, modules.DomainModel.createEmptyState());
    assert.deepEqual(clone(result.errors), []);
    assert.deepEqual(clone(result.importCandidate.courses.map(course => [course.classLabel,
      course.enrollments.map(item => result.importCandidate.students.find(s => s.id === item.studentId).importKey)
    ]).sort()), [['8a', ['one']], ['8b', ['two']]]);
    assert.equal(orchestrator.prepareCsvImport(csv, result.importCandidate).createdCourses, 0);
  }
});

for (const [columnCount, header, suffix] of [[13, HEADER_13, ''], [14, HEADER_14, ';nv1:0']]) {
  test(`ID-free ${columnCount}-column CSV matches a blank course class only with another blank course class`, () => {
    const { modules, orchestrator } = createSubject();
    const rows = [
      `;Bio;Biologie;8a;one;Muster;Mia;;Sek I;;;;8c${suffix}`,
      `;Bio;Biologie;;two;Beispiel;Ben;;Sek I;;;;8d${suffix}`
    ];
    const summarizeEnrollments = candidate => clone(candidate.courses.map(course => [
      course.classLabel,
      course.enrollments.map(enrollment => {
        const student = candidate.students.find(item => item.id === enrollment.studentId);
        return [student.importKey, student.homeClass];
      })
    ]).sort());

    for (const order of [rows, rows.slice().reverse()]) {
      const csv = [header, ...order].join('\n');
      const result = orchestrator.prepareCsvImport(csv, modules.DomainModel.createEmptyState());
      const expected = [['', [['two', '8d']]], ['8a', [['one', '8c']]]];
      assert.deepEqual(clone(result.errors), []);
      assert.deepEqual(summarizeEnrollments(result.importCandidate), expected);

      const replay = orchestrator.prepareCsvImport(csv, result.importCandidate);
      assert.deepEqual(clone(replay.errors), []);
      assert.equal(replay.createdCourses, 0);
      assert.equal(replay.createdStudents, 0);
      assert.equal(replay.createdEnrollments, 0);
      assert.deepEqual(summarizeEnrollments(replay.importCandidate), expected);
    }
  });
}

test('CSV with separate home class still resolves an explicit course ID when the course class is blank', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  for (const [id, classLabel] of [['bio-assigned', '8a'], ['bio-unassigned', '']]) {
    domain.addCourseToState(baseState, domain.createCourse({ id, name: 'Bio', subject: 'Biologie', classLabel }));
  }
  const csv = [HEADER_14, 'bio-assigned;Bio;Biologie;;one;Muster;Mia;;Sek I;;;;8c;nv1:0'].join('\n');
  const result = orchestrator.prepareCsvImport(csv, baseState);

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.createdCourses, 0);
  assert.equal(result.importCandidate.courses.find(course => course.id === 'bio-assigned').enrollments.length, 1);
  assert.equal(result.importCandidate.courses.find(course => course.id === 'bio-unassigned').enrollments.length, 0);
});

test('Legacy ID-free CSV still permits a blank shared class to match a unique named course with a class', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  domain.addCourseToState(baseState, domain.createCourse({
    id: 'legacy-bio', name: 'Bio', subject: 'Biologie', classLabel: '8a'
  }));
  const row = ';Bio;Biologie;;one;Muster;Mia;';

  for (const [header, suffix] of [[HEADER_8, ''], [HEADER_12, ';Sek I;;;']]) {
    const result = orchestrator.prepareCsvImport([header, row + suffix].join('\n'), baseState);
    assert.deepEqual(clone(result.errors), []);
    assert.equal(result.createdCourses, 0);
    assert.equal(result.importCandidate.courses[0].id, 'legacy-bio');
    assert.equal(result.importCandidate.courses[0].enrollments.length, 1);
  }
});

test('own 14-column CSV with German birth date recognizes the original student and rejects another birthday', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  base.students.push(modules.DomainModel.createStudent({ id: 'key', firstName: 'Mia', lastName: 'Muster', birthDate: '03.04.2010' }));
  const prepare = date => orchestrator.prepareCsvImport([HEADER_14,
    'bio;Bio;Biologie;8a;key;Muster;Mia;' + date + ';Sek I;;;;8c;nv1:0'].join('\n'), base);
  for (const date of ['03.04.2010', '2010-04-03']) {
    const result = prepare(date);
    assert.deepEqual(clone(result.errors), []);
    assert.equal(result.importCandidate.courses[0].enrollments[0].studentId, 'key');
    assert.equal(result.createdStudents, 0);
  }
  assert.ok(prepare('04.04.2010').errors.some(error => error.fatal));
});

test('explicit identity fallback prefers a complete matching birth date over an incomplete namesake', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  for (const birthDate of [null, '2010-03-05']) {
    base.students.push(modules.DomainModel.createStudent({ firstName: 'Mia', lastName: 'Muster', birthDate }));
  }
  const result = orchestrator.prepareCsvImport([HEADER_8, 'a;Kurs;;;key;Muster;Mia;2010-03-05'].join('\n'), base);
  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.importCandidate.courses[0].enrollments[0].studentId, base.students[1].id);
});

test('ID-free rows cannot silently pick the first of two identical incoming identities', () => {
  const { modules, orchestrator } = createSubject();
  const unkeyed = 'a;Kurs;;;;Muster;Mia;';
  const keyed = ['b;Kurs;;;one;Muster;Mia;', 'c;Kurs;;;two;Muster;Mia;'];
  for (const rows of [[unkeyed, ...keyed], [keyed[0], unkeyed, keyed[1]], [...keyed, unkeyed]]) {
    const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), modules.DomainModel.createEmptyState());
    assert.ok(result.errors.some(error => error.fatal && error.line === rows.indexOf(unkeyed) + 2));
  }
});

test('distinct CSV student IDs survive identical names, repeated imports and local ID exports', () => {
  const { modules, orchestrator } = createSubject();
  const rows = [
    'a;Bio;Bio;8a;one;Muster;Mia;',
    'b;Bio;Bio;8b;two;Muster;Mia;'
  ];
  const prepare = (rows, state) => orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), state);
  const first = prepare(rows, modules.DomainModel.createEmptyState());
  assert.deepEqual(clone(first.errors), []);
  assert.equal(first.createdStudents, 2);
  const [one, two] = first.importCandidate.students;
  assert.notEqual(one.id, two.id);
  for (const replay of [rows.slice().reverse(), [rows[0].replace(';one;', ';' + one.id + ';'), rows[1].replace(';two;', ';' + two.id + ';')]]) {
    const next = prepare(replay, first.importCandidate);
    assert.deepEqual(clone(next.errors), []);
    assert.equal(next.createdEnrollments, 0);
    assert.equal(next.createdStudents, 0);
  }
  const legacy = modules.DomainModel.createEmptyState();
  legacy.students.push(modules.DomainModel.createStudent({ lastName: 'Muster', firstName: 'Mia' }));
  for (const order of [rows, rows.slice().reverse()]) {
    assert.ok(prepare(order, legacy).errors.some(error => error.fatal), 'ambiguous legacy identity requires a decision');
  }
});

function createSubject() {
  const modules = loadModules();
  const { exports: csv } = loadEsmGraph('src/transfer/csv-import-orchestrator.js');
  return {
    modules,
    orchestrator: csv.createCsvImportOrchestrator({ DomainModel: modules.DomainModel })
  };
}

test('CSV orchestrator prepares a legacy eight-column import without changing the base state', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();
  const before = clone(baseState);

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    'bio-10;Biologie 10;Biologie;10a;person-1;Muster;Mia;2010-04-03'
  ].join('\n'), baseState);

  assert.equal(result.errorMessage, undefined);
  assert.equal(result.transferHeader.columnCount, 8);
  assert.equal(result.createdCourses, 1);
  assert.equal(result.createdStudents, 1);
  assert.equal(result.createdEnrollments, 1);
  assert.equal(result.importCandidate.courses[0].schemaMode, modules.DomainModel.SCHEMA_MODES.GRADES);
  assert.equal(result.importCandidate.students[0].birthDate, '2010-04-03');
  assert.equal(result.importCandidate.assessments.length, 2);
  assert.deepEqual(clone(result.appliedStartLines), [2]);
  assert.deepEqual(clone(result.skippedStartLines), []);
  assert.deepEqual(clone(baseState), before);
});

test('CSV orchestrator prepares complete upper-secondary context and personal Q4 flags', () => {
  const { orchestrator } = createSubject();
  const result = orchestrator.prepareCsvImport([
    HEADER_12,
    'bio-q4;Biologie GK;Biologie;;person-1;Muster;Mia;2008-04-03;Sek II;GK;Q3/Q4;Ja',
    'bio-q4;Biologie GK;Biologie;;person-2;Beispiel;Ben;2008-07-05;Sek II;GK;Q3/Q4;Nein'
  ].join('\n'), { students: [], courses: [], assessments: [], settings: {} });

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.importCandidate.courses.length, 1);
  assert.deepEqual(clone(result.importCandidate.courses[0].upperSecContext), {
    courseType: 'basic', qualificationYear: 'q3-q4', weightingDeviationReason: null
  });
  assert.deepEqual(
    clone(result.importCandidate.courses[0].enrollments.map(item => item.writtenExamSubjectQ4)),
    [true, false]
  );
});

test('CSV orchestrator treats Nein as neutral for unsuitable Sek-II exam contexts', () => {
  const contexts = [
    ['LK', 'Q1/Q2'],
    ['LK', 'Q3/Q4'],
    ['GK', 'Q1/Q2'],
    ['Sonstiger Kurs', 'Q3/Q4']
  ];

  for (const [courseType, qualificationYear] of contexts) {
    const { modules, orchestrator } = createSubject();
    const baseState = modules.DomainModel.createEmptyState();
    const csv = [
      HEADER_12,
      `course-${courseType}-${qualificationYear};Biologie ${courseType};Biologie;;person-1;Muster;Mia;2008-04-03;Sek II;${courseType};${qualificationYear};Nein`
    ].join('\n');
    let result;
    assert.doesNotThrow(() => { result = orchestrator.prepareCsvImport(csv, baseState); }, `${courseType} ${qualificationYear}`);
    assert.deepEqual(clone(result.errors), []);
    const enrollment = result.importCandidate.courses[0].enrollments[0];
    assert.equal(enrollment.writtenExamSubjectQ4, false);
  }
});

test('CSV orchestrator collects an unsuitable Ja as a row error without throwing', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();
  const before = clone(baseState);
  const csv = [
    HEADER_12,
    'bio-lk-q1;Biologie LK;Biologie;;person-1;Muster;Mia;2008-04-03;Sek II;LK;Q1/Q2;Ja'
  ].join('\n');
  let result;

  assert.doesNotThrow(() => { result = orchestrator.prepareCsvImport(csv, baseState); });
  assert.deepEqual(clone(result.errors.map(error => [error.line, error.fatal, error.issues.join(' ')])), [
    [2, true, 'Ungültiger CSV-Kurskontext: Das 3. Pruefungsfach schriftlich ist nur bei einem GK in Q3/Q4 zulässig.']
  ]);
  assert.equal(result.importCandidate.courses.length, 0);
  assert.equal(result.importCandidate.students.length, 0);
  assert.deepEqual(clone(baseState), before);
});

test('R09: an exported internal course ID reuses its course even after a name change', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  const ownCourse = domain.createCourse({
    id: 'course-local-17', name: 'Biologie bisher', subject: 'Biologie', classLabel: '9a',
    schemaMode: domain.SCHEMA_MODES.GRADES
  });
  domain.addCourseToState(baseState, ownCourse);

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    'course-local-17;Biologie aktuell;Biologie;9a;person-1;Muster;Mia;2010-04-03'
  ].join('\n'), baseState);

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.createdCourses, 0);
  assert.equal(result.importCandidate.courses.length, 1);
  assert.equal(result.importCandidate.courses[0].id, 'course-local-17');
  assert.equal(result.importCandidate.courses[0].name, 'Biologie bisher');
  assert.deepEqual(clone(result.importCandidate.courses[0].enrollments.map(item => item.studentId)), [
    result.importCandidate.students[0].id
  ]);
});

test('R09: unknown explicit course IDs remain distinct when names and subjects match', () => {
  const { modules, orchestrator } = createSubject();
  const rows = [
    'foreign-course-a;Biologie 9;Biologie;9a;person-1;Muster;Mia;2010-04-03',
    'foreign-course-b;Biologie 9;Biologie;9a;person-1;Muster;Mia;2010-04-03'
  ];

  const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), modules.DomainModel.createEmptyState());

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.createdCourses, 2);
  assert.equal(result.createdEnrollments, 2);
  assert.equal(result.importCandidate.courses.length, 2);
  assert.deepEqual(Array.from(result.importCandidate.courses, course => course.importKey).sort(), [
    'foreign-course-a', 'foreign-course-b'
  ]);
  assert.notEqual(result.importCandidate.courses[0].id, result.importCandidate.courses[1].id);
});

test('R09: ID-free name matching reuses one unique compatible course', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  const existingCourse = domain.createCourse({
    id: 'course-unique', name: 'Biologie 9', subject: 'Biologie', classLabel: '9a',
    schemaMode: domain.SCHEMA_MODES.GRADES
  });
  domain.addCourseToState(baseState, existingCourse);

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    ';Biologie 9;Biologie;9a;person-1;Muster;Mia;2010-04-03'
  ].join('\n'), baseState);

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.createdCourses, 0);
  assert.equal(result.importCandidate.courses.length, 1);
  assert.equal(result.importCandidate.courses[0].id, 'course-unique');
  assert.equal(result.importCandidate.courses[0].enrollments.length, 1);
});

test('R09: explicit course ID subject conflicts are fatal before creating students or courses', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  const ownCourse = domain.createCourse({
    id: 'course-local-chemistry', name: 'Naturwissenschaften', subject: 'Biologie', classLabel: '9a',
    schemaMode: domain.SCHEMA_MODES.GRADES
  });
  domain.addCourseToState(baseState, ownCourse);
  const before = clone(baseState);

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    'course-local-chemistry;Naturwissenschaften;Chemie;9a;person-bad;Beispiel;Ben;2010-04-03'
  ].join('\n'), baseState);

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].line, 2);
  assert.equal(result.errors[0].fatal, true);
  assert.match(result.errors[0].issues.join(' '), /Fach.*KursID|KursID.*Fach/);
  assert.equal(result.importCandidate.courses.length, 1);
  assert.equal(result.importCandidate.students.length, 0);
  assert.deepEqual(clone(baseState), before);
});

test('R09: explicit schema conflicts are checked while absent legacy schema remains unspecified', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  const upperSecCourse = domain.createCourse({
    id: 'course-local-uppersec', name: 'Biologie GK', subject: 'Biologie', classLabel: 'Q3/Q4',
    schemaMode: domain.SCHEMA_MODES.UPPERSEC,
    upperSecContext: { courseType: 'basic', qualificationYear: 'q3-q4' }
  });
  domain.addCourseToState(baseState, upperSecCourse);

  const legacyResult = orchestrator.prepareCsvImport([
    HEADER_8,
    'course-local-uppersec;Biologie GK;Biologie;Q3/Q4;person-legacy;Muster;Mia;2008-04-03'
  ].join('\n'), baseState);
  assert.deepEqual(clone(legacyResult.errors), []);
  assert.equal(legacyResult.createdCourses, 0);
  assert.equal(legacyResult.importCandidate.courses.length, 1);
  assert.equal(legacyResult.importCandidate.courses[0].id, 'course-local-uppersec');

  const explicitSchemaResult = orchestrator.prepareCsvImport([
    HEADER_12,
    'course-local-uppersec;Biologie GK;Biologie;Q3/Q4;person-explicit;Muster;Mia;2008-04-03;Sek I;;;'
  ].join('\n'), baseState);
  assert.equal(explicitSchemaResult.errors.length, 1);
  assert.equal(explicitSchemaResult.errors[0].fatal, true);
  assert.match(explicitSchemaResult.errors[0].issues.join(' '), /Schema.*KursID|KursID.*Schema/);
  assert.equal(explicitSchemaResult.importCandidate.courses.length, 1);
  assert.equal(explicitSchemaResult.importCandidate.students.length, 0);
});

test('R09: ambiguous ID-free fallback rejects only that row and leaves no candidate remnants', () => {
  const { modules, orchestrator } = createSubject();
  const domain = modules.DomainModel;
  const baseState = domain.createEmptyState();
  for (const classLabel of ['9a', '9b']) {
    domain.addCourseToState(baseState, domain.createCourse({
      name: 'Biologie 9', subject: 'Biologie', classLabel, schemaMode: domain.SCHEMA_MODES.GRADES
    }));
  }

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    ';Chemie 10;Chemie;10a;person-good;Meier;Mia;2010-04-03',
    ';Biologie 9;Biologie;;person-ambiguous;Beispiel;Ben;2010-05-06'
  ].join('\n'), baseState);

  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].line, 3);
  assert.equal(result.errors[0].fatal, true);
  assert.match(result.errors[0].issues.join(' '), /mehrere passende Kurse|nicht eindeutig/i);
  assert.equal(result.createdCourses, 1);
  assert.equal(result.createdStudents, 1);
  assert.equal(result.createdEnrollments, 1);
  assert.equal(result.importCandidate.courses.length, 3);
  assert.deepEqual(Array.from(result.importCandidate.students, student => student.lastName), ['Meier']);
  assert.equal(result.importCandidate.courses.filter(course => course.name === 'Biologie 9')
    .every(course => course.enrollments.length === 0), true);
  assert.equal(baseState.students.length, 0);
});

test('R16: validated 14-column protection is decoded before identity creation; malformed masks leave no row remnants', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();
  const validRow = [
    'foreign-valid', 'Mathematik', 'Mathematik', '9a', 'person-good', "'=Beispiel", 'Ada',
    '2010-04-03', '', '', '', '', '9a', 'nv1:20'
  ].join(';');
  const invalidRow = [
    'foreign-invalid', 'Biologie', 'Biologie', '9a', 'person-bad', "'=Muster", 'Ben',
    '2010-05-06', '', '', '', '', '9a', 'nv1:2000'
  ].join(';');

  const result = orchestrator.prepareCsvImport([HEADER_14, validRow, invalidRow].join('\n'), baseState);

  assert.equal(result.errorMessage, undefined);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].line, 3);
  assert.equal(result.errors[0].fatal, true);
  assert.match(result.errors[0].issues.join(' '), /CSV-Schutz|Maske/);
  assert.equal(result.createdCourses, 1);
  assert.equal(result.createdStudents, 1);
  assert.equal(result.createdEnrollments, 1);
  assert.deepEqual(Array.from(result.importCandidate.courses, course => course.importKey), ['foreign-valid']);
  assert.deepEqual(Array.from(result.importCandidate.students, student => student.lastName), ['=Beispiel']);
});

test('R16: decoded 14-column imports preserve leading whitespace in new visible names', () => {
  const { modules, orchestrator } = createSubject();
  const { exports: csv } = loadEsmGraph('src/transfer/csv-format.js');
  const baseState = modules.DomainModel.createEmptyState();
  const rawFields = [
    'foreign-course-whitespace', '\t=Biologie', 'Biologie', '9a', 'person-whitespace',
    '  -Muster', ' \t+Mia', '2010-04-03', '', '', '', '', '9a'
  ];

  const result = orchestrator.prepareCsvImport([
    HEADER_14,
    csv.encodeCsvTransferRow(rawFields)
  ].join('\n'), baseState);

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.importCandidate.courses[0].name, rawFields[1]);
  assert.equal(result.importCandidate.students[0].lastName, rawFields[5]);
  assert.equal(result.importCandidate.students[0].firstName, rawFields[6]);

  const genuineApostropheFields = [...rawFields];
  genuineApostropheFields[0] = 'foreign-course-apostrophe';
  genuineApostropheFields[4] = 'person-apostrophe';
  genuineApostropheFields[5] = "'=Muster";
  const genuineApostropheResult = orchestrator.prepareCsvImport([
    HEADER_14,
    csv.encodeCsvTransferRow(genuineApostropheFields)
  ].join('\n'), baseState);
  assert.deepEqual(clone(genuineApostropheResult.errors), []);
  assert.equal(genuineApostropheResult.importCandidate.students[0].lastName, "'=Muster");
  assert.equal(genuineApostropheResult.legacyFormulaProtectionHint, false);
});

test('R16: possible legacy protection apostrophes are kept and reported instead of stripped', () => {
  const { modules, orchestrator } = createSubject();

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    'legacy-course;Musik 9;Musik;9a;person-legacy;\'=Chor;Mia;2010-04-03'
  ].join('\n'), modules.DomainModel.createEmptyState());

  assert.deepEqual(clone(result.errors), []);
  assert.equal(result.importCandidate.students[0].lastName, "'=Chor");
  assert.equal(result.legacyFormulaProtectionHint, true);
});

test('R08: accepted incomplete and complete rows consolidate identity before creating enrollments in either order', () => {
  const rowVariants = [
    [
      'mathe-9;Mathematik 9;Mathematik;9a;S7;;Max;2010-01-01',
      'physik-9;Physik 9;Physik;9a;S7;Meier;Max;2010-01-01'
    ],
    [
      'physik-9;Physik 9;Physik;9a;S7;Meier;Max;2010-01-01',
      'mathe-9;Mathematik 9;Mathematik;9a;S7;;Max;2010-01-01'
    ]
  ];
  const summarize = candidate => {
    const stableCandidate = clone(candidate);
    return {
      students: stableCandidate.students.map(student => ({
        lastName: student.lastName,
        firstName: student.firstName,
        birthDate: student.birthDate
      })),
      courses: stableCandidate.courses.map(course => ({
        name: course.name,
        enrolledStudents: course.enrollments.map(enrollment => {
          const student = stableCandidate.students.find(item => item.id === enrollment.studentId);
          return `${student.lastName}|${student.firstName}|${student.birthDate}`;
        })
      })).sort((left, right) => left.name.localeCompare(right.name))
    };
  };

  const summaries = rowVariants.map(rows => {
    const { modules, orchestrator } = createSubject();
    const result = orchestrator.prepareCsvImport([HEADER_8, ...rows].join('\n'), modules.DomainModel.createEmptyState());
    assert.equal(result.errors.length, 1, 'the incomplete row requires the same explicit warning decision');
    assert.equal(result.errors[0].fatal, undefined);
    assert.match(result.errors[0].issues.join(' '), /Vorname oder Nachname fehlt/);
    return summarize(result.importCandidate);
  });

  const expected = {
    students: [{ lastName: 'Meier', firstName: 'Max', birthDate: '2010-01-01' }],
    courses: [
      { name: 'Mathematik 9', enrolledStudents: ['Meier|Max|2010-01-01'] },
      { name: 'Physik 9', enrolledStudents: ['Meier|Max|2010-01-01'] }
    ]
  };
  assert.deepEqual(summaries[0], expected);
  assert.deepEqual(summaries[1], expected);
});

test('CSV orchestrator returns the existing messages for malformed text, empty data and invalid headers', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();

  assert.deepEqual(clone(orchestrator.prepareCsvImport(null, baseState)), {
    errorMessage: 'CSV-Inhalt ist ungültig.'
  });
  assert.deepEqual(clone(orchestrator.prepareCsvImport(HEADER_8, baseState)), {
    errorMessage: 'Die CSV-Datei enthält keine Datenzeilen.'
  });
  assert.deepEqual(clone(orchestrator.prepareCsvImport(
    HEADER_8.replace('KursID', 'Falsch') + '\nrow', baseState
  )), {
    errorMessage: 'CSV-Import abgebrochen: Die Kopfzeile muss aus den ersten 8 bis 13 Spalten oder zusätzlich aus CSV-Schutz bestehen.'
  });
});

test('CSV orchestrator reports fatal date and column issues without changing the base state', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();
  const before = clone(baseState);

  const result = orchestrator.prepareCsvImport([
    HEADER_8,
    'bio-10;Biologie 10;Biologie;10a;person-1;Muster;Mia;2010-02-30',
    'mathe-10;Mathematik 10;Mathematik;10a;person-2;Beispiel;Ben;2010-04-03;unerlaubt'
  ].join('\n'), baseState);

  assert.deepEqual(clone(result.errors.map(issue => [issue.line, issue.fatal, issue.issues[0]])), [
    [2, true, 'Ungültiges Geburtsdatum; erwartet wird YYYY-MM-DD oder DD.MM.YYYY.'],
    [3, true, 'Die Spaltenanzahl passt nicht zur Kopfzeile; erwartet werden 8 Spalten.'],
    [3, true, 'Ungültiger CSV-Kurskontext: Unbekanntes Schema; erlaubt sind Sek I oder Sek II.']
  ]);
  assert.deepEqual(clone(baseState), before);
});

test('CSV orchestrator keeps context conflicts and duplicate Q4 flags fatal', () => {
  const { modules, orchestrator } = createSubject();
  const baseState = modules.DomainModel.createEmptyState();
  const existingCourse = modules.DomainModel.createCourse({
    name: 'Biologie GK', subject: 'Biologie', schemaMode: modules.DomainModel.SCHEMA_MODES.UPPERSEC,
    upperSecContext: { courseType: 'advanced', qualificationYear: 'q1-q2' }
  });
  existingCourse.importKey = 'bio-q4';
  modules.DomainModel.addCourseToState(baseState, existingCourse);
  const before = clone(baseState);

  const conflictingCourse = orchestrator.prepareCsvImport([
    HEADER_12,
    'bio-q4;Biologie GK;Biologie;;person-1;Muster;Mia;2008-04-03;Sek II;GK;Q3/Q4;Ja'
  ].join('\n'), baseState);
  assert.equal(conflictingCourse.errors[0].fatal, true);
  assert.match(conflictingCourse.errors[0].issues.join(' '), /Kurskontext widerspricht dem bereits vorhandenen Kurs/);

  const duplicateQ4 = orchestrator.prepareCsvImport([
    HEADER_12,
    'neu-q4;Neue Biologie;Biologie;;person-2;Beispiel;Ben;2008-07-05;Sek II;GK;Q3/Q4;Ja',
    'neu-q4;Neue Biologie;Biologie;;person-2;Beispiel;Ben;2008-07-05;Sek II;GK;Q3/Q4;Nein'
  ].join('\n'), baseState);
  assert.equal(duplicateQ4.errors[0].fatal, true);
  assert.match(duplicateQ4.errors[0].issues.join(' '), /Widersprüchliche Angaben zum 3\. Pruefungsfach/);
  assert.deepEqual(clone(baseState), before);
});

test('CSV replay keeps existing shared references while excluding a warned new course', () => {
  const { modules, orchestrator } = createSubject();
  const base = modules.DomainModel.createEmptyState();
  const existingStudent = modules.DomainModel.createStudent({
    lastName: 'Muster', firstName: 'Mia', birthDate: '2010-01-01'
  });
  const existingCourse = modules.DomainModel.createCourse({ name: 'Alt-Kurs', subject: 'Biologie', classLabel: '9a' });
  existingCourse.importKey = 'existing-course';
  modules.DomainModel.addStudentToState(base, existingStudent);
  modules.DomainModel.addCourseToState(base, existingCourse);
  modules.DomainModel.enrollStudentInCourse(base, existingCourse.id, existingStudent.id);
  const before = clone(base);
  const csv = [
    HEADER_8,
    'existing-course;Alt-Kurs;Biologie;9a;student-1;Muster;Mia;2010-01-01',
    'new-course;Neu;Biologie;9a;student-1;Muster;;2010-01-01'
  ].join('\n');
  const preview = orchestrator.prepareCsvImport(csv, base);
  assert.ok(preview.errors.some(issue => issue.line === 3));

  const replay = orchestrator.prepareCsvImport(csv, base, { excludeStartLines: [3] });
  assert.deepEqual(clone(replay.errors), []);
  assert.equal(replay.createdCourses, 0);
  assert.equal(replay.createdStudents, 0);
  assert.equal(replay.createdEnrollments, 0);
  assert.deepEqual(clone(replay.appliedStartLines), [2]);
  assert.deepEqual(clone(replay.skippedStartLines), [3]);
  assert.equal(replay.importCandidate.courses.length, 1);
  assert.equal(replay.importCandidate.students.length, 1);
  assert.equal(replay.importCandidate.courses[0].id, existingCourse.id);
  assert.equal(replay.importCandidate.students[0].id, existingStudent.id);
  assert.deepEqual(clone(base), before);
});
