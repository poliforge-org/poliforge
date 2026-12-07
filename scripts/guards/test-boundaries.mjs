#!/usr/bin/env node
// Tests for scripts/guards/boundaries.mjs. Runs in CI (through run-all.sh) and locally:
//   node scripts/guards/test-boundaries.mjs
//
// Every rule has cases that must fail, next to cases that must pass. The last cases run the
// guard in throwaway git repositories, the way CI runs it, including the cases where it has
// nothing to check and must fail rather than pass.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGISTRY_PATH, checkFiles, checkRegistry } from './boundaries.mjs';

const guard = fileURLToPath(new URL('./boundaries.mjs', import.meta.url));

// A synthetic registry: the hosts are reserved example names, not real services.
const registry = {
  sources: [
    { name: 'Example Bills', module: 'packages/sources/example-bills', hosts: ['bills.example.org'] },
    { name: 'Example Geo', module: 'packages/sources/example-geo', hosts: ['geo.example.net', 'maps.example.net'] },
  ],
  database: { module: 'packages/db', packages: ['pg', 'drizzle-orm'] },
};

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
const problemsFor = (files) => checkFiles(new Map(Object.entries(files)), registry);
const expectClean = (files) => assert.deepEqual(problemsFor(files), []);
const expectProblem = (files, pattern) => {
  const problems = problemsFor(files);
  assert.ok(problems.some((p) => pattern.test(p)), `expected ${pattern}, got ${JSON.stringify(problems)}`);
};

// Rule 1: sources.
test('a source module may use its own host', () => {
  expectClean({ 'packages/sources/example-bills/src/client.ts': "fetch('https://bills.example.org/v1/bills')" });
});

test('another file using a source host fails, naming the file and the module', () => {
  expectProblem(
    { 'apps/api/src/routes.ts': "fetch('https://bills.example.org/v1/bills')" },
    /apps\/api\/src\/routes\.ts mentions bills\.example\.org; only packages\/sources\/example-bills\//,
  );
});

test('a subdomain of a source host counts', () => {
  expectProblem({ 'apps/web/src/a.tsx': 'const u = "https://v3.bills.example.org/x"' }, /mentions bills\.example\.org/);
});

test('a source host in another source module fails', () => {
  expectProblem({ 'packages/sources/example-geo/src/c.ts': "'https://bills.example.org'" }, /mentions bills\.example\.org/);
});

test('a folder that only starts with the module name is not the module', () => {
  expectProblem({ 'packages/sources/example-bills-old/c.ts': "'https://bills.example.org'" }, /mentions bills\.example\.org/);
});

test('every host of a source is checked', () => {
  expectProblem({ 'apps/api/src/a.ts': "'https://maps.example.net/'" }, /mentions maps\.example\.net/);
});

test('upper-case spellings of a host count', () => {
  expectProblem({ 'apps/api/src/a.ts': "'https://BILLS.EXAMPLE.ORG/'" }, /mentions bills\.example\.org/);
});

test('a longer name that only contains a host is not that host', () => {
  expectClean({ 'apps/api/src/a.ts': "'https://notbills.example.org.test/'; 'xbills.example.org'" });
});

test('hosts in .js, .mjs, .cjs, .jsx, .mts and .cts files are checked', () => {
  for (const ext of ['js', 'mjs', 'cjs', 'jsx', 'mts', 'cts']) {
    expectProblem({ [`apps/api/src/a.${ext}`]: "'https://bills.example.org'" }, /mentions bills\.example\.org/);
  }
});

test('documentation may mention a host', () => {
  expectClean({ 'packages/sources/README.md': 'Data comes from bills.example.org.' });
});

// Rule 2: the database.
test('packages/db may import the database packages', () => {
  expectClean({ 'packages/db/src/client.ts': "import pg from 'pg';\nimport { eq } from 'drizzle-orm';" });
});

