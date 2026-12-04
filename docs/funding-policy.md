# How PoliForge is funded

PoliForge is free, open-source software (AGPL-3.0-or-later). Every campaign gets the same software
on the same terms, whatever its party, or none. This policy sets the rules for money before any
arrives, so that nobody can buy influence over the software, and nobody has reason to think they
did.

The reasoning behind it is in [decision 0002](decisions/0002-funding-policy.md). This page
changes only through a new decision record in [`docs/decisions/`](decisions/), never by a quiet
edit. Rule numbers are stable; a removed rule keeps its number, marked as withdrawn.

## The rules

1. **Funders are named.** We publicly list everyone who funds PoliForge in
   [`docs/funders.md`](funders.md), under their real name, or an organization's legal name. We
   don't accept anonymous money, or money from anyone who won't be named.
   - **Donors are told first.** Before we accept money, we tell the donor that their name will be
     listed here, and that it stays in this repository's public history even after it's removed
     from the page.
   - **Money that arrives first is held.** If money arrives before the donor has been told and has
     agreed, for example through a platform that takes payments without contact, we hold it and
     ask. If they don't agree within 30 days, or chose privacy on the platform, we refund it. We
     never list someone who hasn't agreed.
   - **No amounts.** We don't publish amounts. That changes only through a new decision record.
   - **One exception:** a funder who provided more than a quarter of the money PoliForge received
     in a calendar year is marked as such for that year, still without the amount. We check this
     once, after each year ends, counting money as received before any fees.
2. **Money buys no say.** Funders have no control over features, AI prompts, rankings, or the order
   work is done in. Priorities come from users' needs and are set in public, in this repository's
   issues. Money given for a particular piece of work is accepted only if that work was already a
   public issue before the offer.
3. **No exclusive features.** Anything funded is released to everyone, at the same time, under the
   same license.
4. **Political money.** We decline money from political parties and campaign committees
   (including ballot-measure committees). We also decline money from any other organization (PAC,
   nonprofit, company, union or other group) that, in the past four years, made contributions,
   independent expenditures or electioneering communications for or against any candidate, party
   or ballot measure. The maintainer checks the Federal Election Commission's records and those of
   every state where the organization is active, and logs each decision with the records checked.
   No filings found counts as no such activity; filings that are unclear count as activity, and
   the money is declined. The same test applies whatever the organization's politics.
   *This rule is deliberately strict and provisional. It may be narrowed or rolled back through a
   new decision record if it turns away money it shouldn't, or after the legal questions in
   [issue #25](https://github.com/poliforge-org/poliforge/issues/25) are answered.*
5. **Individuals can have politics.** People who are partisan, including candidates, may give as
   individuals from their own personal money, under these same rules, knowing their opponents get
   the same software. Before giving, the donor confirms the money is their own and not from a
   campaign, party or political committee; money that isn't counts under rule 4. A funder who is a
   current candidate, officeholder, or official of a party or political committee is marked as
   such, checked at each payment and each year end.
   *This rule is provisional until the legal questions in
   [issue #25](https://github.com/poliforge-org/poliforge/issues/25) are answered.*
6. **We can refuse or return money** that would break these rules, or that comes with conditions or
   publicity that would make PoliForge look aligned with a party, candidate or cause. The test is
   whether we would refuse the same conditions or publicity if the funder's politics were
   reversed. Every refusal or return is logged with the rule used and the reason. These rules apply
   the same way whatever the funder's politics.
7. **Refusals can be challenged.** Anyone whose money was refused under rule 4 or rule 6 can ask
   for the decision to be looked at again, and say why. The answer, and whether the decision
   changed, is added to the decisions log. Until the project has a contact address, requests go
   through a GitHub issue or a private message to the maintainer.

Organizations that take positions on issues but haven't funded candidates, parties or ballot
measures in the past four years (for example many advocacy nonprofits and foundations) pass rule 4.
They may fund PoliForge, listed with their type like everyone else, and rules 2, 3 and 6 limit
what their money can do.

## Donor information

The list shows only the funder's name, the type of funder, the year they started, and the marks
described in the rules. No location, employer or contact details.

Everything else stays outside this repository:
- information the payment channel or the law requires, kept as long as the law requires, then
  deleted;
- each donor's agreement to be listed, and their payment dates, kept while they're listed and for
  one year after, then deleted;
- contact details of donors whose money was refunded, deleted once the refund clears.

A funder's name is removed from the list one year after their last payment, or sooner if they ask
once they've stopped funding. Removed names stay in the repository's history.

## Funders and decisions

The list of funders and the log of decisions are kept in [`docs/funders.md`](funders.md), which
the maintainer updates as money comes in or is refused.
