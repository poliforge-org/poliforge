#!/usr/bin/env node
// Module boundary guard. Runs in CI (through scripts/guards/run-all.sh) and locally:
//   node scripts/guards/boundaries.mjs
// Its own tests: node scripts/guards/test-boundaries.mjs
//
// Two rules from AGENTS.md and decision 0003, enforced in code. Both are configured in
// scripts/guards/boundaries.json.
// 1. Each external data source is reached from one module only. A source's hosts may appear only
//    in files under that source's module folder.
// 2. Only packages/db talks to the database. The database packages may be imported, and declared
//    as dependencies, only under packages/db.
//
// It reads every file tracked by git, anywhere in the repository (root files and scripts/
// included), as text:
// - hosts are looked for in code, HTML, JSON, YAML and shell files;
// - imports are looked for in code files;
// - dependencies are looked for in every package.json.
// Documentation (Markdown) may mention hosts. Skipped: this guard's config, package-lock.json
// (dependencies are checked in package.json), and this guard's own test file, which holds sample
// imports and hosts on purpose.
//
// Like the other guards it has no dependencies, so its limits are those of text matching: a host
// assembled from pieces at run time ("bills.example" + ".org"), or a dynamic import of a computed
// name, gets past it. So does a host in a file type it doesn't read (.env files, Dockerfiles, TOML,
// plain text): a source URL kept in an environment variable could be read from any module.
// Reviewers still read any new network call, environment variable or database import.
//
// It fails, rather than passing, when it has nothing to check: no config, an empty config, or no
// code files. A check that silently stops checking is the worst kind of bug.

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CONFIG_PATH = 'scripts/guards/boundaries.json';
const CODE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const HOST_FILE = /\.(?:[cm]?[jt]s|[jt]sx|html?|json|ya?ml|sh)$/;
const SKIPPED = (path) =>
  path === CONFIG_PATH ||
  path === 'package-lock.json' ||
  path.endsWith('/package-lock.json') ||
  path === 'scripts/guards/test-boundaries.mjs';

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const under = (path, folder) => path === folder || path.startsWith(`${folder}/`);

/** Whether a file is one the guard reads at all. */
export function isScanned(path) {
  return !SKIPPED(path) && (HOST_FILE.test(path) || path === 'package.json' || path.endsWith('/package.json'));
}

/** A pattern that finds a host as a whole name: bills.example.org in v3.bills.example.org, not in xbills.example.org. */
export function hostPattern(host) {
  return new RegExp(`(?:^|[^A-Za-z0-9-])${escapeRegExp(host)}(?![A-Za-z0-9-])`, 'i');
}

/** A pattern that finds an import, re-export, dynamic import or require of a package or its subpaths. */
export function importPattern(pkg) {
  const name = `['"\`]${escapeRegExp(pkg)}(?:/[^'"\`]*)?['"\`]`;
  return new RegExp(`(?:\\bfrom\\s*${name}|\\bimport\\s*\\(\\s*${name}|\\bimport\\s+${name}|\\brequire\\s*\\(\\s*${name})`);
}

/** Validates the parsed config. Returns a list of problems (empty when it's usable). */
export function checkConfig(config) {
  const problems = [];
  if (config === null || typeof config !== 'object') {
    return ['the config is not a JSON object'];
  }
  const { sources, database } = config;
  if (!Array.isArray(sources) || sources.length === 0) {
    problems.push('the config lists no sources');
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
    problems.push('the config needs a database module and a list of database packages');
  }
  return problems;
}

/**
 * Checks files against the config. `files` maps a repository-relative path to its text; files
 * the guard doesn't read are ignored. Returns a list of problems (empty when every rule holds).
 */
export function checkFiles(files, config) {
  const problems = [];
  for (const [path, text] of files) {
    if (!isScanned(path)) continue;

    if (HOST_FILE.test(path)) {
      for (const source of config.sources) {
        if (under(path, source.module)) continue;
        for (const host of source.hosts) {
          if (hostPattern(host).test(text)) {
            problems.push(`${path} mentions ${host}; only ${source.module}/ may reach ${source.name}`);
          }
        }
      }
    }

    if (CODE_FILE.test(path) && !under(path, config.database.module)) {
      for (const pkg of config.database.packages) {
        if (importPattern(pkg).test(text)) {
          problems.push(`${path} imports ${pkg}; only ${config.database.module}/ may use the database`);
        }
      }
    }

    if ((path === 'package.json' || path.endsWith('/package.json')) && !under(path, config.database.module)) {
      let manifest;
      try {
        manifest = JSON.parse(text);
      } catch {
        problems.push(`${path} is not valid JSON`);
        continue;
      }
      for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
        for (const pkg of config.database.packages) {
          if (manifest?.[field] && Object.hasOwn(manifest[field], pkg)) {
            problems.push(`${path} depends on ${pkg}; only ${config.database.module}/ may use the database`);
          }
        }
      }
    }
  }
  return problems;
}

function main() {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

  let config;
  try {
    config = JSON.parse(readFileSync(join(root, CONFIG_PATH), 'utf8'));
  } catch (error) {
    console.error(`boundaries: FAIL: could not read ${CONFIG_PATH}: ${error.message}`);
    return 1;
  }
  const configProblems = checkConfig(config);
  if (configProblems.length > 0) {
    for (const p of configProblems) console.error(`boundaries: FAIL: ${p}`);
    return 1;
  }

  // execFileSync throws if git fails, so a git error stops the guard instead of leaving it an empty
  // list to pass. -z keeps unusual paths unquoted.
  const listed = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const files = new Map();
  for (const path of listed) {
    if (isScanned(path)) files.set(path, readFileSync(join(root, path), 'utf8'));
  }
  const codeFiles = [...files.keys()].filter((p) => CODE_FILE.test(p)).length;
  if (codeFiles === 0) {
    console.error('boundaries: FAIL: found no code files to check; the guard would check nothing');
    return 1;
  }

  const problems = checkFiles(files, config);
  for (const p of problems) console.error(`boundaries: FAIL: ${p}`);
  if (problems.length > 0) return 1;
  console.log(`boundaries: ${files.size} file(s) checked; every source and the database stay behind their modules.`);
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
