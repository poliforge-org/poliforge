import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// One test run covers every workspace. The list comes from the root package.json, the same list
// npm, the typecheck and scripts/guards/tests-ran.mjs use, so a new workspace can't be left out of
// the tests by forgetting to add it here.
const { workspaces } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  workspaces: string[];
};

export default defineConfig({
  test: {
    projects: workspaces,
    // A run that finds no test files fails (Vitest's default, stated so nobody flips it quietly).
    // CI also checks that every workspace ran tests (scripts/guards/tests-ran.mjs).
    passWithNoTests: false,
  },
});
