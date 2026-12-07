#!/usr/bin/env node
// Dependency lockfile guard: licenses and sources. Runs in CI (through scripts/guards/run-all.sh)
// and locally:
//   node scripts/guards/licenses.mjs
// Its own tests: node scripts/guards/test-licenses.mjs
//
// It reads package-lock.json (no install needed) and fails if any package:
// - has a license that isn't on the list below, or has none. PoliForge is AGPL-3.0-or-later
//   (decision 0001), so every dependency's license must be compatible with it;
// - comes from anywhere but the public npm registry, or has no sha512 integrity hash. `npm ci`
//   installs whatever the lockfile says, so an edited lockfile could otherwise point a package at
//   any tarball while every other check passes.
// PoliForge's own workspaces (the "workspaces" list in the lockfile's root entry) are skipped:
// they aren't dependencies. Links to anything else are checked like any other package.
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
]);

export const REGISTRY = 'https://registry.npmjs.org/';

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
  const rootWorkspaces = lock.packages['']?.workspaces;
  const workspaces = new Set(Array.isArray(rootWorkspaces) ? rootWorkspaces : []);
  let count = 0;
  for (const [path, entry] of Object.entries(lock.packages)) {
    // The root project, our own workspaces and links to them are our code, not dependencies.
    if (path === '' || workspaces.has(path)) continue;
    if (entry?.link === true && workspaces.has(entry.resolved)) continue;
    count += 1;

    const license = entry?.license;
    if (!licenseAllowed(license)) {
      problems.push(`${path}: license ${JSON.stringify(license ?? null)} is not on the allowed list`);
    } else if ((license.match(/[^\s()]+/g) ?? []).some((id) => NOTE.has(id))) {
      notes.push(`${path}: ${license}`);
    }

    // Install scripts are off (.npmrc), so a package that needs one may not work. Name it on every
    // run, so a new one gets noticed and named in its PR (decision 0003).
    if (entry?.hasInstallScript === true) {
      notes.push(`${path}: has an install script, which doesn't run here (ignore-scripts)`);
    }

    if (typeof entry?.resolved !== 'string' || !entry.resolved.startsWith(REGISTRY)) {
      problems.push(`${path}: comes from ${JSON.stringify(entry?.resolved ?? null)}, not the npm registry (${REGISTRY})`);
    }
    if (typeof entry?.integrity !== 'string' || !entry.integrity.startsWith('sha512-')) {
      problems.push(`${path}: has no sha512 integrity hash, so npm can't verify what it installs`);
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
  console.log(`licenses: all ${count} package(s) in package-lock.json have an allowed license and come from the npm registry with a sha512 hash.`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main();
}
