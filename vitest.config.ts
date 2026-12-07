import { defineConfig } from 'vitest/config';

// One test run covers every app and package. A run that finds no test files fails (Vitest's
// default, stated here so nobody flips it quietly), and CI also checks that every workspace
// contributed tests (scripts/guards/tests-ran.mjs).
export default defineConfig({
  test: {
    projects: ['apps/*'],
    passWithNoTests: false,
  },
});
