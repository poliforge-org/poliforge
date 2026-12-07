#!/usr/bin/env node
// Tests for scripts/guards/bundle-secrets.mjs. Runs in CI (through run-all.sh) and locally:
//   node scripts/guards/test-bundle-secrets.mjs
//
// The full check runs with a stand-in for the Vite build: a small Node script that writes files
// into a throwaway dist folder, optionally copying an environment variable into them. That proves
// the canaries really reach the build, and that every way of checking nothing (a failed build, an
// empty build, a stale build) fails. Each case gets its own folder, so cases can't affect each
// other.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CANARY_PREFIX, canaryEnv, envNames, findLeaks, listFiles, runCheck } from './bundle-secrets.mjs';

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

const work = mkdtempSync(join(tmpdir(), 'bundle-secrets-'));
let n = 0;
/** A fresh folder for one case, holding a .env.example with synthetic names. */
function caseDir(envExample = '# Synthetic\nHOST=127.0.0.1\nAPI_KEY=replace-me\n') {
  n += 1;
  const dir = join(work, `case${n}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '.env.example'), envExample);
  return dir;
}
/**
 * A stand-in build: writes index.html and assets/app.js into `dist`. If `leak` names a variable,
 * its value (from the environment the check passes in) is written into app.js, as a Vite `define`
 * would. `exit` sets the build's exit code; `write: false` builds nothing.
 */
function stubBuild(dist, { leak, exit = 0, write = true } = {}) {
  const script = `
    const fs = require('node:fs'), path = require('node:path');
    const dist = ${JSON.stringify(dist)};
    if (${JSON.stringify(write)}) {
      fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
      fs.writeFileSync(path.join(dist, 'index.html'), '<html></html>');
      const leaked = ${JSON.stringify(leak ?? null)};
      fs.writeFileSync(path.join(dist, 'assets', 'app.js'), 'const v = ' + JSON.stringify(leaked ? process.env[leaked] : 'clean') + ';');
    }
    process.exit(${exit});`;
  return { command: process.execPath, args: ['-e', script] };
}
const check = (dir, buildOptions) => {
  const distDir = join(dir, 'dist');
  return runCheck({ envExamplePath: join(dir, '.env.example'), distDir, build: stubBuild(distDir, buildOptions) });
};

try {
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

  test('a clean build passes', () => {
    const r = check(caseDir());
    assert.equal(r.code, 0, r.errors.join('\n'));
    assert.match(r.message, /none of the 2 variable/);
  });

  test('a value copied into the bundle fails, naming the variable', () => {
    const r = check(caseDir(), { leak: 'API_KEY' });
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /app\.js contains the value of API_KEY/);
  });

  test('every listed variable gets a canary, not just the first', () => {
    const r = check(caseDir(), { leak: 'HOST' });
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /value of HOST/);
  });

  test('a failed build fails', () => {
    const r = check(caseDir(), { exit: 1 });
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /the web build failed/);
  });

  test('a build that produces nothing fails', () => {
    const r = check(caseDir(), { write: false });
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /produced nothing/);
  });

  test('a stale build left from before is deleted, not checked', () => {
    const dir = caseDir();
    mkdirSync(join(dir, 'dist'), { recursive: true });
    writeFileSync(join(dir, 'dist', 'old.js'), 'clean, from an earlier build');
    const r = check(dir, { write: false });
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /produced nothing/);
  });

  test('an .env.example with no variables fails', () => {
    const r = check(caseDir('# nothing here\n'));
    assert.equal(r.code, 1);
    assert.match(r.errors.join('\n'), /lists no variables/);
  });

  test('finds a value in a source map or other non-JS file', () => {
    const dir = caseDir();
    mkdirSync(join(dir, 'out'));
    writeFileSync(join(dir, 'out', 'app.js.map'), `{"sourcesContent":["${CANARY_PREFIX}API_KEY"]}`);
    assert.equal(findLeaks(join(dir, 'out'), [`${CANARY_PREFIX}API_KEY`]).length, 1);
  });

  test('a leaked name alone is not a leaked value', () => {
    const dir = caseDir();
    mkdirSync(join(dir, 'out'));
    writeFileSync(join(dir, 'out', 'a.js'), 'const name = "API_KEY";');
    assert.deepEqual(findLeaks(join(dir, 'out'), [`${CANARY_PREFIX}API_KEY`]), []);
  });

  test('lists files in nested folders', () => {
    const dir = caseDir();
    mkdirSync(join(dir, 'out', 'a', 'b'), { recursive: true });
    writeFileSync(join(dir, 'out', 'a', 'b', 'c.js'), '');
    assert.equal(listFiles(join(dir, 'out')).length, 1);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`test-bundle-secrets: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
