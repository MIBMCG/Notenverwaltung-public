'use strict';
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { openStorageSession, createLocalEncryptedFixture } = require('./harness/storage-session');
const { buildCourseState, addAssessment } = require('./harness/fixtures');
const { loadEsmGraph } = require('./harness/load-esm-graph');
const { loadGeneratedDashboardUi, findByText, findByAttribute } = require('./harness/dashboard-app');
const artifact = fs.readFileSync(path.join(__dirname, '..', 'Notenverwaltung.html'), 'utf8');
const PASSWORD = 'Synthetic-local-password-2026';
const IMPORT_PASSWORD = 'Synthetic-backup-password-2026';
const PAYLOAD = 'notenverwaltung_v1_state_enc';
const FLAG = 'notenverwaltung_v1_encrypted';
const bytes = storage => Object.fromEntries(storage._keys().sort().map(key => [key, storage.getItem(key)]));

function clickText(app, text) {
  const button = app.root._find(element => element.tagName === 'BUTTON' && element.textContent === text);
  assert.ok(button, `Button missing: ${text}`);
  return button.dispatch('click');
}

const originalButton = 'Verschlüsselten Originalbestand sichern';
const outputButton = 'Reparierte Kopie herunterladen';
const SALT = 'notenverwaltung_v1_salt';
const JOURNAL = 'notenverwaltung_v1_credential_journal';

async function repairStartup(kind = 'V1') {
  const source = await openStorageSession();
  const ctx = buildCourseState(source);
  addAssessment(source, ctx, {
    categoryId: ctx.categoryIds.written, date: '0207-03-11', term: kind === 'other' ? 'unknown' : '206-H2',
    termAssignment: 'auto'
  });
  const { storage } = source;
  const json = JSON.stringify(ctx.state);
  if (kind === 'V2') {
    const v2 = loadEsmGraph('src/infrastructure/recovery-envelope.js', {
      globals: { crypto, TextEncoder, TextDecoder, btoa, atob }
    }).exports;
    const created = await v2.createEnvelope(json, PASSWORD);
    storage.setItem(PAYLOAD, created.envelopeText);
    storage.setItem(SALT, 'v2-envelope');
    storage.setItem(FLAG, '1');
    v2.disposeEnvelopeSession(created.session);
  } else {
    await createLocalEncryptedFixture(source, storage, json, PASSWORD);
    if (kind === 'journal') storage.setItem(JOURNAL, JSON.stringify({
      format: 'notenverwaltung_credentials_v1', before: null, legacyHash: null,
      after: [storage.getItem(PAYLOAD), storage.getItem(SALT), '1']
    }));
  }
  await source.Storage.lockSession();
  const originalBytesBefore = bytes(storage);
  const app = await loadGeneratedDashboardUi({
    artifact, storage, useExistingStorage: true, password: kind === 'wrong' ? IMPORT_PASSWORD : PASSWORD
  });
  let expire;
  app.sandbox.setTimeout = (cb, ms) => { if (ms === 15 * 60 * 1000) expire = cb; return 1; };
  await app.start();
  assert.equal(app.Storage.hasSessionPassword(), false);
  assert.deepEqual(bytes(storage), originalBytesBefore);
  return { ...app, originalBytesBefore, expire: () => expire() };
}

async function readOriginal(app, kind = 'V1') {
  await clickText(app, originalButton);
  const original = await app.downloads[0].blob.text();
  assert.deepEqual(JSON.parse(original), {
    format: 'notenverwaltung_enc_v1', salt: app.originalBytesBefore[SALT], payload: app.originalBytesBefore[PAYLOAD]
  });
  const file = app.root._findById('term-repair-file');
  const selected = kind === 'different'
    ? await app.Storage.exportStateEncrypted(PASSWORD, await app.Storage.importStateEncryptedFromText(original, PASSWORD))
    : original;
  file.files = [new Blob([selected])];
  await file.dispatch('change');
  const password = app.root._findById('term-repair-password');
  password.value = kind === 'reauth' ? IMPORT_PASSWORD : PASSWORD;
  await clickText(app, 'Originalkopie prüfen');
  assert.equal(password.value, '');
  return original;
}

async function chooseDate(app) {
  const date = app.root._find(node => node.type === 'date');
  assert.ok(date, app.root.textContent);
  assert.equal(date.value, '');
  assert.match(app.root.textContent, /11\.03\.0207.*206-H2/);
  date.value = '2027-03-11';
  await date.dispatch('input');
  assert.match(app.root.textContent, /11\.03\.2027.*2026-H2/);
}