test('importing a database package elsewhere fails', () => {
  expectProblem({ 'apps/api/src/a.ts': "import pg from 'pg';" }, /apps\/api\/src\/a\.ts imports pg; only packages\/db\//);
});

test('every import form is caught', () => {
  const forms = [
    "import { eq } from 'drizzle-orm';",
    'import { eq } from "drizzle-orm/pg-core";',
    "import 'drizzle-orm';",
    "export { eq } from 'drizzle-orm';",
    "const m = await import('drizzle-orm');",
    "const m = require('drizzle-orm');",
    'import type { Pool } from "pg";',
  ];
  for (const code of forms) {
    expectProblem({ 'apps/api/src/a.ts': code }, /imports (drizzle-orm|pg);/);
  }
});

test('a package whose name only starts with a database package is not that package', () => {
  expectClean({ 'apps/api/src/a.ts': "import x from 'pg-format';\nimport y from 'drizzle-orm-helpers';" });
});

test('declaring a database package outside packages/db fails', () => {
  expectProblem(
    { 'apps/api/package.json': JSON.stringify({ dependencies: { pg: '1.0.0' } }) },
    /apps\/api\/package\.json depends on pg/,
  );
  expectProblem(
    { 'apps/web/package.json': JSON.stringify({ devDependencies: { 'drizzle-orm': '1.0.0' } }) },
    /depends on drizzle-orm/,
  );
});

test('packages/db may declare database packages', () => {
  expectClean({ 'packages/db/package.json': JSON.stringify({ dependencies: { pg: '1.0.0' } }) });
});

test('an unreadable package.json fails', () => {
  expectProblem({ 'apps/api/package.json': '{ not json' }, /is not valid JSON/);
});

test('the registry itself may list hosts and packages', () => {
  expectClean({ [REGISTRY_PATH]: JSON.stringify(registry) });
});

// The registry.
test('a usable registry has no problems', () => {
  assert.deepEqual(checkRegistry(registry), []);
});

test('an empty or malformed registry fails', () => {
  assert.notDeepEqual(checkRegistry(null), []);
  assert.notDeepEqual(checkRegistry({}), []);
  assert.notDeepEqual(checkRegistry({ ...registry, sources: [] }), []);
  assert.notDeepEqual(checkRegistry({ ...registry, database: { module: 'packages/db', packages: [] } }), []);
  assert.notDeepEqual(checkRegistry({ ...registry, sources: [{ name: 'X', module: 'apps/x', hosts: ['x.example.org'] }] }), []);
  assert.notDeepEqual(checkRegistry({ ...registry, sources: [{ name: 'X', module: 'packages/sources/x', hosts: [] }] }), []);
});

// The guard as CI runs it, in throwaway repositories. Files are staged, not committed: the guard
// reads what git tracks.
const work = mkdtempSync(join(tmpdir(), 'boundaries-'));
let n = 0;
function repo(files) {
  n += 1;
  const dir = join(work, `case${n}`);
  mkdirSync(join(dir, 'scripts/guards'), { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  copyFileSync(guard, join(dir, 'scripts/guards/boundaries.mjs'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  execFileSync('git', ['add', '-A'], { cwd: dir });
  return spawnSync(process.execPath, ['scripts/guards/boundaries.mjs'], { cwd: dir, encoding: 'utf8' });
}
const registryFile = { [REGISTRY_PATH]: JSON.stringify(registry) };

try {
  test('the guard passes a clean repository', () => {
    const r = repo({ ...registryFile, 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 0, r.stderr);
  });

  test('the guard fails on a boundary breach', () => {
    const r = repo({ ...registryFile, 'apps/api/src/a.ts': "import pg from 'pg';" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /imports pg/);
  });

  test('the guard fails when the registry is missing', () => {
    const r = repo({ 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /could not read packages\/sources\/registry\.json/);
  });

  test('the guard fails when the registry is empty', () => {
    const r = repo({ [REGISTRY_PATH]: '{}', 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /lists no sources/);
  });

  test('the guard fails when there is no code to check', () => {
    const r = repo({ ...registryFile, 'apps/api/README.md': 'docs only' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /found no code files/);
  });

  test('the guard ignores untracked files', () => {
    const r = repo({ ...registryFile, 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 0, r.stderr);
    const dir = join(work, `case${n}`);
    writeFileSync(join(dir, 'apps/api/src/untracked.ts'), "import pg from 'pg';");
    const again = spawnSync(process.execPath, ['scripts/guards/boundaries.mjs'], { cwd: dir, encoding: 'utf8' });
    assert.equal(again.status, 0, again.stderr);
  });

  test('the guard fails outside a git repository', () => {
    const dir = join(work, 'not-a-repo');
    mkdirSync(dir, { recursive: true });
    const r = spawnSync(process.execPath, [guard], { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CEILING_DIRECTORIES: work } });
    assert.equal(r.status, 1);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`test-boundaries: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
