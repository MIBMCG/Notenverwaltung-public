'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEsmGraph } = require('./harness/load-esm-graph.js');
const { createGradingLogic } = loadEsmGraph('src/domain/grading-logic.js').exports;
const grading = createGradingLogic({ now: () => new Date('2027-03-15') });
const term = '2026-H2';

function example(courseType = 'basic', qualificationYear = 'q1-q2') {
  const course = {
    schemaMode: 'uppersec',
    upperSecContext: { courseType, qualificationYear },
    enrollments: [{ studentId: 's', writtenExamSubjectQ4: true }],
    partGradeOverrides: []
  };
  const settings = {
    categories: [
      { id: 'm', name: 'Gespräch', part: 'AT' },
      { id: 'x', name: 'Versuch', part: 'AT' },
      { id: 'k', name: 'Kursarbeit', part: 'ST' }
    ],
    categoryRoles: { upperSecWrittenCategoryId: 'k' }
  };
  const assessments = [];
  function score(categoryId, value, weight = 1) {
    assessments.push({ categoryId, weight, term, scores: { s: { valueRaw: String(value), status: 'valid' } } });
  }
  function template(m, x, k) {
    course.weightTemplateId = 'choice';
    const items = Object.entries({ m, x, k }).map(([categoryId, weightPercent]) => ({ categoryId, weightPercent }));
    settings.weightTemplates = [{ id: 'choice', items }];
  }
  const parts = options => grading.computePartGrades(assessments, course, 's', settings, term, options);
  const overall = options => grading.computeWeightedOverallForAssessments(assessments, course, 's', settings, term, options);
  return { course, settings, score, template, parts, overall };
}

test('GK ohne Vorlage rundet erst den gemeinsamen AT und wertet genau ein Drittel ST', () => {
  const { score, overall, parts } = example();
  score('m', 9);
  score('m', 10);
  score('x', 11);
  score('k', 14);
  score('k', 15);
  assert.equal(overall(), 35 / 3);
  const { AT, ST } = parts();
  assert.equal(AT.average, 10.25);
  assert.equal(AT.value, 10);
  assert.equal(AT.weight, 2 / 3);
  assert.equal(ST.average, 14.5);
  assert.equal(ST.value, 15);
  assert.equal(ST.weight, 1 / 3);
});

test('Leere Kategorien verändern keine Teilgewichte, leere Teile liefern keinen Wert', () => {
  const { course, score, template, overall, parts } = example('advanced');
  template(35, 25, 40);
  course.partGradeOverrides.push({ term, studentId: 's', part: 'ST', value: 0 });
  assert.equal(overall(), null);
  score('m', 10);
  assert.equal(overall(), 10);
  assert.equal(parts().ST.manual, false);
  assert.equal(parts().ST.automatic, null);
  assert.equal(parts().ST.value, null);
  assert.equal(parts().AT.weight, 1);
  score('k', 15);
  assert.equal(overall(), 6);
  assert.equal(parts().ST.manual, true);
  assert.equal(parts().ST.automatic, 15);
  assert.equal(parts().ST.average, 15);
  assert.equal(parts().ST.weight, 0.4);
  assert.equal(overall({ ignoreOverrides: true }), 12);
});

test('Q4 schließt jeden ST ohne Klausur aus und erzwingt mit Klausur genau ein Drittel', () => {
  const { course, settings, score, template, parts, overall } = example('basic', 'q3-q4');
  template(40, 10, 50);
  settings.categories[1].part = 'ST';
  score('x', 6);
  score('k', 12);
  score('m', 8);
  assert.equal(overall(), 9);
  assert.equal(parts().ST.average, 11);
  assert.equal(parts().ST.weight, 1 / 3);
  course.enrollments[0].writtenExamSubjectQ4 = false;
  assert.equal(overall(), 8);
  assert.equal(parts().ST.average, null);
  assert.equal(parts().ST.weight, 0);
});

test('Q4 berücksichtigt auch einen in der Vorlage ausgelassenen Teil gleichgewichtet', () => {
  const { score, template, overall } = example('advanced', 'q3-q4');
  score('m', 9);
  score('x', 11);
  score('k', 4);
  template(50, 50, 0);
  assert.equal(overall(), 8);
  template(0, 0, 100);
  assert.equal(overall(), 8);
});

