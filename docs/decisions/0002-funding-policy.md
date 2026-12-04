# 0002: Funding policy

- **Status:** proposed
- **Date:** 2026-12-04
- **Decided by:** the maintainer (@Tyler-Pritchard)
- **Issue:** #24

This record was not reviewed by a lawyer. It is not legal, tax or financial advice.

## Context
PoliForge's promise is neutrality: any lawful campaign gets the same software. Funding can put
that promise at risk. A single large funder, or a partisan one, invites fair questions about whose
interests the software serves, even if no influence is ever exercised.

Today PoliForge has no money, no funders and no legal entity, and costs come out of the
maintainer's pocket. The funding research (#24) found that almost every credit program, fiscal
sponsor and grant asks for an active project with real users first, so money is unlikely soon.
Writing the rules now costs nothing, answers the question before any money exists, and is
something grant reviewers look for.

The AGPL license (decision 0001) already means no funder can own or close the code. This policy
covers what the license doesn't: influence over what gets built.

## Decision
Adopt the public funding policy in [`docs/funding-policy.md`](../funding-policy.md):
- every funder is named publicly; amounts are not published by default;
- funders get no say over features, prompts, rankings or the order of work;
- nothing funded is exclusive to the funder;
- money from parties, PACs and campaign committees is declined, except groups doing only
  nonpartisan good-government work that support or oppose no candidate or party, judged by the
  same test whatever their politics;
- partisan individuals, including candidates, may give as individuals (provisional, see below);
- money that would break these rules can be refused or returned.

## Alternatives considered
- **No policy until money arrives.** Free, but the rules would then be written while an offer is
  on the table, which is when they look most self-serving.
- **Publish names and amounts.** Most transparent. Lost for now because the maintainer prefers to
  share less about other people, especially small individual donors. Can be added later.
- **Allow anonymous donations.** Brings in donors who want privacy, but makes it impossible for
  anyone to check who funds the project. Lost.
- **Ban all party and PAC money outright.** Simple, but would also turn away nonpartisan
  good-government groups. Lost in favour of a narrow, ideology-blind exception.
- **Ban money from candidates.** Safest on appearances. Not chosen yet: a candidate who funds work
  that their opponents also get doesn't compromise neutrality. Whether it's legally sound is parked
  in #25.

All options cost nothing to adopt.

## Consequences
- Anyone can see who funds PoliForge, and that funders can't steer it.
- Some donors who want anonymity, and most political money, will be turned away. Accepted.
- Every future funding source (donations, a fiscal sponsor, grants) must fit this policy before it
  is accepted.
- The funders list in `docs/funding-policy.md` must be kept current.
- **Revisit if:** the legal research in #25 finds problems with candidate money or campaign-finance
  rules; PoliForge forms an entity or joins a fiscal sponsor whose rules differ; or a funder asks
  for terms that conflict with this policy.

## Sources
All checked 2026-12-04. The full research is in the project's funding session report.
- Comparable wording on funder independence and partisan funding:
  https://citizenscount.org/donor-transparency-policy and https://newslit.org/gift-policy/
- Open Source Collective acceptance criteria (fiscal sponsor considered for later):
  https://docs.oscollective.org/getting-started/acceptance-criteria
