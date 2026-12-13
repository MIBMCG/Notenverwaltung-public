'use strict';
const { loadModules, localStorageStub } = require('./load');
const { createLockManagerStub } = require('./shared-session');
const sessions = new WeakMap();
// These historical storage tests model consecutive reopenings, not concurrent
// windows. Make that handover explicit and reuse one manager for the same bytes.
async function openStorageSession(options = {}) {
  const storage = options.storage || localStorageStub();
  const previous = sessions.get(storage);
  if (previous) await previous.Storage.lockSession();
  const lockManager = previous ? previous.lockManager : createLockManagerStub();
  const modules = loadModules({ ...options, storage, lockManager });
  const result = await modules.sessionCoordinator.acquire();
  if (result !== 'acquired') throw new Error('Synthetic sequential session could not acquire');
  sessions.set(storage, modules);
  return modules;
}

// Beschädigte Altbestände für Lesetests direkt anlegen. Die echte Einrichtung weist sie ab.
async function createLocalEncryptedFixture(modules, storage, json, password) {
  const portable = await modules.Storage._encryptJsonWithSalt(json, password);
  const [saltB64, ivB64, cipherB64] = portable.split(':');
  const payload = `${ivB64}:${cipherB64}`;
  storage.setItem('notenverwaltung_v1_salt', saltB64);
  storage.setItem('notenverwaltung_v1_encrypted', '1');
  storage.setItem('notenverwaltung_v1_state_enc', payload);
  return payload;
}

module.exports = { openStorageSession, createLocalEncryptedFixture };
