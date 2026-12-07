# packages/sources

One module per external data source ([decision 0003](../../docs/decisions/0003-stack.md)). Each
source is reached from its own module only (`AGENTS.md`), so its terms, rate limits and failure
handling live in one place.

The sources, their modules and their hosts are listed in
[`scripts/guards/boundaries.json`](../../scripts/guards/boundaries.json).
`scripts/guards/boundaries.mjs` fails CI if a source's host appears anywhere outside its module
(documentation excepted).

| Source | Module (planned) | Used for |
|---|---|---|
| Open States | `open-states/` | Legislators, bills and votes |
| U.S. Census Bureau Geocoder | `census-geocoder/` | Address to legislative district |
| Washington Secretary of State | `wa-sos/` | Election dates and filing deadlines |

No module exists yet; each arrives with the milestone 1 feature that needs it. #19 confirms each
source's terms and limits first.

Every module must:
- keep the source URL and retrieval date with every record it returns;
- read its keys from the environment through one config function, never hard-code them or read
  `process.env` all over. That function moves to a shared `packages/config` when the first source
  module needs it, so packages never depend on `apps/api`;
- never log personal data. The Census Geocoder takes an address in its URL, so that module redacts
  the address from anything it logs, and its errors never echo the address back. A test must
  prove both (decision 0003).

Adding a source means adding it to `boundaries.json`, stating its cost and terms in the PR, and
getting the maintainer's approval.
