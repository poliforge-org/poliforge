#!/usr/bin/env node
// Checks that no environment value can reach the browser bundle. Runs in the stack CI
// (.github/workflows/stack.yml) and in `npm run check`, after dependencies are installed:
//   node scripts/guards/bundle-secrets.mjs
// Its own tests: node scripts/guards/test-bundle-secrets.mjs
//
// Nothing sent to the browser is secret (AGENTS.md). Vite only exposes VITE_-prefixed variables,
// but its envPrefix and define settings can put any variable into the bundle. So this:
// 1. reads every variable name in .env.example;
// 2. deletes any earlier build output, so a stale build can't be checked by mistake;
// 3. builds the web app with each variable set to a distinctive canary value;
// 4. fails if the build fails, produces nothing, or contains any canary value.
// Looking for values, not names, catches the leak that matters: a value copied into the bundle.
//
// Limits:
// - It covers only the variables listed in .env.example, so every variable the code reads must be
//   listed there (the file's header says so).
// - It finds a value only as exact text. A value that is encoded (base64, say) or split up gets
//   past it; reviewers still read any change to how the web app gets its settings.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CANARY_PREFIX = 'POLIFORGE-CANARY-';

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

/** Every file under `dir`, recursively. */
export function listFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) files.push(...listFiles(path));
    else files.push(path);
  }
  return files;
}

/** Every file under `dir` whose bytes contain one of the canary values, with the values found. */
export function findLeaks(dir, canaries) {
  const leaks = [];
  for (const path of listFiles(dir)) {
    const text = readFileSync(path).toString('latin1');
    const found = canaries.filter((c) => text.includes(c));
    if (found.length > 0) leaks.push({ path, found });
  }
  return leaks;
}

/**
 * Runs the whole check. `build` is the command that builds the web app into `distDir`; tests pass
 * a stand-in. Returns { code, errors, message }.
 */
export function runCheck({ envExamplePath, distDir, build }) {
  const names = envNames(readFileSync(envExamplePath, 'utf8'));
  if (names.length === 0) {
    return { code: 1, errors: [`${envExamplePath} lists no variables; there would be nothing to check`] };
  }
  const canaries = canaryEnv(names);

  rmSync(distDir, { recursive: true, force: true });
  const result = spawnSync(build.command, build.args, { env: { ...process.env, ...canaries }, stdio: 'inherit' });
  if (result.status !== 0) {
    return { code: 1, errors: ['the web build failed'] };
  }
  if (!existsSync(distDir) || listFiles(distDir).length === 0) {
    return { code: 1, errors: [`the build produced nothing in ${distDir}; there would be nothing to check`] };
  }

  const leaks = findLeaks(distDir, Object.values(canaries));
  if (leaks.length > 0) {
    return {
      code: 1,
      errors: leaks.map((l) => `${l.path} contains the value of ${l.found.map((c) => c.slice(CANARY_PREFIX.length)).join(', ')}`),
    };
  }
  return { code: 0, errors: [], message: `none of the ${names.length} variable(s) in ${envExamplePath} reached the web bundle.` };
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  // Paths are relative to the repository root, where npm runs package scripts. npm is spawned
  // without a shell; on Windows it is npm.cmd, but this check runs in CI on Linux and in the dev
  // container.
  const { code, errors, message } = runCheck({
    envExamplePath: '.env.example',
    distDir: 'apps/web/dist',
    build: { command: 'npm', args: ['run', 'build', '--workspace', 'apps/web'] },
  });
  for (const e of errors) console.error(`bundle-secrets: FAIL: ${e}`);
  if (message) console.log(`bundle-secrets: ${message}`);
  process.exitCode = code;
}