test('R01 – Reparatur nur an Kopie: verschlüsselte Kopie separat öffnen, Original unverändert und Sitzung gesperrt', async () => {
  const app = await repairStartup();
  const { originalBytesBefore } = app;
  assert.doesNotMatch(app.root.textContent, /Synthetische Leistung/);
  const original = await readOriginal(app);
  await chooseDate(app);
  await clickText(app, outputButton);
  assert.equal(app.downloads.length, 2);
  const output = await app.downloads[1].blob.text();
  assert.notEqual(app.downloads[0].filename, app.downloads[1].filename);
  assert.equal(JSON.parse(output).format, 'notenverwaltung_enc_v1');
  assert.doesNotMatch(output, /Synthetische Leistung/);
  const repaired = (await app.Storage.importStateEncryptedFromText(output, PASSWORD)).assessments[0];
  assert.equal(repaired.term, '2026-H2');
  assert.equal(repaired.date, '2027-03-11');
  assert.equal((await app.Storage.importStateEncryptedFromText(original, PASSWORD)).assessments[0].term, '206-H2');
  assert.equal(app.Storage.hasSessionPassword(), false);
  assert.doesNotMatch(app.root.textContent, /Synthetische Leistung/);
  const originalBytesAfter = bytes(app.storage);
  assert.deepEqual(originalBytesAfter, originalBytesBefore);
});

for (const kind of ['wrong', 'journal', 'V2', 'other', 'different', 'reauth', 'cancel', 'lock', 'pagehide', 'timeout', 'retry', 'changed', 'duringExport', 'changedDate', 'tamperedOutput']) {
  test('R01 – Reparatur nur an Kopie: keine Ausgabe bei ' + kind, async () => {
    const app = await repairStartup(kind);
    if (['wrong', 'journal', 'V2'].includes(kind)) {
      assert.equal(findByText(app.root, originalButton), null);
    } else {
      await readOriginal(app, kind);
      if (['different', 'reauth', 'other'].includes(kind)) {
        assert.equal(app.root._find(node => node.type === 'date'), null);
      } else {
        await chooseDate(app);
        const stale = findByText(app.root, outputButton);
        assert.ok(stale);
        if (kind === 'cancel') await clickText(app, 'Reparatur abbrechen');
        if (kind === 'lock') await app.Storage.lockSession();
        if (kind === 'pagehide') app.sandbox.window.dispatchEvent(new Event('pagehide'));
        if (kind === 'timeout') app.expire();
        if (kind === 'retry') await clickText(app, 'Erneut versuchen');
        if (kind === 'changed') app.storage.setItem(PAYLOAD, 'anderer Bestand');
        if (kind === 'duringExport') {
          const exporting = stale.dispatch('click');
          await clickText(app, 'Reparatur abbrechen');
          await exporting;
        }
        if (kind === 'changedDate') {
          const exporting = stale.dispatch('click');
          app.root._find(node => node.type === 'date').value = '2028-03-11';
          await exporting;
        }
        if (kind === 'tamperedOutput') {
          const encrypt = app.Storage.exportStateEncrypted;
          app.Storage.exportStateEncrypted = (password, state) => encrypt(password, { ...state, students: [] });
        }
        await stale.dispatch('click');
      }
    }
    assert.doesNotMatch(app.root.textContent, /Synthetische Leistung/);
    assert.equal(app.Storage.hasSessionPassword(), false);
    const repairedDownloads = app.downloads.filter(item => item.filename !== 'notenverwaltung_original.enc.json').length;
    assert.equal(repairedDownloads, 0);
    if (kind !== 'changed') assert.deepEqual(bytes(app.storage), app.originalBytesBefore);
  });
}

