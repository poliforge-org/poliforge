#!/usr/bin/env node
// Tests for scripts/guards/bundle-secrets.mjs. Runs in CI (through run-all.sh) and locally:
//   node scripts/guards/test-bundle-secrets.mjs
//
// They test the parts that decide pass or fail (reading names, making canaries, finding them in
// files) on throwaway folders. The full check, which runs a real Vite build, runs in the stack CI.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CANARY_PREFIX, canaryEnv, countFiles, envNames, findLeaks } from './bundle-secrets.mjs';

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

test('reads variable names and skips comments and blank lines', () => {
  const text = '# A comment\nHOST=127.0.0.1\n\n  PORT = 3000\nexport API_KEY=replace-me\n# OLD_KEY=x\nnot a line\n';
  assert.deepEqual(envNames(text), ['HOST', 'PORT', 'API_KEY']);
});

test('reads Windows line endings', () => {
  assert.deepEqual(envNames('A=1\r\nB=2\r\n'), ['A', 'B']);
});

test('makes one distinctive canary per variable', () => {
  assert.deepEqual(canaryEnv(['A', 'B']), { A: `${CANARY_PREFIX}A`, B: `${CANARY_PREFIX}B` });
});

const work = mkdtempSync(join(tmpdir(), 'bundle-secrets-'));
try {
  const dist = join(work, 'dist');
  mkdirSync(join(dist, 'assets'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), '<html></html>');
  writeFileSync(join(dist, 'assets', 'clean.js'), 'console.log("hello")');
  const canaries = Object.values(canaryEnv(['API_KEY', 'PORT']));

  test('a clean build has no leaks', () => {
    assert.deepEqual(findLeaks(dist, canaries), []);
  });

  test('finds a leaked value in a nested file, naming it', () => {
    writeFileSync(join(dist, 'assets', 'leak.js'), `const k = "${CANARY_PREFIX}API_KEY";`);
    const leaks = findLeaks(dist, canaries);
    assert.equal(leaks.length, 1);
    assert.match(leaks[0].path, /leak\.js$/);
    assert.deepEqual(leaks[0].found, [`${CANARY_PREFIX}API_KEY`]);
  });

  test('finds a value in a source map or other non-JS file', () => {
    writeFileSync(join(dist, 'assets', 'app.js.map'), `{"sourcesContent":["${CANARY_PREFIX}PORT"]}`);
    assert.ok(findLeaks(dist, canaries).some((l) => l.path.endsWith('app.js.map')));
  });

  test('a leaked name alone is not a leaked value', () => {
    const named = join(work, 'named');
    mkdirSync(named);
    writeFileSync(join(named, 'a.js'), 'const name = "API_KEY";');
    assert.deepEqual(findLeaks(named, canaries), []);
  });

  test('counts files, so an empty build is detectable', () => {
    const empty = join(work, 'empty');
    mkdirSync(join(empty, 'assets'), { recursive: true });
    assert.equal(countFiles(empty), 0);
    assert.ok(countFiles(dist) >= 2);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`test-bundle-secrets: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
