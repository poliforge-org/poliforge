#!/usr/bin/env node
// Tests for scripts/guards/boundaries.mjs. Runs in CI (through run-all.sh) and locally:
//   node scripts/guards/test-boundaries.mjs
//
// Every rule has cases that must fail, next to cases that must pass. The last cases run the
// guard in throwaway git repositories, the way CI runs it, including the cases where it has
// nothing to check and must fail rather than pass.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG_PATH, checkConfig, checkFiles, isScanned } from './boundaries.mjs';

const guard = fileURLToPath(new URL('./boundaries.mjs', import.meta.url));

// A synthetic config: the hosts are reserved example names, not real services.
const config = {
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
const problemsFor = (files) => checkFiles(new Map(Object.entries(files)), config);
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

test('the guard config itself may list hosts and packages', () => {
  expectClean({ [CONFIG_PATH]: JSON.stringify(config) });
});


// Files outside apps/ and packages/ are checked too.
test('a source host in a root-level file or a script fails', () => {
  expectProblem({ 'ingest.ts': "fetch('https://bills.example.org/')" }, /ingest\.ts mentions bills\.example\.org/);
  expectProblem({ 'scripts/fetch.mjs': "fetch('https://bills.example.org/')" }, /scripts\/fetch\.mjs mentions/);
});

test('a source host in HTML, JSON or YAML fails', () => {
  expectProblem({ 'apps/web/index.html': '<a href="https://bills.example.org">x</a>' }, /index\.html mentions/);
  expectProblem({ 'apps/web/settings.json': '{"url":"https://bills.example.org"}' }, /settings\.json mentions/);
  expectProblem({ '.github/workflows/x.yml': 'run: curl https://bills.example.org' }, /x\.yml mentions/);
});

test('a database import in a root-level file or a script fails', () => {
  expectProblem({ 'seed.ts': "import pg from 'pg';" }, /seed\.ts imports pg/);
  expectProblem({ 'scripts/migrate.mjs': "const pg = require('pg');" }, /scripts\/migrate\.mjs imports pg/);
});

test('a database package in the root package.json fails', () => {
  expectProblem({ 'package.json': JSON.stringify({ dependencies: { pg: '1.0.0' } }) }, /^package\.json depends on pg/);
});

test('the guard reads the right files and skips the right ones', () => {
  for (const path of ['ingest.ts', 'apps/web/index.html', 'x/package.json', 'package.json', 'scripts/a.mjs', 'c.yaml', 'scripts/fetch.sh', 'scripts/guards/test-licenses.mjs']) {
    assert.ok(isScanned(path), `should read ${path}`);
  }
  for (const path of [CONFIG_PATH, 'package-lock.json', 'scripts/guards/test-boundaries.mjs', 'README.md', '.env.example']) {
    assert.equal(isScanned(path), false, `should skip ${path}`);
  }
});

test('lockfiles and Markdown are not read, even with a host or a database package in them', () => {
  expectClean({
    'package-lock.json': '{"packages":{"node_modules/pg":{}}, "x":"https://bills.example.org"}',
    'docs/sources.md': 'See https://bills.example.org and pg.',
  });
});

// The config.
test('a usable config has no problems', () => {
  assert.deepEqual(checkConfig(config), []);
});

test('an empty or malformed config fails', () => {
  assert.notDeepEqual(checkConfig(null), []);
  assert.notDeepEqual(checkConfig({}), []);
  assert.notDeepEqual(checkConfig({ ...config, sources: [] }), []);
  assert.notDeepEqual(checkConfig({ ...config, database: { module: 'packages/db', packages: [] } }), []);
  assert.notDeepEqual(checkConfig({ ...config, sources: [{ name: 'X', module: 'apps/x', hosts: ['x.example.org'] }] }), []);
  assert.notDeepEqual(checkConfig({ ...config, sources: [{ name: 'X', module: 'packages/sources/x', hosts: [] }] }), []);
});

// The guard as CI runs it, in throwaway repositories. Files are staged, not committed: the guard
// reads what git tracks. The guard runs from this checkout, so it isn't one of the files it checks.
const runGuard = (dir) => spawnSync(process.execPath, [guard], { cwd: dir, encoding: 'utf8' });
const work = mkdtempSync(join(tmpdir(), 'boundaries-'));
let n = 0;
function repo(files) {
  n += 1;
  const dir = join(work, `case${n}`);
  mkdirSync(dir, { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  execFileSync('git', ['add', '-A'], { cwd: dir });
  return runGuard(dir);
}
const configFile = { [CONFIG_PATH]: JSON.stringify(config) };

try {
  test('the guard passes a clean repository', () => {
    const r = repo({ ...configFile, 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 0, r.stderr);
  });

  test('the guard fails on a boundary breach', () => {
    const r = repo({ ...configFile, 'apps/api/src/a.ts': "import pg from 'pg';" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /imports pg/);
  });

  test('the guard fails when its config is missing', () => {
    const r = repo({ 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /could not read scripts\/guards\/boundaries\.json/);
  });

  test('the guard fails when its config is empty', () => {
    const r = repo({ [CONFIG_PATH]: '{}', 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /lists no sources/);
  });

  test('the guard fails when there is no code to check', () => {
    const r = repo({ ...configFile, 'apps/api/README.md': 'docs only' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /found no code files/);
  });

  test('the guard ignores untracked files', () => {
    const r = repo({ ...configFile, 'apps/api/src/a.ts': 'export const ok = 1;' });
    assert.equal(r.status, 0, r.stderr);
    const dir = join(work, `case${n}`);
    writeFileSync(join(dir, 'apps/api/src/untracked.ts'), "import pg from 'pg';");
    const again = runGuard(dir);
    assert.equal(again.status, 0, again.stderr);
  });

  test('the guard fails outside a git repository', () => {
    const dir = join(work, 'not-a-repo');
    mkdirSync(dir, { recursive: true });
    const r = spawnSync(process.execPath, [guard], { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CEILING_DIRECTORIES: work } });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /boundaries: FAIL: .*git rev-parse/);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`test-boundaries: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
