# apps/web

PoliForge's web app: React, built with [Vite](https://vite.dev/)
([decision 0003](../../docs/decisions/0003-stack.md)). It talks only to `apps/api`.

```bash
npm run dev:web            # from the repository root; run npm run dev:api alongside it
npm run build --workspace apps/web
```

In development, Vite forwards `/api` requests to the API on `127.0.0.1:3000`.

Rules that apply here:
- **Nothing sent to the browser is secret.** Vite exposes only variables prefixed `VITE_`, and none
  of those may hold a secret. Don't set `envPrefix`, and don't pass environment variables to
  `define`. CI builds the app with placeholder values for every variable in `.env.example` and
  fails if any of them appears in the output.
- **Personal data stays out of URLs.** For example, an address typed into the lookup is sent in a
  request body, never put in the page's route or query string.
- Every fact shown about a person, bill or vote links to its source, with the date it was
  retrieved (`AGENTS.md`).
