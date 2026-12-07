# apps/api

PoliForge's API, written with [Hono](https://hono.dev/) and run on Node.js 26
([decision 0003](../../docs/decisions/0003-stack.md)).

- `src/app.ts`: the routes. Tests and hosts that import the app (such as Vercel) use this.
- `src/main.ts`: starts a Node server, for local development and self-hosting.
- `src/config.ts`: the only place settings are read from the environment. A missing setting
  fails at startup with a message naming it, never its value.

```bash
npm run dev:api            # from the repository root; restarts on change
npm test                   # all tests, from the root
```

In development, Node 26 runs the TypeScript in `src/` directly (it strips the types). TypeScript is
set to `erasableSyntaxOnly`, so code Node can't run that way (enums, for example) fails the
typecheck. `npm run build` compiles to `dist/` for production. `npm run typecheck` writes its
bookkeeping to `.tsbuild/`, which is gitignored.

By default it listens on `127.0.0.1:3000`, so a self-hosted install isn't reachable from other
machines unless `HOST` is set on purpose. See `.env.example` at the root.

Rules that apply here:
- The API never calls an external data source directly. Each source has one module under
  `packages/sources/`.
- The API never imports a database driver. Only `packages/db` talks to the database.
- `scripts/guards/boundaries.mjs` enforces both.
