/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Secrets must never reach the browser bundle. Vite only exposes variables prefixed VITE_, and
// none of those may be secret. Don't set `envPrefix`, and don't pass environment variables (for
// example from loadEnv) to `define`: either can put a secret into the bundle. CI builds the app
// with placeholder values for every variable in .env.example and fails if any of them appears in
// the output (scripts/guards/bundle-secrets.mjs).
export default defineConfig({
  plugins: [react()],
  server: {
    // The API runs separately in development; forward its routes.
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
  test: {
    environment: 'node',
  },
});
