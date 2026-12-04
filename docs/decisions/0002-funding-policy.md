# 0002: Funding policy

- **Status:** proposed (the maintainer changes this to accepted when merging)
- **Date:** 2026-12-04
- **Decided by:** the maintainer (@Tyler-Pritchard)
- **Issue:** [#24](https://github.com/poliforge-org/poliforge/issues/24)

This record was not reviewed by a lawyer. It is not legal, tax or financial advice.

## Context
PoliForge's promise is neutrality: any lawful campaign gets the same software. Funding can put
that promise at risk. A single large funder, or a partisan one, invites fair questions about whose
interests the software serves, even if no influence is ever exercised.

Today PoliForge has no money, no funders and no legal entity, and costs come out of the
maintainer's pocket. The funding research for #24 (checked 2026-12-04) found:
- Almost nothing costs money until money arrives. Fiscal sponsors such as Open Source Collective
  take a share of donations (10%, plus payment processing fees), and GitHub Sponsors charges no
  fee on sponsorships from personal accounts (up to 6% from organizations).
- The programs checked ask for an active project with real usage first, for example Open Source
  Collective ("recent activity, significant usage, or both"), so money is unlikely soon.
- Harder questions (entity type, whether a charity can give away tools built for candidates,
  campaign-finance rules, money from candidates) can wait until money is offered. They are parked
  in [issue #25](https://github.com/poliforge-org/poliforge/issues/25).

So this is the cheapest moment to set the rules: before any offer exists, when nobody can say they
were written to fit one.

The AGPL license (decision 0001) already means no funder can own or close the code. This policy
covers what the license doesn't: influence over what gets built.

## Decision
Adopt the funding policy in [`docs/funding-policy.md`](../funding-policy.md), with the funders
list and decisions log in [`docs/funders.md`](../funders.md). The policy page holds the rules and
the maintainer's duties; this record holds the reasons. The two files are separate so the rules
can be protected from quiet edits ([issue #28](https://github.com/poliforge-org/poliforge/issues/28))
while the list stays easy to update.

## Alternatives considered
- **No policy until money arrives.** Free, but the rules would then be written while an offer is
  on the table, which is when they look most self-serving.
- **Publish names and amounts.** Most transparent. Lost because the maintainer prefers to share
  less about other people. Names are what let anyone check who funds the project, so they stay
  public; amounts add little, except for one very large funder, which the policy marks without an
  amount.
- **Name only funders above a threshold.** Would protect small donors' privacy. Lost, because a
  threshold lets many small gifts from one source go unseen. Donors are told before they give
  instead, so nobody is named by surprise.
- **Allow anonymous donations.** Brings in donors who want privacy, but makes it impossible to
  check who funds the project. Lost.
- **Decline by type of group (parties, committees, PACs) only.** Simple, but political money also
  flows through nonprofits, companies and unions, so the rule would be easy to get around, and
  would favor whichever side uses those routes more. Lost in favor of a test on what the
  organization has done, from public records, where unclear records mean no.
- **Also decline issue-advocacy groups that don't fund candidates or ballot measures.** Not
  chosen: there's no ideology-blind line between "advocacy" and ordinary civic groups, and rules
  2, 3 and 6 already stop any funder steering the software. Such funders are listed by name, so
  readers can look them up and judge for themselves.
- **Ban money from candidates.** Safest on appearances. Not chosen yet: a candidate who funds work
  that their opponents also get doesn't compromise neutrality, and the list marks candidates and
  officeholders. Whether it's legally sound is parked in
  [issue #25](https://github.com/poliforge-org/poliforge/issues/25).

All options cost nothing to adopt.

## Consequences
- Anyone can see who funds PoliForge, whether one funder dominates, which funders hold or seek
  office, and that funders can't steer it.
- Some donors who want anonymity, and most political money, will be turned away. Accepted.
- Every future funding source (donations, a fiscal sponsor, grants) must fit this policy before it
  is accepted. Payment channels that take money without contact need a way to hold and refund it.
- The maintainer takes on the duties listed in the policy: telling donors first, keeping the
  funders list and decisions log current, and deleting private records on time.
- Rule 4 is deliberately strict. It may turn away money from groups that are harmless in practice.
  Rule 7 gives them a way to challenge a refusal, and the log shows whether challenges succeed, so
  over-correction is visible. If it proves too strict, a new decision record can narrow it or roll
  it back.
- Rule 4 relies on public filings, so it catches groups that spend openly and can miss groups that
  spend through routes that don't have to file. That is the same kind of weakness the rejected
  type-based test had, in a different place. Rule 6 covers such spending when it comes to light,
  but some will go unseen. Accepted, because public records are the only test anyone can check.
- A future donations page should explain these rules and how to challenge a refusal, with a
  contact address once the project has one.
- Changing the rules needs a new decision record. Enforcing that in CI is
  [issue #28](https://github.com/poliforge-org/poliforge/issues/28).
- **Revisit if:** the legal research in
  [issue #25](https://github.com/poliforge-org/poliforge/issues/25) finds problems with candidate money or campaign-finance
  rules; PoliForge forms an entity or joins a fiscal sponsor whose rules differ; or a funder asks
  for terms that conflict with this policy.

## Sources
All checked 2026-12-04.
- Comparable wording on funder independence and partisan funding:
  https://citizenscount.org/donor-transparency-policy and https://newslit.org/gift-policy/
- Open Source Collective fee (10% of funds raised): https://opencollective.com/create/opensource
- Open Source Collective acceptance criteria: https://docs.oscollective.org/getting-started/acceptance-criteria
- GitHub Sponsors fees: https://docs.github.com/en/sponsors/sponsoring-open-source-contributors/about-sponsorships-fees-and-taxes
