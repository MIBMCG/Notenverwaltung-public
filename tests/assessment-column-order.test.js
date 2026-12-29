const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEsmGraph } = require('./harness/load-esm-graph.js');
const { loadModules } = require('./harness/load.js');
const { buildCourseState, addAssessment } = require('./harness/fixtures.js');

test('stable automatic ordering, undated last, hidden manual slots and new columns', () => {
  const { orderAssessmentColumns, moveAssessmentColumn } = loadEsmGraph('src/domain/assessment-column-order.js').exports;
  const items = ['Z', 'Ä', 'Ä', 'A'].map((title, i) => ({ id: String(i), title,
    date: ['2026-03-01', '2026-02-01', '2026-02-01', '2026-02-30'][i] }));
  const order = preference => orderAssessmentColumns(items, preference, items).map(a => a.id).join('');
  assert.equal(order(), '0123');
  assert.equal(order({mode:'date-asc'}), '1203');
  assert.equal(order({mode:'date-desc'}), '0123');
  assert.equal(order({mode:'title-asc'}), '3120');
  assert.equal(order({mode:'title-desc'}), '0123');
  assert.equal(order({mode:'manual', manualIds:['2','1']}), '2103');
  assert.deepEqual([...moveAssessmentColumn(['A','H1','B','H2','C'], ['A','B','C'], 'C','A')], ['C','H1','A','H2','B']);
});

test('migration preserves empty valid scores and reversible zero, repairs local order and rejects corrupt imports', () => {
  const m = loadModules();
  const ctx = buildCourseState(m, { schemaMode:'uppersec', studentCount:4 });
  const a = addAssessment(m,ctx,{categoryId:ctx.categoryIds.oral,term:'2025-H2'});
  const scores = [['valid',null,null],['missing',null,null],['excused','0',null],['valid',null,0]];
  ctx.students.forEach(({id},i) => {
    const [status,valueRaw,valueNumeric] = scores[i];
    a.scores[id] = {status,valueRaw,valueNumeric};
  });
  const { validateImportedState } = loadEsmGraph('src/transfer/import-validation.js').exports;
  for (const order of [{mode:'bad'}, {mode:'manual',manualIds:[a.id,a.id]}, {mode:'manual',manualIds:['foreign']}]) {
    ctx.course.assessmentColumnOrder = order;
    assert.throws(() => validateImportedState(ctx.state), /Spalten/);
  }
  ctx.course.assessmentColumnOrder = {mode:'manual',manualIds:[a.id,'foreign',a.id]};
  const restored = m.DomainModel.ensureStateShape(JSON.parse(JSON.stringify(ctx.state)));
  assert.deepEqual([...restored.courses[0].assessmentColumnOrder.manualIds],[a.id]);
  scores[3][1] = '0';
  assert.deepEqual(ctx.students.map(({id}) => {
    const {status,valueRaw,valueNumeric} = restored.assessments[0].scores[id];
    return [status,valueRaw,valueNumeric];
  }), scores);
  const local = JSON.parse(JSON.stringify(restored));
  local.courses[0].assessmentColumnOrder.mode = 'title-desc';
  assert.equal(m.ImportMerge.mergeImportedStateIntoCurrent(local, restored).state.courses[0].assessmentColumnOrder.mode,'title-desc');
  assert.deepEqual([...m.ImportMerge.mergeImportedStateIntoCurrent(m.DomainModel.createEmptyState(), restored).state.courses[0].assessmentColumnOrder.manualIds],[a.id]);
});

test('Manuelle Übersicht behält zusammengehörige Spalten, auch bei ausgeblendeten Kategorien und H1/H2', () => {
  const { summaryColumnLayout } = loadEsmGraph('src/domain/assessment-column-order.js').exports;
  const groups = [
    { category: { id: 'm', name: 'Mündlich', part: 'AT' } },
    { category: { id: 's', name: 'Schriftlich', part: 'ST' } },
    { category: { id: 'x', name: 'Sonstiges', part: 'AT' } }
  ];
  const order = { summary: ['category:x', 'category:s', 'ST', 'category:m', 'AT'] };
  assert.deepEqual([...summaryColumnLayout(groups, null, 's').indices], [0, 3, 4, 1, 5, 6, 2]);
  assert.deepEqual([...summaryColumnLayout(groups, order, 's', true).indices], [4,5, 2,3, 8,9, 0,1, 6,7]);
  assert.deepEqual([...summaryColumnLayout(groups.slice(0, 2), order, 's').indices], [1, 4,5, 0, 2,3]);
});
