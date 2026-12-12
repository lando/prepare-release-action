'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {test} = require('node:test');
const updateLockfileRoot = require('../utils/update-lockfile-root');

const fixture = t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-release-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  return path.join(dir, 'package-lock.json');
};

const dependency = {version: '1.0.0', integrity: 'sha512-example'};
const packages = {'node_modules/example': dependency, 'packages/child': {version: '1.0.0'}};

for (const lockfileVersion of [2, 3]) {
  test(`only changes the v${lockfileVersion} root before bump updates the top-level version`, t => {
    const file = fixture(t);
    const root = {name: 'app', version: '1.0.0', dependencies: {example: '^1'}};
    const lock = {version: '1.0.0', lockfileVersion, packages: {'': root, ...packages}};
    if (lockfileVersion === 2) lock.dependencies = {example: dependency};
    fs.writeFileSync(file, JSON.stringify(lock, null, 2) + '\n');

    updateLockfileRoot(file, '2.0.0-rc.1');

    root.version = '2.0.0-rc.1';
    assert.equal(fs.readFileSync(file, 'utf8'), JSON.stringify(lock, null, 2) + '\n');
  });
}

test('does not add a root to v1 or rootless lockfiles', t => {
  const file = fixture(t);
  for (const lock of [{lockfileVersion: 1, dependencies: {example: dependency}}, {lockfileVersion: 3, packages}]) {
    const original = JSON.stringify(lock);
    fs.writeFileSync(file, original);
    updateLockfileRoot(file, '2.0.0');
    assert.equal(fs.readFileSync(file, 'utf8'), original);
  }
});

test('does not create a missing lockfile', t => {
  const file = fixture(t);
  updateLockfileRoot(file, '2.0.0');
  assert.equal(fs.existsSync(file), false);
});

test('preserves lockfile indentation and line endings', t => {
  const file = fixture(t);
  const original = JSON.stringify({packages: {'': {version: '1.0.0'}}}, null, '\t').replace(/\n/g, '\r\n');
  fs.writeFileSync(file, original);
  updateLockfileRoot(file, '2.0.0');
  assert.equal(fs.readFileSync(file, 'utf8'), original.replace('1.0.0', '2.0.0'));
});