for (const kind of ['integrity', 'format', 'technical', 'content']) {
  test(`shipped HTML displays a distinct safe ${kind} diagnosis with no password retry`, async () => {
    const source = await openStorageSession();
    await source.Storage.enableEncryption(PASSWORD, source.DomainModel.createEmptyState());
    await source.Storage.lockSession();
    if (kind === 'integrity') source.storage.removeItem(FLAG);
    if (kind === 'format') source.storage.setItem(PAYLOAD, 'broken-format');
    if (kind === 'content') {
      const [salt, iv, cipher] = (await source.Storage._encryptJsonWithSalt('null', PASSWORD)).split(':');
      source.storage.setItem('notenverwaltung_v1_salt', salt);
      source.storage.setItem(PAYLOAD, `${iv}:${cipher}`);
    }
    const app = await loadGeneratedDashboardUi({ artifact, storage: source.storage, useExistingStorage: true, password: PASSWORD });
    let retries = 0, writes = 0;
    app.sandbox.window.confirm = () => { retries++; return false; };
    for (const method of ['setItem', 'removeItem']) {
      const original = app.storage[method].bind(app.storage);
      app.storage[method] = (...args) => { writes++; return original(...args); };
    }
    if (kind === 'technical') app.sandbox.crypto = {
      getRandomValues: crypto.getRandomValues.bind(crypto),
      subtle: { importKey: async () => { throw new DOMException('Synthetic secret provider detail', 'NotSupportedError'); } }
    };
    const before = bytes(app.storage);
    await app.start();
    assert.ok(findByText(app.root, 'Anwendung konnte nicht gestartet werden'));
    const expected = { integrity: /unvollständig oder widersprüchlich/, format: /Format der verschlüsselten Daten/, technical: /kryptografische Verarbeitung ist technisch/, content: /gespeicherten Daten konnten nicht gelesen/ }[kind];
    assert.match(app.root.textContent, expected);
    assert.doesNotMatch(app.root.textContent, /Synthetic secret provider detail/);
    assert.equal(retries, 0);
    assert.equal(writes, 0);
    assert.deepEqual(bytes(app.storage), before);
    assert.equal(app.Storage.hasSessionPassword(), false);
    await app.Storage.lockSession();
  });
}

for (const format of ['raw-portable', 'structured']) {
  test(`shipped HTML imports ${format} with its own password and keeps the configured local password`, async () => {
    const source = await openStorageSession();
    const state = source.DomainModel.createEmptyState();
    state.settings.schoolProfile = { name: 'Synthetic imported school', logoMode: 'none', logoDataUrl: '' };
    const backup = format === 'raw-portable'
      ? await source.Storage._encryptJsonWithSalt(JSON.stringify(state), IMPORT_PASSWORD)
      : await source.Storage.exportStateEncrypted(IMPORT_PASSWORD, state);
    const app = await loadGeneratedDashboardUi({ artifact, encrypted: false, password: PASSWORD });
    const alerts = [];
    app.sandbox.window.alert = message => alerts.push(String(message));
    app.sandbox.window.confirm = () => true;
    await app.start();
    await require('./harness/recovery-flow').completeSetup(app, app.root._find(node => node.tagName === 'BUTTON' && node.textContent === 'Verschlüsselung jetzt einrichten'), PASSWORD);
    await clickText(app, 'Import / Export');
    findByAttribute(app.root, 'id', 'json-import-merge-checkbox').checked = false;
    const input = findByAttribute(app.root, 'id', 'json-import-file');
    let reader;
    app.sandbox.FileReader = class { readAsText() { reader = this; } };
    input.files = [{ name: 'SYNTHETIC.enc.json' }];
    await input.dispatch('change');
    app.sandbox.window.promptPassword = async () => IMPORT_PASSWORD;
    await reader.onload({ target: { result: backup } });
    assert.ok(alerts.some(message => message.startsWith('Import erfolgreich')));
    assert.equal((await app.Storage.loadState()).settings.schoolProfile.name, 'Synthetic imported school');
    await clickText(app, 'Backup');
    assert.equal(app.downloads.length, 1);
    const exported = await app.downloads[0].blob.text();
    await assert.rejects(app.Storage.importStateEncryptedFromText(exported, IMPORT_PASSWORD));
    assert.equal((await app.Storage.importStateEncryptedFromText(exported, PASSWORD)).settings.schoolProfile.name, 'Synthetic imported school');
    await app.Storage.lockSession();
    app.sandbox.window.confirm = () => false;
    app.sandbox.window.promptPassword = async () => IMPORT_PASSWORD;
    await clickText(app, 'Entsperren');
    assert.equal(app.Storage.hasSessionPassword(), false);
    app.sandbox.window.promptPassword = async () => PASSWORD;
    await clickText(app, 'Entsperren');
    assert.equal(app.Storage.hasSessionPassword(), true);
    await app.Storage.lockSession();
    await source.Storage.lockSession();
  });
}
