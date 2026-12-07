#!/usr/bin/env node
// Tests for scripts/guards/licenses.mjs. Runs in CI (through run-all.sh) and locally:
//   node scripts/guards/test-licenses.mjs

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLockfile, licenseAllowed } from './licenses.mjs';

const script = fileURLToPath(new URL('./licenses.mjs', import.meta.url));

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log(`NOT OK: ${name}\n  ${error.message.split('\n').join('\n  ')}\n`);
  }
}

test('common permissive licenses are allowed', () => {
  for (const l of ['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'BlueOak-1.0.0']) {
    assert.ok(licenseAllowed(l), l);
  }
});

test('licenses incompatible with the AGPL, or unknown, are refused', () => {
  for (const l of ['SSPL-1.0', 'BUSL-1.1', 'CC-BY-NC-4.0', 'Commons-Clause', 'UNLICENSED', 'SEE LICENSE IN LICENSE.txt', 'GPL-2.0-only']) {
    assert.equal(licenseAllowed(l), false, l);
  }
});

test('a missing or empty license is refused', () => {
  assert.equal(licenseAllowed(undefined), false);
  assert.equal(licenseAllowed(''), false);
  assert.equal(licenseAllowed('   '), false);
});

test('OR needs one allowed choice', () => {
  assert.ok(licenseAllowed('(MIT OR GPL-2.0-only)'));
  assert.ok(licenseAllowed('SSPL-1.0 OR Apache-2.0'));
  assert.equal(licenseAllowed('(SSPL-1.0 OR BUSL-1.1)'), false);
});

test('AND needs every part allowed', () => {
  assert.ok(licenseAllowed('(MIT AND BSD-3-Clause)'));
  assert.equal(licenseAllowed('(MIT AND SSPL-1.0)'), false);
});

test('nested expressions work', () => {
  assert.ok(licenseAllowed('(MIT AND (ISC OR SSPL-1.0))'));
  assert.equal(licenseAllowed('(MIT AND (BUSL-1.1 OR SSPL-1.0))'), false);
});

test('expressions it cannot read are refused', () => {
  for (const l of ['(MIT', 'MIT)', 'MIT AND', 'OR MIT', 'MIT ISC', 'Apache-2.0 WITH LLVM-exception']) {
    assert.equal(licenseAllowed(l), false, l);
  }
});

// A synthetic registry tarball and hash, so entries pass the source checks unless a case changes them.
const pkg = (license, extra = {}) => ({
  license,
  resolved: 'https://registry.npmjs.org/x/-/x-1.0.0.tgz',
  integrity: 'sha512-AAAA',
  ...extra,
});
const lock = (packages) => ({ lockfileVersion: 3, packages: { '': { name: 'poliforge', workspaces: ['apps/api'] }, ...packages } });

test('a lockfile of allowed licenses passes, skipping our own project and workspace links', () => {
  const r = checkLockfile(
    lock({
      'node_modules/@poliforge/api': { link: true, resolved: 'apps/api' },
      'apps/api': { license: 'AGPL-3.0-or-later' },
      'node_modules/a': pkg('MIT'),
    }),
  );
  assert.deepEqual(r.problems, []);
  assert.equal(r.count, 1);
});

test('AGPL is not allowed for dependencies, only for our own workspaces', () => {
  const r = checkLockfile(lock({ 'node_modules/agpl': pkg('AGPL-3.0-or-later') }));
  assert.match(r.problems.join('\n'), /node_modules\/agpl: license "AGPL-3.0-or-later" is not on the allowed list/);
});

test('a link to something other than a workspace is checked', () => {
  const r = checkLockfile(lock({ 'node_modules/local': { link: true, resolved: '../elsewhere' } }));
  assert.match(r.problems.join('\n'), /node_modules\/local: license null/);
});

test('a package from outside the npm registry fails', () => {
  for (const resolved of ['https://evil.example.com/x.tgz', 'git+ssh://git@example.com/x.git', 'file:../x', undefined]) {
    const r = checkLockfile(lock({ 'node_modules/x': pkg('MIT', { resolved }) }));
    assert.match(r.problems.join('\n'), /not the npm registry/, String(resolved));
  }
});

test('a registry look-alike host fails', () => {
  const r = checkLockfile(lock({ 'node_modules/x': pkg('MIT', { resolved: 'https://registry.npmjs.org.evil.example/x.tgz' }) }));
  assert.match(r.problems.join('\n'), /not the npm registry/);
});

test('a package without a sha512 integrity hash fails', () => {
  for (const integrity of [undefined, 'sha1-AAAA', '']) {
    const r = checkLockfile(lock({ 'node_modules/x': pkg('MIT', { integrity }) }));
    assert.match(r.problems.join('\n'), /no sha512 integrity hash/, String(integrity));
  }
});

test('a package with a refused or missing license fails, naming it', () => {
  const r = checkLockfile(lock({ 'node_modules/bad': pkg('SSPL-1.0'), 'node_modules/none': pkg(undefined) }));
  assert.equal(r.problems.length, 2);
  assert.match(r.problems.join('\n'), /node_modules\/bad: license "SSPL-1.0"/);
  assert.match(r.problems.join('\n'), /node_modules\/none: license null/);
});

test('licenses worth noticing are reported as notes', () => {
  const r = checkLockfile(lock({ 'node_modules/css': pkg('MPL-2.0') }));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.notes, ['node_modules/css: MPL-2.0']);
});

test('a license id that only contains a noted one is not noted', () => {
  const r = checkLockfile(lock({ 'node_modules/x': pkg('MIT'), 'node_modules/y': pkg('(MIT OR MPL-2.0)') }));
  assert.deepEqual(r.notes, ['node_modules/y: (MIT OR MPL-2.0)']);
});

test('a package with an install script is named in a note', () => {
  const r = checkLockfile(lock({ 'node_modules/native': pkg('MIT', { hasInstallScript: true }) }));
  assert.deepEqual(r.problems, []);
  assert.match(r.notes.join('\n'), /node_modules\/native: has an install script/);
});

test('a lockfile with nothing to check fails', () => {
  assert.notDeepEqual(checkLockfile(lock({})).problems, []);
  assert.notDeepEqual(checkLockfile({ lockfileVersion: 1, dependencies: {} }).problems, []);
  assert.notDeepEqual(checkLockfile(null).problems, []);
});

// The command line, the way CI runs it.
const dir = mkdtempSync(join(tmpdir(), 'licenses-'));
const run = () => spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });
try {
  test('the command fails when package-lock.json is missing', () => {
    const r = run();
    assert.equal(r.status, 1);
    assert.match(r.stderr, /could not read package-lock\.json/);
  });

  test('the command fails when package-lock.json is not JSON', () => {
    writeFileSync(join(dir, 'package-lock.json'), '{ not json');
    assert.equal(run().status, 1);
  });

  test('the command fails on a refused license and passes a clean lockfile', () => {
    writeFileSync(join(dir, 'package-lock.json'), JSON.stringify(lock({ 'node_modules/bad': pkg('SSPL-1.0') })));
    assert.equal(run().status, 1);
    writeFileSync(join(dir, 'package-lock.json'), JSON.stringify(lock({ 'node_modules/ok': pkg('MIT') })));
    const r = run();
    assert.equal(r.status, 0, r.stderr);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`test-licenses: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
