# How PoliForge is funded

PoliForge is free, open-source software (AGPL-3.0-or-later). Every campaign gets the same software
on the same terms, whatever its party, or none. This policy sets the rules for money before any
arrives, so that nobody can buy influence over the software, and nobody has reason to think they
did.

The reasoning behind it is in [decision 0002](decisions/0002-funding-policy.md). The sections
"The rules" and "Donor information" change only through a new decision record in
[`docs/decisions/`](decisions/), never by a quiet edit. The "Funders" list and the "Decisions log"
are updated as money comes in or is refused.

## The rules

1. **Funders are named.** We publicly list everyone who funds PoliForge in the "Funders" list
   below. We don't accept anonymous money, or money from anyone who won't be named.
   - **Donors are told first.** Before we accept money, we tell the donor that their name will be
     listed here, and that it stays in this repository's public history even after it's removed
     from the page.
   - **Money that arrives first is held.** If money arrives before the donor has been told and has
     agreed, for example through a platform that takes payments without contact, we hold it and
     ask. If they don't agree within 30 days, or chose privacy on the platform, we refund it. We
     never list someone who hasn't agreed.
   - **No amounts.** We don't publish amounts. That changes only through a new decision record.
   - **One exception:** a funder who provided more than a quarter of the money PoliForge received
     in a calendar year is marked as such, still without the amount. We check this when we receive
     each payment and again at the end of each year, counting money as received before any fiscal
     sponsor's fee.
2. **Money buys no say.** Funders have no control over features, AI prompts, rankings, or the order
   work is done in. Priorities come from users' needs and are set in public, in this repository's
   issues. Money given for a particular piece of work is accepted only if that work was already a
   public issue before the offer.
3. **No exclusive features.** Anything funded is released to everyone, at the same time, under the
   same license.
4. **Party, PAC and campaign money.** We decline money from political parties, campaign committees
   (including ballot-measure committees) and political action committees (PACs). The one exception
   is a PAC that, in the past four years, has made no contributions or independent expenditures for
   or against any candidate, party or ballot measure. The maintainer checks the Federal Election
   Commission's records and those of every state where the group is active, and logs each
   decision, with the records checked and the reason. If the records are missing or unclear, the
   money is declined. The same test applies whatever the group's politics.
5. **Individuals can have politics.** People who are partisan, including candidates, may give as
   individuals from their own personal money, under these same rules, knowing their opponents get
   the same software. Money from a campaign account counts as campaign money under rule 4. A funder
   who is a current candidate or officeholder is marked as such in the list.
   *This rule is provisional until the legal questions in
   [issue #25](https://github.com/poliforge-org/poliforge/issues/25) are answered.*
6. **We can refuse or return money** that would break these rules, or that comes with conditions or
   publicity that would make PoliForge look aligned with a party, candidate or cause. Every refusal
   or return is logged with the rule used and the reason. These rules apply the same way whatever
   the funder's politics.

Groups that take positions on issues but don't fund candidates, parties or ballot measures (for
example advocacy nonprofits and foundations) are not covered by rule 4. They may fund PoliForge,
named like everyone else, and rules 2, 3 and 6 limit what their money can do.

## Donor information

The list shows only the name the funder chooses to be listed under, and the marks described in the
rules. No location, employer or contact details.

We keep only the other information the payment channel or the law requires, outside this
repository, for as long as the law requires, and then delete it.

A funder's name is removed from the list one year after their last payment, or sooner if they ask
once they've stopped funding. Removed names stay in the repository's history.

## Funders

The maintainer updates this list before accepting any payment from a new funder.

Format: **Name**, funding since (month year), last payment (month year), and any marks:
*over a quarter of funding in YEAR*, *current candidate or officeholder*.

None yet.

## Decisions log

Every decision under rule 4, and every refusal or return under rule 6. Each entry gives the date,
the rule, the reason and the type of funder (for example individual, PAC, company, advocacy
nonprofit). A private individual's name, and anything else that would identify them, is left out;
organisations and public figures are named.

None yet.
