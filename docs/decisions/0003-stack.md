# 0003: Stack and architecture

- **Status:** proposed (the maintainer changes this to accepted when merging)
- **Date:** 2026-12-06
- **Decided by:** the maintainer (@Tyler-Pritchard)
- **Issue:** [#3](https://github.com/poliforge-org/poliforge/issues/3); also closes
  [#4](https://github.com/poliforge-org/poliforge/issues/4) (why the CI guards are written the way
  they are)

This record replaces the plan in [`docs/architecture.md`](../architecture.md) (April 2025: a
repository per service, Kubernetes, an API gateway, three databases, four languages). That plan
was far too heavy for a volunteer project with no budget.
[Issue #13](https://github.com/poliforge-org/poliforge/issues/13) rewrites the old documents to
match this one.

## Context

**What has to be built first.** Milestone 1
([#21](https://github.com/poliforge-org/poliforge/issues/21)) is a read-only public-records lookup
for Washington. Anyone picks a legislative district, or types an address. They then see who
represents it, what those legislators sponsored and how they voted, and upcoming election dates
and filing deadlines. Every fact links to its official source with the date it was retrieved.
There's no voter data, no AI and no accounts.

**What it has to grow into.** Milestone 2 adds campaign workspaces with accounts, an AI drafting
assistant that uses each campaign's own model key, and storage for each campaign's own inputs.
That brings in authentication, secrets handling, golden-set tests for AI output, and campaign
isolation: two campaigns may be running against each other, so one must never be able to read
another's data, and a test must prove it.

**Constraints.**
- **No budget.** Every service needs a free tier that covers a demo, and the project must not
  depend on one host.
- **Hosting is still open.** The hosting research
  ([#18](https://github.com/poliforge-org/poliforge/issues/18)) will say where campaign data
  lives: a hosted service, the campaign's own cloud account, or the campaign's own machine. This
  stack must not rule out any of those.
- **One maintainer reviews everything.** The main language must be one he reads fluently. He
  reads TypeScript and Python fluently.
- **Older hardware.** The maintainer develops on a Mac that can't run anything newer than macOS 12
  Monterey. Self-hosting campaigns may use older Windows machines.
- **AGPL-3.0-or-later** (decision 0001). Every dependency must have an AGPL-compatible license.

**What older hardware means, checked 2026-12-06:**
- Node.js 24 and later don't publish macOS builds for anything older than macOS 13.5. Node 22
  still runs on Monterey, but its support ends on 2027-04-30.
- Python's macOS installers support macOS 10.13 and later.
- Docker Desktop supports only the current macOS and the two before it. On older macOS, an
  installed copy keeps working but gets no updates.
- Docker Desktop on Windows needs Windows 10 22H2 or Windows 11 23H2 or later, with WSL 2 and
  8 GB of RAM.

A TypeScript frontend needs Node in every option, so picking Python for the backend wouldn't
remove the Node problem. The fix is the same in every option: develop inside a Linux container.

## Decision

**TypeScript end to end, in one repository.**
- **Frontend:** React, built with Vite.
- **Backend:** a Node.js API written with Hono.
- **Database:** PostgreSQL, reached through Drizzle ORM.
- **Tests and checks:** Vitest, ESLint and the TypeScript compiler (`tsc`).
- **Runtime:** Node 26 LTS everywhere: CI, the dev container, and hosting.

### Layout
One repository with npm workspaces. Folders, not repositories:

| Folder | What lives there |
|---|---|
| `apps/web` | The React app (Vite). Talks only to `apps/api`. |
| `apps/api` | The Hono API. In production it also serves the built web app, so a self-hosted install is one Node process plus Postgres. |
| `packages/db` | The Drizzle schema, migrations and the data-access functions. The only place that talks to the database. |
| `packages/sources/*` | One module per external data source (Open States, the Census Geocoder, the Washington election calendar). The only place each source is called from. A guard enforces this. |
| `scripts/guards` | The existing repo guards (bash and Node, no dependencies). |

### Local setup
- **The supported path is the dev container** (`.devcontainer/`, Node 26 + Postgres). It works the
  same on the maintainer's Mac, on Windows with WSL 2, and in GitHub Codespaces. Codespaces is
  free for personal accounts up to 120 core-hours a month, which is about 60 hours on a 2-core
  machine.
- **Native setup** (Node 26 + a Postgres container) works on newer machines.
- **One command** sets up and runs the tests in either path: `npm run setup`, then `npm test`.
  The skeleton PR makes this exact.

### Hosting
The stack has to run in each of these setups. None is chosen here.
- **Public demo** (synthetic data only): Vercel Hobby for the
  app, with Neon Free for Postgres. Both are free. Vercel runs Hono with no extra configuration,
  and static files are served from its CDN.
- **Self-hosted:** Docker Compose with two services, the app and Postgres. No Kubernetes.
- **Hosted service for campaigns:** waits on #18. Any host that runs a Node process and Postgres
  works, so the choice can be made on cost and terms.

### Demo, sandbox and real use
These are modes of one codebase, set by configuration, not separate builds:
- a public demo with synthetic data, where AI access is vetted and expires (decided in the
  roadmap thread);
- a sandbox that saves synthetic data;
- a real install.

The skeleton defines only the setting. Milestone 2 decides what each mode allows.

### Campaign isolation (milestone 2)
Milestone 1 stores no campaign data, so nothing is built yet. Milestone 2 will enforce isolation
in two layers and test both.
1. **Application.** Every function in `packages/db` that touches campaign data requires a campaign
   ID in its signature, so code that forgets it doesn't compile. Nothing outside `packages/db`
   imports the database driver. A guard checks this.
2. **Database (Postgres).** Every campaign-owned table has a non-null `campaign_id`, row-level
   security enabled, and a policy that matches it against the campaign set for the current
   transaction.
   - The app connects as a role that doesn't own the tables, so the policies apply to it.
   - Drizzle declares the policies in the schema, so they're reviewed like code.
   - A guard fails CI if a table with `campaign_id` lacks row-level security.
3. **The test.** It seeds two synthetic campaigns and proves that neither can read, change or
   delete the other's rows. It also proves that a query with no campaign set returns nothing.

**If campaign data ends up on the campaign's own machine** (#18), that install holds one campaign,
so the database itself is the isolation boundary. SQLite would then be an option. Layer 1 keeps
that open, because no code outside `packages/db` knows which database it talks to. Moving to
SQLite would need its own decision record.

### Secrets
- Keys come from the environment only, through one config module that fails at startup with a
  clear message naming any missing variable, never its value.
- `.env.example` lists names with placeholder values.
- Nothing secret goes into the web app's bundle: Vite exposes only variables prefixed `VITE_`, and
  none of those may be secret.
- How campaigns' own model keys are stored (milestone 2) needs its own decision record.

### Adding a second language
Allowed only through a decision record that names the job and why TypeScript can't do it well.
The likely candidate is Python for heavy data work.

### Why the CI guards are written the way they are (#4)
The guards in `scripts/guards/` are small bash and Node scripts in this repository, with no
dependencies. They run the same way locally and in CI (`bash scripts/guards/run-all.sh`).
- **Why.** Anyone can read exactly what is enforced, there's nothing to install, and no
  third-party action or package is trusted with the checks. A check that depends on nothing can't
  be broken by a dependency update.
- **Their own tests.** Each guard has tests that must fail when the guard stops catching what it
  was written for. `run-all.sh` fails if it finds no test files.
- **Limits.** The workflow checks read YAML as text, not as YAML, so YAML written to hide a key
  gets past them: escaped key names, explicit `? uses` keys, and anchors or aliases used as keys.
  Container images named with `image:` or `container:` aren't checked. GitHub's repository setting
  that requires actions pinned to a full commit SHA is the enforcement when a workflow runs. The
  guard catches ordinary mistakes early, and reviewers read every change to `.github/` and
  `scripts/guards/` themselves.
- **The new stack CI follows the same rules.** Actions are pinned to a full commit SHA. There are
  no `pull_request_target`, `workflow_run`, `issue_comment`, `issues`, `discussion` or
  `discussion_comment` triggers. Permissions are read-only. A test run that finds no tests fails,
  and no test step uses `continue-on-error`. Guards that need a real parser (for example, to check
  the stack's own source files) may use the stack's dev dependencies, because those are pinned by
  the lockfile and updated by Dependabot.
- **Revisit** if a guard has to understand YAML structure: add a pinned parser then, rather than
  more text matching.

## Alternatives considered

- **Next.js (TypeScript, full-stack framework).** Mature, and native to Vercel. Lost on three
  counts.
  - It's more framework than milestone 1 needs, and the maintainer knows plain React better.
  - It ships frequent security releases. The release scheduled for 2026-12-15 fixes eight
    high-severity issues. Each one would be a forced upgrade for a single maintainer.
  - Running it anywhere other than Vercel works, but it's the less-trodden path.
  - Cost: free on Vercel Hobby, same as this choice.
- **Python (FastAPI) backend + TypeScript frontend.** Python is natural for ingestion, and it
  runs natively on the maintainer's Mac. Lost because:
  - it means two toolchains, two CI pipelines and two Dependabot ecosystems;
  - every guard (one module per source, campaign isolation) would have to be written twice;
  - the API contract between the two halves has to be kept in sync;
  - the frontend still needs Node, so the hardware problem stays.
  - Cost: the API needs its own host. Render Free sleeps after 15 minutes idle. Railway's Free
    plan gives $1 of usage a month, and Hobby costs $5 a month.
- **A static site for milestone 1, with a backend later.** The cheapest to host: Cloudflare
  serves static files free and without limit. Lost as a stack choice because address lookup still
  needs a server call, and milestone 2 needs a backend anyway, so the choice would only be
  postponed. Kept as a tactic: district pages can be pre-rendered later if traffic or search
  ranking calls for it.
- **Hosts considered for the demo.**
  - **Neon Free:** chosen, as above.
  - **Supabase Free:** 500 MB database, pauses after a week without activity.
  - **Render Free:** free Postgres expires after 30 days.
  - **Railway:** a one-click template earns usage payouts, which is a small plus. It disclosed a
    security incident on 2026-10-21 that exposed customer environment variables. That isn't
    disqualifying, but it's worth weighing for a service that will hold campaigns' keys.
  - **Cloudflare Workers Free:** 100,000 requests a day and 10 ms of CPU per request. Tight for an
    API that queries a database.
  - None is ruled out for later. The stack runs on any of them.

## Consequences

**Easier:**
- One language and one toolchain for contributors and for review.
- Types are shared from the database to the page.
- The existing Node guards and CodeQL's JavaScript/TypeScript analysis cover everything.
- One process plus Postgres to self-host.

**Harder:**
- Ingestion code is a little more verbose in TypeScript than in Python.
- A single-page app is weaker for search engines than server-rendered pages. That's acceptable
  for a lookup tool; pre-rendering is the fix if needed.
- The maintainer's own setup depends on Docker (the dev container) or Codespaces.

**Now we have to:**
- Add the skeleton and its CI (the second PR for #3).
- Add npm to Dependabot.
- Check every dependency's license (MIT, BSD, Apache-2.0 or similar, with anything else named in
  the PR).
- Keep `packages/db` the only door to the database.

**Revisit if:**
- #18 decides campaign data lives on campaigns' own machines (consider SQLite, or a packaged
  desktop app);
- Vercel's or Neon's free terms change so the demo no longer fits;
- the maintainer's development setup stops working (Docker or the editor can no longer run on his
  hardware), in which case Codespaces becomes the default;
- ingestion grows into real data processing (consider a Python job, via its own decision record);
- Hono, Vite or Drizzle stops being maintained.

## Sources

All checked 2026-12-06.
- Node.js v22 to v24 migration notes (macOS 13.5 minimum):
  https://nodejs.org/en/blog/migrations/v22-to-v24
- Node.js releases: https://nodejs.org/about/releases/
- Using Python on macOS: https://docs.python.org/3/using/mac.html
- Docker Desktop on Mac, system requirements:
  https://docs.docker.com/desktop/setup/install/mac-install/
- Docker Desktop on Windows, system requirements:
  https://docs.docker.com/desktop/setup/install/windows-install/
- GitHub Codespaces billing:
  https://docs.github.com/en/billing/concepts/product-billing/github-codespaces
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Vercel Terms of Service (Hobby is for personal or non-commercial use): https://vercel.com/legal/terms
- Vercel supported Node.js versions:
  https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- Hono on Vercel: https://vercel.com/docs/frameworks/backend/hono
- Vite releases: https://vite.dev/releases
- Next.js blog (security releases): https://nextjs.org/blog
- Neon Free plan: https://neon.com/faqs/free-plan-limits-and-quotas
- Supabase pricing: https://supabase.com/pricing
- Render free tier: https://render.com/docs/free
- Railway pricing: https://docs.railway.com/pricing
- Railway incident report:
  https://blog.railway.com/p/incident-report-october-security-incident
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Drizzle row-level security: https://orm.drizzle.team/docs/rls
- Vitest `passWithNoTests` (default false): https://main.vitest.dev/config/passwithnotests
