#!/usr/bin/env node
// Dependency license guard. Runs in CI (through scripts/guards/run-all.sh) and locally:
//   node scripts/guards/licenses.mjs
// Its own tests: node scripts/guards/test-licenses.mjs
//
// PoliForge is AGPL-3.0-or-later (decision 0001), so every dependency must have a license that is
// compatible with it. This reads package-lock.json (no install needed) and fails if any installed
// package has a license that isn't on the list below, or has none.
//
// ALLOWED holds licenses compatible with the AGPL. Some of them are worth a reviewer's notice, so
// they are listed in NOTE and printed on every run. Adding a license to either list is a decision
// for the maintainer, with the reason in the PR.

import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ALLOWED = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'Unlicense',
  // Weak copyleft, file-level. Compatible with the GPL family through MPL-2.0's section 3.3.
  'MPL-2.0',
  // PoliForge's own workspaces.
  'AGPL-3.0-or-later',
]);

export const NOTE = new Set(['MPL-2.0']);

/**
 * Whether an SPDX expression is acceptable: every part of an AND, and at least one choice of an
 * OR. Parentheses are supported; anything this can't read is rejected.
 */
export function licenseAllowed(expression) {
  if (typeof expression !== 'string' || expression.trim() === '') return false;
  const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? [];
  let i = 0;
  const parseOr = () => {
    let ok = parseAnd();
    while (tokens[i] === 'OR') {
      i += 1;
      ok = parseAnd() || ok;
    }
    return ok;
  };
  const parseAnd = () => {
    let ok = parseAtom();
    while (tokens[i] === 'AND') {
      i += 1;
      ok = parseAtom() && ok;
    }
    return ok;
  };
  const parseAtom = () => {
    const t = tokens[i];
    i += 1;
    if (t === '(') {
      const ok = parseOr();
      if (tokens[i] !== ')') throw new Error('unbalanced parentheses');
      i += 1;
      return ok;
    }
    if (t === undefined || t === ')' || t === 'AND' || t === 'OR' || t === 'WITH') {
      throw new Error('unexpected token');
    }
    return ALLOWED.has(t);
  };
  try {
    const ok = parseOr();
    return i === tokens.length && ok;
  } catch {
    return false;
  }
}

/** Checks a parsed package-lock.json. Returns { problems, notes, count }. */
export function checkLockfile(lock) {
  const problems = [];
  const notes = [];
  if (lock === null || typeof lock !== 'object' || typeof lock.packages !== 'object' || lock.packages === null) {
    return { problems: ['package-lock.json has no "packages" section (lockfile version 2 or later is needed)'], notes, count: 0 };
  }
  let count = 0;
  for (const [path, entry] of Object.entries(lock.packages)) {
    // The root project, and symlinks to workspaces, describe our own code, not a dependency.
    if (path === '' || entry?.link === true) continue;
    count += 1;
    const license = entry?.license;
    if (!licenseAllowed(license)) {
      problems.push(`${path}: license ${JSON.stringify(license ?? null)} is not on the allowed list`);
    } else if (typeof license === 'string' && [...NOTE].some((n) => license.includes(n))) {
      notes.push(`${path}: ${license}`);
    }
  }
  if (count === 0) {
    problems.push('package-lock.json lists no packages; there would be nothing to check');
  }
  return { problems, notes, count };
}

function main() {
  let lock;
  try {
    lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  } catch (error) {
    console.error(`licenses: FAIL: could not read package-lock.json: ${error.message}`);
    return 1;
  }
  const { problems, notes, count } = checkLockfile(lock);
  for (const n of notes) console.log(`licenses: note: ${n}`);
  for (const p of problems) console.error(`licenses: FAIL: ${p}`);
  if (problems.length > 0) return 1;
  console.log(`licenses: all ${count} package(s) in package-lock.json have an allowed license.`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main();
}
