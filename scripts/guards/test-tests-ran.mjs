#!/usr/bin/env node
// Tests for scripts/guards/tests-ran.mjs. Runs in CI (.github/workflows/guards.yml, through
// run-all.sh) and locally:
//   node scripts/guards/test-tests-ran.mjs
//
// The check exists to catch a test run that proves nothing, so most cases here are runs that must
// fail. The reports are small synthetic copies of Vitest's JSON report.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReport, workspacesFrom } from './tests-ran.mjs';

const script = fileURLToPath(new URL('./tests-ran.mjs', import.meta.url));
const root = '/repo';
const both = ['apps/web', 'apps/api'];

const file = (path, ...statuses) => ({
  name: `${root}/${path}`,
  assertionResults: statuses.map((status, i) => ({ title: `case ${i}`, status })),
});
const report = (files, extra = {}) => {
  const all = files.flatMap((f) => f.assertionResults);
  return {
    numTotalTests: all.length,
    numFailedTests: all.filter((a) => a.status === 'failed').length,
    success: all.every((a) => a.status !== 'failed'),
    testResults: files,
    ...extra,
  };
};
const good = report([file('apps/web/src/App.test.tsx', 'passed'), file('apps/api/src/app.test.ts', 'passed')]);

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
const expectProblem = (r, pattern, workspaces = both) => {
  const problems = checkReport(r, workspaces, root);
  assert.ok(
    problems.some((p) => pattern.test(p)),
    `expected a problem matching ${pattern}, got: ${JSON.stringify(problems)}`,
  );
};

test('a run with tests in every workspace passes', () => {
  assert.deepEqual(checkReport(good, both, root), []);
});

test('an empty run fails', () => {
  expectProblem(report([]), /no tests ran: an empty test run/);
});

test('files with no tests in them fail', () => {
  expectProblem(report([file('apps/web/src/a.test.ts'), file('apps/api/src/b.test.ts')]), /no tests ran/);
});

test('a run where every test was skipped fails', () => {
  expectProblem(
    report([file('apps/web/src/a.test.ts', 'skipped'), file('apps/api/src/b.test.ts', 'pending', 'todo')]),
    /no tests ran/,
  );
});

test('a summary that claims tests but has no assertions fails', () => {
  expectProblem({ ...report([]), numTotalTests: 5 }, /no tests ran/);
});

test('a workspace that contributed no tests fails, naming it', () => {
  expectProblem(report([file('apps/web/src/App.test.tsx', 'passed')]), /no tests ran in apps\/api/);
});

test('a workspace whose tests were all skipped fails', () => {
  expectProblem(
    report([file('apps/web/src/App.test.tsx', 'passed'), file('apps/api/src/app.test.ts', 'skipped')]),
    /no tests ran in apps\/api/,
  );
});

test('a path that only starts with the workspace name does not count for it', () => {
  expectProblem(
    report([file('apps/web/src/App.test.tsx', 'passed'), file('apps/api-old/src/a.test.ts', 'passed')]),
    /no tests ran in apps\/api/,
  );
});

test('failed tests fail the check', () => {
  expectProblem(
    report([file('apps/web/src/App.test.tsx', 'passed'), file('apps/api/src/app.test.ts', 'failed')]),
    /1 test\(s\) failed/,
  );
});

test('a run Vitest marked unsuccessful fails', () => {
  expectProblem({ ...good, success: false }, /unsuccessful/);
});

test('something that is not a Vitest report fails', () => {
  expectProblem({}, /not a Vitest JSON report/);
  expectProblem(null, /not a Vitest JSON report/);
  expectProblem({ testResults: [] }, /no numTotalTests/);
});

test('reads the workspace list from package.json', () => {
  assert.deepEqual(workspacesFrom({ workspaces: ['apps/web', 'apps/api/'] }), { workspaces: ['apps/web', 'apps/api'] });
});

test('refuses a missing, empty or globbed workspace list', () => {
  assert.ok(workspacesFrom({}).problem);
  assert.ok(workspacesFrom({ workspaces: [] }).problem);
  assert.match(workspacesFrom({ workspaces: ['apps/*'] }).problem, /without globs: apps\/\*/);
});

// The command line, the way CI runs it.
// realpathSync: on macOS the temporary folder is under a symlink (/var -> /private/var), and the
// child process sees the real path.
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'tests-ran-')));
const run = (args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
try {
  test('the command fails when the report file is missing', () => {
    const r = run([join(dir, 'missing.json'), 'apps/web']);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /could not read the test report/);
  });

  test('the command fails when the report is not JSON', () => {
    writeFileSync(join(dir, 'bad.json'), 'not json');
    const r = run([join(dir, 'bad.json'), 'apps/web']);
    assert.equal(r.status, 1);
  });

  test('the command fails on an empty run', () => {
    writeFileSync(join(dir, 'empty.json'), JSON.stringify(report([])));
    const r = run([join(dir, 'empty.json'), 'apps/web']);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no tests ran/);
  });

  test('the command refuses to run without a report', () => {
    assert.equal(run([]).status, 2);
  });

  test('with no workspaces named, it fails when package.json is missing', () => {
    writeFileSync(join(dir, 'ok.json'), JSON.stringify(good));
    const r = run([join(dir, 'ok.json')]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /could not read package.json/);
  });

  test('with no workspaces named, it checks every workspace in package.json', () => {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ workspaces: ['apps/web', 'apps/api'] }));
    const onlyWeb = report([{ ...file('x', 'passed'), name: join(dir, 'apps/web/src/App.test.tsx') }]);
    writeFileSync(join(dir, 'web-only.json'), JSON.stringify(onlyWeb));
    const r = run([join(dir, 'web-only.json')]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no tests ran in apps\/api/);
    rmSync(join(dir, 'package.json'));
  });

  test('the command passes a good run', () => {
    // Paths in the report are absolute; make them point inside the temporary working directory.
    const local = report([
      { ...file('x', 'passed'), name: join(dir, 'apps/web/src/App.test.tsx') },
      { ...file('x', 'passed'), name: join(dir, 'apps/api/src/app.test.ts') },
    ]);
    writeFileSync(join(dir, 'good.json'), JSON.stringify(local));
    const r = run([join(dir, 'good.json'), 'apps/web', 'apps/api']);
    assert.equal(r.status, 0, r.stderr);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`test-tests-ran: ${passed} passed, ${failed} failed.`);
if (failed > 0 || passed === 0) {
  process.exitCode = 1;
}