test('Q4 nutzt eine Klausur mit Nullgewicht nur bei sonst leerem ST und bestehender Klausurpflicht', () => {
  const { course, settings, score, template, parts, overall } = example('basic', 'q3-q4');
  settings.categories[1].part = 'ST';
  template(60, 40, 0);
  score('m', 14);
  score('k', 2);
  assert.equal(overall(), 10);
  assert.equal(parts().ST.average, 2);
  assert.equal(parts().ST.weight, 1 / 3);
  course.enrollments[0].writtenExamSubjectQ4 = false;
  assert.equal(overall(), 14);
  assert.equal(parts().ST.value, null);
  course.enrollments[0].writtenExamSubjectQ4 = true;
  course.upperSecContext.qualificationYear = 'q1-q2';
  assert.equal(overall(), 14);
  course.upperSecContext.qualificationYear = 'q3-q4';
  score('x', 0);
  assert.equal(parts().ST.average, 0);
  assert.equal(overall(), 28 / 3);
});

test('Q4 nutzt bei leerem gewichtetem AT nur die aktiven benoteten AT-Kategorien', () => {
  const { settings, score, template, parts, overall } = example('advanced', 'q3-q4');
  template(0, 60, 40);
  settings.categories.push({ id: 'outside', part: 'AT' }, { id: 'inactive', part: 'AT', active: false });
  score('m', 12);
  score('outside', 14);
  score('inactive', 1);
  score('k', 4);
  assert.equal(parts().AT.average, 13);
  assert.equal(overall(), 10);
  score('x', 10);
  assert.equal(parts().AT.average, 10);
  assert.equal(overall(), 8);
});

test('Berliner Standard behält sein Drittel bei inaktiver oder umgruppierter Kategorie', () => {
  const { course, settings, score, template, parts } = example();
  template(56.67, 10, 33.33);
  course.weightTemplateId = settings.weightTemplates[0].id = 'wt_berlin_sekii_one_exam';
  score('m', 11);
  score('x', 7);
  score('k', 5);
  settings.categories[1].active = false;
  assert.equal(parts().overall, 9);
  const context = () => grading.resolveUpperSecGradingContext(course, 's', term, settings);
  assert.equal(context().recommendedWeightTemplateId, course.weightTemplateId);
  settings.categories[1].active = true;
  settings.categories[1].part = 'ST';
  assert.equal(parts().ST.weight, 1 / 3);
  assert.equal(parts().ST.value, 5);
  assert.equal(parts().overall, 9);
  settings.weightTemplates[0].items.splice(1, 1);
  assert.equal(parts().overall, 9);
  assert.equal(context().recommendedWeightTemplateId, course.weightTemplateId);
});

test('Eine umgewichtete Vorlage berücksichtigt alle ST-Kategorien beim Empfehlungsvergleich', () => {
  const { course, settings, score, template, parts } = example();
  template(50, 16.67, 33.33);
  course.weightTemplateId = settings.weightTemplates[0].id = 'wt_berlin_sekii_one_exam';
  settings.categories[1].part = 'ST';
  score('m', 10);
  score('k', 4);
  const context = grading.resolveUpperSecGradingContext(course, 's', term, settings);
  assert.equal(parts().ST.weight, 0.5);
  assert.equal(context.isWeightingDeviation, true);
  assert.equal(context.recommendedWeightTemplateId, null);
});

test('Sek I rundet Halbwerte trotz Gleitkommafehlern, berücksichtigt nur passende Festlegungen', () => {
  const { course, settings, score, overall, parts } = example();
  course.schemaMode = 'grades';
  score('m', 2, 0.1);
  score('m', 3, 0.1);
  score('k', 4);
  course.partGradeOverrides.push(
    { term: '2026-H1', studentId: 's', part: 'AT', value: 4 },
    { term, studentId: 't', part: 'ST', value: 5 }
  );
  assert.equal(overall(), 3.5);
  settings.gradeMapping = { '2': 2.4999999999999996, '3': 2.4999999999999996 };
  assert.equal(parts().AT.value, 3);
  settings.gradeMapping = { '2': 2.4999, '3': 2.4999 };
  assert.equal(parts().AT.value, 2);
});

test('Dezimalgewichte ergeben unabhängig von Reihenfolge und Anzahl dieselbe Rundung', () => {
  for (const reverse of [false, true]) {
    const { course, score, parts } = example();
    course.schemaMode = 'grades';
    for (const grade of reverse ? [1, 4] : [4, 1]) {
      for (let i = 0; i < 18; i++) score('m', grade, 1.7);
    }
    assert.equal(parts().AT.value, 3);
    score('m', 1, 0.00001);
    assert.equal(parts().AT.value, 2, 'unter 2,5 auch bei Anzeige 2,50');
  }
  const { score, parts } = example();
  for (let i = 0; i < 52; i++) score('m', i % 2 ? 6 : 7, 1.2);
  assert.equal(parts().AT.value, 7);
});
