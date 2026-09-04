// test/remibot.test.js - AUTOMATED TEST SUITE FOR REMIBOT NEXT
const { test, describe } = require('node:test');
const assert = require('node:assert');

const registry = require('../commands/init');
const { ROLES, hasPermission, normalizeJidNumber } = require('../permissions/auth');
const { SystemRepository, SchoolRepository, atomicWriteJsonSync, safeReadJsonSync } = require('../database/repository');
const { extractDeadline, extractSubject } = require('../school/utils/schoolUtils');
const { UI } = require('../ui/designSystem');

describe('RemiBot Next Test Suite', () => {

  test('Command Registry holds all migrated commands and aliases', () => {
    assert.strictEqual(typeof registry.findCommand('menu'), 'object');
    assert.strictEqual(typeof registry.findCommand('help'), 'object');
    assert.strictEqual(typeof registry.findCommand('roster'), 'object');
    assert.strictEqual(typeof registry.findCommand('jadwal'), 'object');
    assert.strictEqual(typeof registry.findCommand('upload'), 'object');
    assert.strictEqual(typeof registry.findCommand('bc'), 'object');
    assert.strictEqual(typeof registry.findCommand('copilot'), 'object');
    assert.strictEqual(typeof registry.findCommand('toanime'), 'object');
  });

  test('Authorization System enforces role hierarchy', async () => {
    assert.strictEqual(normalizeJidNumber('628123456789@s.whatsapp.net'), '628123456789');
    
    // Default user meets USER role
    const userPerm = await hasPermission(null, '628999999999@s.whatsapp.net', ROLES.USER);
    assert.strictEqual(userPerm, true);

    // Default user denied for OWNER role
    const ownerPerm = await hasPermission(null, '628999999999@s.whatsapp.net', ROLES.OWNER);
    assert.strictEqual(ownerPerm, false);
  });

  test('Atomic Database Operations prevent corruption', () => {
    const testPath = './data/test_atomic.json';
    const testData = { id: 101, status: 'ok' };

    const success = atomicWriteJsonSync(testPath, testData);
    assert.strictEqual(success, true);

    const read = safeReadJsonSync(testPath);
    assert.strictEqual(read.id, 101);
  });

  test('School Utils extracts subject and deadline accurately', () => {
    const subject = extractSubject('Tugas Matematika bab 3');
    assert.strictEqual(subject, 'Matematika');

    const deadline = extractDeadline('Tugas deadline 25/12/2026');
    assert.notStrictEqual(deadline, null);
    assert.strictEqual(deadline.getFullYear(), 2026);
    assert.strictEqual(deadline.getMonth(), 11); // December is month 11
    assert.strictEqual(deadline.getDate(), 25);
  });

  test('UI Design System generates formatted card and alert text', () => {
    const alert = UI;
    assert.strictEqual(typeof alert.sendError, 'function');
    assert.strictEqual(typeof alert.sendButtons, 'function');
    assert.strictEqual(typeof alert.sendList, 'function');
  });
});
