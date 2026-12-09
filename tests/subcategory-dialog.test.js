'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readSourceLines, extractFunction } = require('./harness/extract');
const { createStartDocument } = require('./harness/start-dom');

function setup() {
  const { document } = createStartDocument();
  const sub = { id: 's', name: 'Test', weightPercent: 40 };
  const category = { id: 'c', name: 'Kategorie', subcategories: [sub] };
  const state = { settings: { categories: [category] } };
  const alerts = [];
  let commits = 0;
  vm.runInNewContext(extractFunction(readSourceLines(), 'editSubcategories') + '\neditSubcategories(category);', {
    document, category, state, window: { alert: m => alerts.push(m) },
    commitStateChange: async fn => { commits++; fn(state); }
  });
  return { document, sub, alerts, commits: () => commits };
}

test('invalid subcategory weights keep the confirmed weight and perform no write', async () => {
  const ui = setup();
  const weight = () => ui.document.body._find(el => el.type === 'number');
  for (const val of ['120', '-1', '1.5', '', 'Infinity']) {
    weight().value = val;
    await weight().dispatch('change');
    assert.equal(ui.commits(), 0, val);
    assert.equal(ui.sub.weightPercent, 40);
    assert.equal(Number(weight().value), 40);
  }
  assert.equal(ui.alerts.length, 5);
  for (const val of [0, 100]) {
    weight().value = String(val);
    await weight().dispatch('change');
    assert.equal(ui.sub.weightPercent, val);
  }
});

test('subcategory controls open in a named native modal dialog', () => {
  const { document } = setup();
  const dialog = document.querySelector('dialog');
  assert.ok(dialog?.open);
  assert.match(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent, /Kategorie/);
});
