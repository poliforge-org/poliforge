#!/usr/bin/env node
// Checks that no environment value can reach the browser bundle. Runs in the stack CI
// (.github/workflows/stack.yml), after dependencies are installed:
//   node scripts/guards/bundle-secrets.mjs
// Its own tests: node scripts/guards/test-bundle-secrets.mjs
//
// Nothing sent to the browser is secret (AGENTS.md). Vite only exposes VITE_-prefixed variables,
// but its envPrefix and define settings can put any variable into the bundle. So this:
// 1. reads every variable name in .env.example;
// 2. builds the web app with each variable set to a distinctive canary value;
// 3. fails if any canary value appears anywhere in the build output.
// Looking for values, not names, catches the leak that matters: a value copied into the bundle.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CANARY_PREFIX = 'POLIFORGE-CANARY-';
const WEB_DIST = 'apps/web/dist';

/** The variable names in a .env-style file (comments and blank lines skipped). */
export function envNames(text) {
  const names = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
    if (match) names.push(match[1]);
  }
  return names;
}

/** One distinctive value per variable, so a leak names the variable it came from. */
export function canaryEnv(names) {
  return Object.fromEntries(names.map((name) => [name, `${CANARY_PREFIX}${name}`]));
}

/** Every file under `dir` whose bytes contain one of the canary values, with the values found. */
export function findLeaks(dir, canaries) {
  const leaks = [];
  const walk = (d) => {
    for (const entry of readdirSync(d)) {
      const path = join(d, entry);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      const text = readFileSync(path).toString('latin1');
      const found = canaries.filter((c) => text.includes(c));
      if (found.length > 0) leaks.push({ path, found });
    }
  };
  walk(dir);
  return leaks;
}

/** Counts files under `dir`, so an empty build can't pass for a clean one. */
export function countFiles(dir) {
  let n = 0;
  const walk = (d) => {
    for (const entry of readdirSync(d)) {
      const path = join(d, entry);
      if (statSync(path).isDirectory()) walk(path);
      else n += 1;
    }
  };
  walk(dir);
  return n;
}

function main() {
  const names = envNames(readFileSync('.env.example', 'utf8'));
  if (names.length === 0) {
    console.error('bundle-secrets: FAIL: .env.example lists no variables; there would be nothing to check');
    return 1;
  }
  const canaries = canaryEnv(names);

  // npm is spawned without a shell. On Windows it is npm.cmd; this check runs in CI on Linux.
  const build = spawnSync('npm', ['run', 'build', '--workspace', 'apps/web'], {
    env: { ...process.env, ...canaries },
    stdio: 'inherit',
  });
  if (build.status !== 0) {
    console.error('bundle-secrets: FAIL: the web build failed');
    return 1;
  }
  if (!existsSync(WEB_DIST) || countFiles(WEB_DIST) === 0) {
    console.error(`bundle-secrets: FAIL: the build produced nothing in ${WEB_DIST}; there would be nothing to check`);
    return 1;
  }

  const leaks = findLeaks(WEB_DIST, Object.values(canaries));
  for (const leak of leaks) {
    const vars = leak.found.map((c) => c.slice(CANARY_PREFIX.length)).join(', ');
    console.error(`bundle-secrets: FAIL: ${leak.path} contains the value of ${vars}`);
  }
  if (leaks.length > 0) return 1;
  console.log(`bundle-secrets: none of the ${names.length} variable(s) in .env.example reached the web bundle.`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main();
}
