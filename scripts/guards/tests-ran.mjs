#!/usr/bin/env node
// Checks that a test run actually tested something. Runs in the stack CI
// (.github/workflows/stack.yml) after Vitest writes its JSON report:
//   node scripts/guards/tests-ran.mjs <report.json> [<workspace>...]
// With no workspaces named, it checks every workspace in the root package.json, the same list npm
// and the Vitest config use, so a new workspace can't be left out by forgetting to list it here.
// Its own tests: node scripts/guards/test-tests-ran.mjs
//
// A check that silently stops checking is the worst kind of bug (AGENTS.md). Vitest already fails
// when it finds no test files, but a run can still prove nothing: a workspace drops out of the
// test configuration, or every test is skipped. So this fails unless:
// - the report exists and is a Vitest JSON report;
// - at least one test ran, and none failed;
// - every workspace named on the command line contributed at least one test that ran.
//
// Dependency-free, like the other guards, so its own tests run without installing anything.

import { readFileSync, realpathSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Returns a list of problems with a parsed Vitest JSON report (empty when the run is fine).
 * `root` is the repository root, used to match test file paths to workspaces.
 */
export function checkReport(report, workspaces, root) {
  const problems = [];
  if (report === null || typeof report !== 'object' || !Array.isArray(report.testResults)) {
    return ['the report is not a Vitest JSON report (no testResults list)'];
  }
  if (typeof report.numTotalTests !== 'number') {
    return ['the report has no numTotalTests count'];
  }

  // Count tests that actually ran (passed or failed), per file, from the assertions themselves
  // rather than trusting the summary alone.
  let ran = 0;
  const ranByWorkspace = new Map(workspaces.map((w) => [w, 0]));
  for (const file of report.testResults) {
    const assertions = Array.isArray(file?.assertionResults) ? file.assertionResults : [];
    const fileRan = assertions.filter((a) => a?.status === 'passed' || a?.status === 'failed').length;
    ran += fileRan;
    const rel = typeof file?.name === 'string' ? relative(root, file.name).split(sep).join('/') : '';
    for (const w of workspaces) {
      if (rel === w || rel.startsWith(`${w}/`)) {
        ranByWorkspace.set(w, (ranByWorkspace.get(w) ?? 0) + fileRan);
      }
    }
  }

  if (report.numTotalTests === 0 || ran === 0) {
    problems.push('no tests ran: an empty test run proves nothing');
  }
  if (typeof report.numFailedTests === 'number' && report.numFailedTests > 0) {
    problems.push(`${report.numFailedTests} test(s) failed`);
  }
  if (report.success === false && problems.length === 0) {
    problems.push('Vitest reported the run as unsuccessful');
  }
  for (const [w, count] of ranByWorkspace) {
    if (count === 0) {
      problems.push(`no tests ran in ${w}: it may have dropped out of the test configuration`);
    }
  }
  return problems;
}

/** The workspaces listed in a parsed package.json, or a problem if they can't be used. */
export function workspacesFrom(manifest) {
  const list = manifest?.workspaces;
  if (!Array.isArray(list) || list.length === 0 || !list.every((w) => typeof w === 'string' && w.length > 0)) {
    return { problem: 'package.json lists no workspaces' };
  }
  const globbed = list.filter((w) => /[*?[{]/.test(w));
  if (globbed.length > 0) {
    return { problem: `list each workspace explicitly in package.json, without globs: ${globbed.join(', ')}` };
  }
  return { workspaces: list.map((w) => w.replace(/\/+$/, '')) };
}

function main(argv) {
  const [reportPath, ...named] = argv;
  if (!reportPath) {
    console.error('usage: node scripts/guards/tests-ran.mjs <report.json> [<workspace>...]');
    return 2;
  }
  let workspaces = named;
  if (workspaces.length === 0) {
    let manifest;
    try {
      manifest = JSON.parse(readFileSync('package.json', 'utf8'));
    } catch (error) {
      console.error(`tests-ran: FAIL: could not read package.json for the workspace list: ${error.message}`);
      return 1;
    }
    const found = workspacesFrom(manifest);
    if (found.problem) {
      console.error(`tests-ran: FAIL: ${found.problem}`);
      return 1;
    }
    workspaces = found.workspaces;
  }
  let report;
  try {
    report = JSON.parse(readFileSync(reportPath, 'utf8'));
  } catch (error) {
    console.error(`tests-ran: FAIL: could not read the test report ${reportPath}: ${error.message}`);
    return 1;
  }
  const problems = checkReport(report, workspaces, process.cwd());
  for (const p of problems) {
    console.error(`tests-ran: FAIL: ${p}`);
  }
  if (problems.length > 0) {
    return 1;
  }
  console.log(`tests-ran: ${report.numPassedTests ?? report.numTotalTests} test(s) passed, with tests in every workspace (${workspaces.join(', ')}).`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}
