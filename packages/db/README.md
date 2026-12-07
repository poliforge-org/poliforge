# packages/db

The only door to the database ([decision 0003](../../docs/decisions/0003-stack.md)). Nothing here
yet: it arrives with the first feature that stores data (milestone 1's public records).

When it does, it will hold:
- the Drizzle ORM schema and migrations, for PostgreSQL 15 or later;
- the data-access functions the rest of the code calls. In milestone 2, every function that
  touches campaign data takes a campaign ID, and Postgres row-level security backs that up (see
  0003 and issue #30).

Only this folder may import a database driver or Drizzle, or list one as a dependency.
`scripts/guards/boundaries.mjs` enforces that, using the package list in
[`scripts/guards/boundaries.json`](../../scripts/guards/boundaries.json).

Every decision that adds a table holding campaign data must state which fields it stores, why,
and how long it keeps them (decision 0003).
