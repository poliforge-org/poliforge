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
That brings in authentication, secrets handling, and campaign isolation: two campaigns may be
running against each other, so one must never be able to read another's data, and a test must
prove it.

The AI assistant also brings these requirements, all from `AGENTS.md`:
- golden-set tests for its output;
- prompts versioned in the repo, with a symmetry check on every prompt change;
- output is a draft, and nothing is sent or published without an explicit human action;
- the software says when it has no source rather than guessing;
- defence against prompt injection, because untrusted text (bills, web pages, user input) will
  reach a model that runs on the campaign's own key.

**Constraints.**
- **No budget.** Every service needs a free tier that covers a demo, and the project must not
  depend on one host.
- **Hosting is still open.** The hosting research
  ([#18](https://github.com/poliforge-org/poliforge/issues/18)) will say where campaign data
  lives: a hosted service, the campaign's own cloud account, or the campaign's own machine. This
  stack must not rule out any of those.
- **One maintainer reviews everything.** The main language must be one the reviewer reads
  fluently. Today that covers TypeScript and Python.
- **Older hardware.** Contributors, the maintainer included, may develop on older machines, such
  as Macs that can't run anything newer than macOS 12 Monterey. Self-hosting campaigns may use
  older Windows machines.
- **AGPL-3.0-or-later** (decision 0001). Every dependency must have an AGPL-compatible license.

**What older hardware means, checked 2026-12-06:**
- Node.js 24 doesn't publish macOS builds for anything older than macOS 13.5, and later versions
  are assumed to keep at least that minimum (the skeleton PR confirms it for Node 26). Node 22
  still runs on Monterey, but its support ends on 2027-04-30.
- Python's macOS installers support macOS 10.13 and later.
- Docker Desktop supports only the current macOS and the two before it, so older macOS is
  unsupported.
- Docker Desktop on Windows, with the WSL 2 backend, lists Windows 10 22H2 or Windows 11 23H2 or
  later, Enterprise, Pro or Education edition, and 8 GB of RAM. The same page also says Home and
  Education editions can run only Linux containers, which suggests Home works. Whether Docker is
  realistic on a campaign's Home laptop is unclear from the source, and is left to #18.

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
| `apps/api` | The Hono API. When self-hosted it also serves the built web app, so an install is one Node process plus Postgres. On Vercel, Hono's static-file serving is ignored, so the demo build puts the web app where Vercel's CDN serves it instead. |
| `packages/db` | The Drizzle schema, migrations and the data-access functions. The only place that talks to the database. |
| `packages/sources/*` | One module per external data source (Open States, the Census Geocoder, the Washington election calendar). The only place each source is called from. The skeleton PR adds a guard that enforces this. |
| `packages/prompts` | Milestone 2: the AI prompts, versioned and readable, with their golden sets. |
| `scripts/guards` | The existing repo guards (bash and Node, no dependencies). |

### Local setup
- **The supported path is the dev container** (`.devcontainer/`, Node 26 + Postgres). It works the
  same on older Macs (where native Node 26 won't install), on Windows with WSL 2, and in GitHub
  Codespaces. Codespaces is free for personal accounts up to 120 core hours a month, which is
  about 60 hours on a 2-core machine.
- **Node 26 is held in place** by `engines` in `package.json`, an `.nvmrc` file, and the dev
  container image, so CI, the dev container and the host stay on the same version.
- **Native setup** (Node 26 + a Postgres container) works on newer machines.
- **One command** sets up and runs the tests in either path: `npm run setup`, then `npm test`.
  The skeleton PR makes this exact.

### Hosting
The stack has to run in each of these setups. Only the demo has a proposed default; where
campaigns' data lives is still open.
- **Public demo** (synthetic data only), proposed default: Vercel Hobby for the app, with Neon
  Free for Postgres. Both are free. Vercel runs Hono with no extra configuration, and static files
  are served from its CDN. Vercel's terms allow Hobby only for personal or non-commercial use, and
  don't define commercial use precisely. The project's own reading (not a ruling from Vercel) is
  that a free demo of an unfunded open-source project, with synthetic data, no ads and no
  payments, is non-commercial. If the project takes funding that pays people, or campaigns come to
  rely on the hosted app, it moves to Vercel Pro ($20 per developer seat per month) or another
  host.
- **Self-hosted:** Docker Compose with two services, the app and Postgres. No Kubernetes.
- **Hosted service for campaigns:** waits on #18. Any host that runs a Node process and Postgres
  works, so the choice can be made on cost and terms.

### Demo, sandbox and real use
These are modes of one codebase, set by configuration, not separate builds:
- a public demo with synthetic data, where AI access is vetted and expires (decided in the
  roadmap thread);
- a sandbox that saves synthetic data;
- a real install.

The skeleton defines only the setting. Milestone 2 decides what each mode allows, and enforces it
in code: demo mode refuses real-data features rather than relying on a sentence in the docs.

### Addresses typed into the lookup (milestone 1)
An address is personal data, even with no voter data around it.
- **Who sees it.** The only third party it is sent to for processing is the U.S. Census Bureau's
  Geocoder, to find the district. The host (and any CDN in front of it) sees it in transit, so
  request-body logging stays off on the host.
- **Browser to our API.** It travels in a POST request body. The web app never puts it in its own
  route or query string, so it stays out of browser history, `Referer` headers and analytics.
- **Our API to the Census Bureau.** The Geocoder's single-address lookup takes the address in a
  GET query string, so the address does appear in a URL on that hop and may sit in the Census
  Bureau's logs. The source module redacts the address from any URL it logs, and its errors never
  echo the address back.
- **Nothing kept.** It is never stored, logged or sent to analytics.
- **Tested.** Once the lookup exists, a test checks the redaction and the error messages.

### Campaign isolation (milestone 2)
Milestone 1 stores no campaign data, so nothing is built yet. Milestone 2 will enforce isolation
in two layers, and a test will prove both. What follows are constraints that milestone-2 decision
records may refine but not weaken. This section, the address rules above and the secrets rules
below are data policy rather than stack choice. They live here so the skeleton is built to them
from the start, and each can move into its own decision record if it grows.

**Layer 1: the application.**
- Every function in `packages/db` that touches campaign data requires a campaign ID in its
  signature, so code that forgets it doesn't compile.
- Nothing outside `packages/db` imports the database driver. A guard will check this (added with
  the skeleton).

**Layer 2: the database (Postgres 15 or later).** The mechanics below are a first draft. The
milestone-2 isolation decision record finalises them, and the isolation test proves them against
a real database. Postgres behaviour wins over this text wherever they disagree.
- Every campaign-owned table has a non-null `campaign_id`, row-level security enabled and forced
  (`FORCE ROW LEVEL SECURITY`), and policies for SELECT, INSERT, UPDATE and DELETE.
- Each policy matches `campaign_id` against a campaign setting that is set inside each
  transaction, never for the whole session. Pooled connections are reused across requests, and a
  session-wide setting would carry one campaign's ID into another campaign's request.
- The setting is made only with `set_config('app.campaign_id', $1, true)`, with the campaign ID as
  a bound parameter. `SET LOCAL` isn't used, because it can't take a bound parameter and would put
  the ID into the SQL text.
- The campaign ID comes only from the server-side authenticated session, never from anything the
  client sends.
- Policies read the setting as `NULLIF(current_setting('app.campaign_id', true), '')`. An unset
  campaign (missing on a new connection, or an empty string on a reused one) is then NULL. Reads,
  updates and deletes then match no rows (updates and deletes report 0 rows, with no error), and
  inserts fail the policy check with an error. All of these are safe, and the isolation test
  expects exactly them.
- Views over campaign tables are created with `security_invoker = true` (hence Postgres 15 or
  later), and no `SECURITY DEFINER` function touches a campaign table. Either runs with its
  owner's rights, which skip the policies whenever the owner is a superuser or has `BYPASSRLS`.
- The app connects as a role that doesn't own the tables, isn't a superuser and doesn't have
  `BYPASSRLS`. On campaign tables it is granted SELECT, INSERT, UPDATE and DELETE only: no
  TRUNCATE (which row-level security doesn't cover), REFERENCES or TRIGGER, and no DDL.
- Migrations run as a separate owner role that the running app never holds.
- Open points for the milestone-2 record:
  - casting the setting to the `campaign_id` type;
  - running `set_config` and the campaign queries in one transaction;
  - `campaign_id` in every unique key and foreign key on campaign tables;
  - what the test should expect from `RETURNING`, `ON CONFLICT` and `MERGE`;
  - that row-level security is not a defence against SQL injection, so queries stay
    parameterised.
- Drizzle declares the policies in the schema, so they're reviewed like code.
- A guard will fail CI if a table with `campaign_id` lacks forced row-level security or a policy
  for any of the four commands, if a view over one lacks `security_invoker`, if a `SECURITY
  DEFINER` function touches one, or if the app role holds more than those four privileges on it
  (added in milestone 2).

**The test.**
- It seeds two synthetic campaigns and proves that neither can read, change or delete the other's
  rows.
- It proves that with no campaign set, reads return nothing, updates and deletes change nothing,
  inserts are refused, and TRUNCATE is denied.
- It proves that a pooled connection reused from one campaign's request carries no campaign into
  the next request.

**Data kept.** Every decision that adds a campaign-data table states which fields it stores, why,
and how long it keeps them.

**If campaign data ends up on the campaign's own machine** (#18), that install holds one campaign,
so the database itself is the isolation boundary. SQLite would then be an option. Layer 1 keeps
that open, because no code outside `packages/db` knows which database it talks to. Moving to
SQLite would need its own decision record.

### Secrets
- Keys come from the environment only, through one config module that fails at startup with a
  clear message naming any missing variable, never its value.
- `.env.example` lists names with placeholder values.
- Nothing secret goes into the web app's bundle.
  - By default Vite exposes only variables prefixed `VITE_`, and none of those may be secret.
  - Vite's `envPrefix` and `define` settings can put other variables into the bundle, so they stay
    unset.
  - In CI, the web app is built with distinctive placeholder values for every variable in
    `.env.example`. The build fails if any of those values appears in the output, which catches a
    leaked value, not just a leaked name.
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
- **Limits.**
  - The workflow checks read YAML as text, not as YAML. YAML written to hide a key gets past them:
    escaped key names, explicit `? uses` keys, and anchors or aliases used as keys.
  - Container images named with `image:` or `container:` aren't checked
    ([#6](https://github.com/poliforge-org/poliforge/issues/6) adds that).
  - When a workflow runs, the real enforcement of pinning is the repository setting that requires
    actions pinned to a full commit SHA. It was on when the repository settings were last checked,
    on 2026-11-08. The guard catches ordinary mistakes early.
  - Reviewers read every change to `.github/` and `scripts/guards/` themselves.
- **Which guards stay dependency-free.** The repo-hygiene, workflow and PR-description guards
  stay dependency-free bash and Node, always. They check the things that protect everything
  else, so they must not be "simplified" onto a dependency.
- **Guards over the stack's own source code** (one module per source, database access, row-level
  security) may use the stack's dev dependencies, such as the TypeScript parser. Those jobs:
  - install with `npm ci --ignore-scripts` from the lockfile, so dependencies' install scripts
    don't run;
  - get no secrets and read-only permissions;
  - have every dependency update reviewed by a person (Dependabot only proposes).
- **The new stack CI follows the same rules:**
  - actions are pinned to a full commit SHA, and checkout uses `persist-credentials: false`;
  - permissions are read-only;
  - a test run that finds no tests fails, and no test step uses `continue-on-error`;
  - it uses none of these triggers: `pull_request_target`, `workflow_run`, `issue_comment`,
    `issues`, `discussion` or `discussion_comment`.

  `AGENTS.md` and the repo-hygiene guard currently ban only the first three triggers.
  [#7](https://github.com/poliforge-org/poliforge/issues/7) extends the guard to the other three.
- **Revisit** if a guard has to understand YAML structure: add a pinned parser then, rather than
  more text matching.

## Alternatives considered

- **Next.js (TypeScript, full-stack framework).** Mature, and native to Vercel. Lost on three
  counts.
  - It's more framework than milestone 1 needs, and plain React is what the current reviewer
    knows best.
  - It ships frequent security releases. On 2026-12-01 a release for 2026-12-15 was announced,
    fixing eight high-severity issues among others. Each one would be a forced upgrade for a
    single maintainer.
  - Running it anywhere other than Vercel works, but it's the less-trodden path.
  - Cost: free on Vercel Hobby, same as this choice.
- **Python (FastAPI) backend + TypeScript frontend.** Python is natural for ingestion, and it
  runs natively on the maintainer's Mac. Lost because:
  - it means two toolchains, two CI pipelines and two Dependabot ecosystems;
  - every guard (one module per source, campaign isolation) would have to be written twice;
  - the API contract between the two halves has to be kept in sync;
  - the frontend still needs Node, so the hardware problem stays.
  - Cost: the API needs its own host. Render Free sleeps after 15 minutes idle. Railway's Free
    plan includes $5 of usage a month, and Hobby costs $5 a month.
- **A static site for milestone 1, with a backend later.** The cheapest to host: Cloudflare
  serves static files free and without limit. Lost as a stack choice because address lookup still
  needs a server call, and milestone 2 needs a backend anyway, so the choice would only be
  postponed. Kept as a tactic: district pages can be pre-rendered later if traffic or search
  ranking calls for it.
- **Hosts considered for the demo.**
  - **Neon Free:** the proposed demo default, as above.
  - **Supabase Free:** 500 MB database, pauses after a week without activity.
  - **Render Free:** free Postgres expires after 30 days.
  - **Railway:** a simple Node + Postgres host. In a security incident on 2026-10-20 to 21, an
    attacker reached internal systems and decrypted some customers' environment variables.
    Railway's own report (2026-11-10) gives an upper bound of about 100,000 workspaces (1.85%)
    and says AI provider keys were the attacker's primary target, which is exactly what
    PoliForge's hosted service will hold. That isn't disqualifying, but it's worth
    weighing for a service that will hold campaigns' keys.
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
- Add the skeleton and its CI (the second PR for #3), including:
  - the source-module guard;
  - the database-driver import guard;
  - the build check that no placeholder secret values appear in the built web app;
  - Docker Compose that doesn't publish Postgres's port to the host, has no default database
    password, and binds the app to localhost unless configured otherwise;
  - `npm ci --ignore-scripts` in the stack CI as well as the guard jobs, unless a dependency
    proves it needs its install script (named in the PR);
  - rate limiting on the address lookup, and HTTPS on the call to the Census Geocoder;
  - dev-container and Docker Compose images pinned to a digest.
- Add npm to Dependabot.
- Check every dependency's license (MIT, BSD, Apache-2.0 or similar, with anything else named in
  the PR).
- Keep `packages/db` the only door to the database.
- In milestone 2:
  - add the row-level-security guard and the isolation test;
  - write decision records for:
    - demo-mode limits, including what is collected about people given demo access and how long
      it is kept;
    - storing campaigns' model keys;
    - defending against prompt injection.

    The last two are gates: no code that calls a model merges before both are accepted.
  - extend the "Data kept" rule to logs and backups: how long each is kept, and that they hold no
    campaign content.
- Once this record is accepted, update the status line in `AGENTS.md` that says the stack "is not
  chosen yet". That file changes only with the maintainer's approval.

**Revisit if:**
- #18 decides campaign data lives on campaigns' own machines (consider SQLite, or a packaged
  desktop app);
- Vercel's or Neon's free terms change so the demo no longer fits, or the project takes funding
  that pays people (Vercel Hobby is for non-commercial use only);
- the maintainer's development setup stops working (Docker or the editor can no longer run on the
  maintainer's hardware), in which case Codespaces becomes the default;
- ingestion grows into real data processing (consider a Python job, via its own decision record);
- Hono, Vite or Drizzle stops being maintained.

## Sources

All checked 2026-12-06.
- Node.js v22 to v24 migration notes (macOS 13.5 minimum):
  https://nodejs.org/en/blog/migrations/v22-to-v24
- Node.js releases: https://nodejs.org/about/releases/
- Node.js release lines and end-of-life dates (Node 22: 2027-04-30):
  https://nodesource.com/blog/nodejs-versions-lts-eol-outdated-release-risks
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
