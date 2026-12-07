#!/usr/bin/env node
// Module boundary guard. Runs in CI (through scripts/guards/run-all.sh) and locally:
//   node scripts/guards/boundaries.mjs
// Its own tests: node scripts/guards/test-boundaries.mjs
//
// Two rules from AGENTS.md and decision 0003, enforced in code:
// 1. Each external data source is reached from one module only. Its hosts, listed in
//    packages/sources/registry.json, may appear only in code under that source's module folder.
// 2. Only packages/db talks to the database. The database packages listed in the registry may be
//    imported, and declared as dependencies, only under packages/db.
//
// It reads code files tracked by git under apps/ and packages/, as text. Like the other guards it
// has no dependencies, so its limits are those of text matching: a host assembled from pieces at
// run time ("openstates" + ".org") or a dynamic import of a computed name gets past it. Reviewers
// still read any new network call or database import.
//
// It fails, rather than passing, when it has nothing to check: no registry, an empty registry, or
// no code files found. A check that silently stops checking is the worst kind of bug.

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REGISTRY_PATH = 'packages/sources/registry.json';
const CODE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const under = (path, folder) => path === folder || path.startsWith(`${folder}/`);

/** A pattern that finds a host as a whole name: openstates.org in v3.openstates.org, not in xopenstates.org. */
export function hostPattern(host) {
  return new RegExp(`(?:^|[^A-Za-z0-9-])${escape(host)}(?![A-Za-z0-9-])`, 'i');
}

/** A pattern that finds an import, re-export, dynamic import or require of a package or its subpaths. */
export function importPattern(pkg) {
  const name = `['"\`]${escape(pkg)}(?:/[^'"\`]*)?['"\`]`;
  return new RegExp(`(?:\\bfrom\\s*${name}|\\bimport\\s*\\(\\s*${name}|\\bimport\\s+${name}|\\brequire\\s*\\(\\s*${name})`);
}

/** Validates the parsed registry. Returns a list of problems (empty when it's usable). */
export function checkRegistry(registry) {
  const problems = [];
  if (registry === null || typeof registry !== 'object') {
    return ['the registry is not a JSON object'];
  }
  const { sources, database } = registry;
  if (!Array.isArray(sources) || sources.length === 0) {
    problems.push('the registry lists no sources');
  } else {
    for (const s of sources) {
      if (typeof s?.name !== 'string' || typeof s?.module !== 'string' || !s.module.startsWith('packages/sources/')) {
        problems.push(`source ${JSON.stringify(s?.name)} needs a name and a module under packages/sources/`);
      }
      if (!Array.isArray(s?.hosts) || s.hosts.length === 0 || !s.hosts.every((h) => typeof h === 'string' && h.includes('.'))) {
        problems.push(`source ${JSON.stringify(s?.name)} needs at least one host name`);
      }
    }
  }
  if (
    typeof database?.module !== 'string' ||
    !Array.isArray(database?.packages) ||
    database.packages.length === 0 ||
    !database.packages.every((p) => typeof p === 'string' && p.length > 0)
  ) {
    problems.push('the registry needs a database module and a list of database packages');
  }
  return problems;
}

/**
 * Checks files against the registry. `files` maps a repository-relative path to its text.
 * Returns a list of problems (empty when every rule holds).
 */
export function checkFiles(files, registry) {
  const problems = [];
  for (const [path, text] of files) {
    if (path === REGISTRY_PATH) continue;

    if (CODE_FILE.test(path)) {
      for (const source of registry.sources) {
        if (under(path, source.module)) continue;
        for (const host of source.hosts) {
          if (hostPattern(host).test(text)) {
            problems.push(`${path} mentions ${host}; only ${source.module}/ may reach ${source.name}`);
          }
        }
      }
      if (!under(path, registry.database.module)) {
        for (const pkg of registry.database.packages) {
          if (importPattern(pkg).test(text)) {
            problems.push(`${path} imports ${pkg}; only ${registry.database.module}/ may use the database`);
          }
        }
      }
    }

    if (path.endsWith('package.json') && !under(path, registry.database.module)) {
      let manifest;
      try {
        manifest = JSON.parse(text);
      } catch {
        problems.push(`${path} is not valid JSON`);
        continue;
      }
      for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
        for (const pkg of registry.database.packages) {
          if (manifest?.[field] && Object.hasOwn(manifest[field], pkg)) {
            problems.push(`${path} depends on ${pkg}; only ${registry.database.module}/ may use the database`);
          }
        }
      }
    }
  }
  return problems;
}

function main() {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const problems = [];

  let registry;
  try {
    registry = JSON.parse(readFileSync(join(root, REGISTRY_PATH), 'utf8'));
  } catch (error) {
    console.error(`boundaries: FAIL: could not read ${REGISTRY_PATH}: ${error.message}`);
    return 1;
  }
  problems.push(...checkRegistry(registry));
  if (problems.length > 0) {
    for (const p of problems) console.error(`boundaries: FAIL: ${p}`);
    return 1;
  }

  // execFileSync throws if git fails, so a git error stops the guard instead of leaving it an empty
  // list to pass. -z keeps unusual paths unquoted.
  const listed = execFileSync('git', ['ls-files', '-z', '--', 'apps', 'packages'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const files = new Map();
  for (const path of listed) {
    if (CODE_FILE.test(path) || path.endsWith('package.json')) {
      files.set(path, readFileSync(join(root, path), 'utf8'));
    }
  }
  const codeFiles = [...files.keys()].filter((p) => CODE_FILE.test(p)).length;
  if (codeFiles === 0) {
    console.error('boundaries: FAIL: found no code files under apps/ or packages/; the guard would check nothing');
    return 1;
  }

  problems.push(...checkFiles(files, registry));
  for (const p of problems) console.error(`boundaries: FAIL: ${p}`);
  if (problems.length > 0) return 1;
  console.log(`boundaries: ${codeFiles} code file(s) checked; every source and the database stay behind their modules.`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`boundaries: FAIL: ${error.message}`);
    process.exitCode = 1;
  }
}
