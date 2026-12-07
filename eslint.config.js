import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/node_modules/', '**/dist/', '**/.tsbuild/', 'coverage/'],
  },
  js.configs.recommended,
  {
    // TypeScript in the apps and packages: type-aware rules.
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Root config files, the Node guard scripts, and Vite's config. Vite's config is also in the web
    // app's TypeScript project, but it runs in Node at build time, so it gets the Node rules here.
    files: ['*.{js,ts}', 'apps/*/vite.config.ts', 'scripts/**/*.mjs'],
    extends: [tseslint.configs.base, tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
);
