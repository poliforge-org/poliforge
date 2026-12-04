# 0001: License, contribution terms and code of conduct

- **Status:** accepted
- **Date:** 2026-12-04
- **Decided by:** the maintainer (@Tyler-Pritchard)
- **Issue:** #2

This record was not reviewed by a lawyer. It is not legal advice.

## Context
PoliForge had no license. Without one, nobody else may legally use, copy or change the code, and
outside contributions can't safely be accepted. The license has to be settled before the first
outside contribution: once others hold copyright in parts of the code, moving away from a copyleft
license needs every one of them to agree.

As of this record, all code in the repository was written for the project by the maintainer. No
one else has contributed code.

What the project wants from a license:
- **Keep PoliForge a public good.** The goal is to give campaigns without money the tools
  well-funded campaigns have. The project does not plan to sell PoliForge or a commercial license.
- **Stop closed forks.** Nobody should be able to take PoliForge, improve it, and sell a closed
  version back to the campaigns it was built for.
- **Neutrality.** The same terms apply to everyone. PoliForge is built for candidate and
  ballot-measure campaigns, but it bars no one. An open-source license can't: the Open Source
  Definition says "The license must not discriminate against any person or group of persons"
  (item 5), and must not restrict use "in a specific field of endeavor" (item 6). A clause such as
  "not for PACs" would make the license not open source.
- **Low cost.** One maintainer, no budget. Contribution terms shouldn't need a paid service.

## Decision
- **License: GNU Affero General Public License, version 3 or any later version**
  (SPDX `AGPL-3.0-or-later`). `LICENSE` holds the unmodified official text.
- **Contribution terms: Developer Certificate of Origin 1.1** (DCO). Each commit carries a
  `Signed-off-by:` line. A pseudonym or GitHub username and a GitHub noreply address are
  accepted, because contributors may work for rival campaigns and the sign-off is public forever.
  No contributor license agreement (CLA).
- **Code of conduct: Contributor Covenant 3.0.** Its text is unchanged except for its two
  placeholders. The reporting placeholder now points to GitHub's "Report to repository admins"
  option, keeps a marked placeholder for a project email address, and adds a paragraph on
  reports about the maintainer. The enforcement placeholder is replaced by one sentence adopting
  the ladder as written. "Community Managers" in the ladder's last paragraph is upstream wording.

## Alternatives considered

### License
| | AGPLv3 (chosen) | MIT | Apache-2.0 |
|---|---|---|---|
| A campaign uses PoliForge unchanged | Allowed, no extra duties | Allowed | Allowed |
| A consultant or vendor changes it and runs it for clients over a network | Must offer those users the changed source, under AGPL | May keep changes closed | May keep changes closed |
| A company runs a closed, hosted fork | Not allowed | Allowed | Allowed |
| Other projects reuse the code | Only under AGPL (or GPLv3) | Freely, under any license | Freely, with an explicit patent grant |
| Takes in MIT, BSD and Apache-2.0 dependencies | Yes | Yes | Yes |
| Cost | None | None | None |

- **MIT** lost because it allows exactly the closed fork the project wants to prevent. It would
  maximise reuse and corporate contribution.
- **Apache-2.0** lost for the same reason. Its explicit patent grant is good, but AGPLv3 has a
  patent grant too (section 11).

### Contribution terms
- **CLA** lost. It would let the project relicense contributors' code later, for example to sell
  a commercial license. The project doesn't plan to, a CLA puts contributors off, and it usually
  needs a bot or service.
- **No terms at all** lost. A DCO costs nothing and records that each contributor had the right
  to submit their code.

### "Version 3 only" vs "version 3 or later"
"Or later" lets PoliForge move to a future AGPL version from the Free Software Foundation (FSF).
Without a CLA, it is the only practical way to do that. The cost is trusting the FSF's future
versions. The maintainer can switch to "only" before outside code arrives.

## Consequences
- **Campaigns and volunteers** can use, copy and change PoliForge freely. The license covers code,
  not campaign data.
- **Anyone who changes PoliForge and lets others use it over a network** must offer those users
  the changed source (AGPLv3 section 13). That includes a campaign that customises it for its
  staff and volunteers. Unchanged use carries no such duty.
- **The project's own hosted instances** (for example a public sandbox) meet the duty by running
  code that is already public in this repository.
- **Some companies ban AGPL code,** so corporate contributions and reuse by MIT-licensed civic-tech
  projects will be lower. This is accepted.
- **Relicensing later** to a non-copyleft license would need every contributor's agreement. Each
  contributor keeps copyright in their own contributions.
- **The maintainer keeps full rights to his own code,** but not to contributors' code.
- **Dependencies:** MIT, BSD and Apache-2.0 packages are compatible. GPLv2-only packages are not,
  and should be flagged in review.
- **Follow-up:** a guard in `scripts/guards/` that checks every commit in a PR has a DCO sign-off,
  with tests, in its own issue. It should accept pseudonyms and GitHub noreply addresses, and
  print no email addresses beyond what git already shows. Commits written by AI
  agents need a human sign-off, so the guard and the workflow for agent commits must handle that.
  The same issue can add a check that `LICENSE` still matches the official text.
- **Follow-up:** a shared project contact address for conduct reports (with `SECURITY.md`).
  `CODE_OF_CONDUCT.md` has a marked placeholder until then.
- **Not done here:** per-file license headers. The FSF recommends them; the `LICENSE` file and the
  README notice are enough to start.
- **Revisit if:** the project forms a nonprofit or foundation that should hold copyright; a funder
  requires a different license; or a second maintainer joins (see Governance in
  `CONTRIBUTING.md`).

## Sources
All checked 2026-12-04.
- Open Source Definition, items 5 and 6: https://opensource.org/osd
- AGPLv3 text: https://www.gnu.org/licenses/agpl-3.0.txt. gnu.org was unreachable from the
  drafting environment, so the text was taken from choosealicense.com's copy
  (https://github.com/github/choosealicense.com/blob/gh-pages/_licenses/agpl-3.0.txt), with its
  page metadata removed. The maintainer then compared it with GNU's mirror copy
  (https://ftpmirror.gnu.org/Licenses/agpl-3.0.txt) using `diff`; the only difference was the
  line wrapping of two lines in the sample notice, which was corrected, so `LICENSE` now matches
  GNU's file exactly.
- License summaries (permissions, conditions, limitations): https://choosealicense.com/licenses/
- FSF on compatibility, including Apache-2.0 with GPLv3 and later:
  https://www.gnu.org/licenses/license-compatibility.en.html and
  https://www.gnu.org/licenses/license-list.html
- Developer Certificate of Origin 1.1: https://developercertificate.org/
- Contributor Covenant 3.0: https://www.contributor-covenant.org/version/3/0/
- GitHub content reporting: https://docs.github.com/en/communities/maintaining-your-safety-on-github/reporting-abuse-or-spam
  and https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-how-contributors-report-abuse-in-your-organizations-repository
