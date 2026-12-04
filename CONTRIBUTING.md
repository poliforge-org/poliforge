# Contributing to PoliForge

First off, thank you for your interest in contributing to **PoliForge** — an open-source initiative to transform how political campaigns are run and who gets to run them. This project welcomes engineers, designers, researchers, activists, and civic technologists of all backgrounds.

We are in early-stage development, so **your ideas and skills can have an outsized impact** on the system design and implementation.

---

## 🧭 Project Values

- **Transparency**: All code, documentation, and AI generation processes should be explainable and reviewable.
- **Accessibility**: We aim to remove barriers to entry in both politics and software development.
- **Modularity**: Each service should be independently deployable, replaceable, and maintainable.
- **Civic Neutrality**: Tools, not ideology. We build systems that empower others to advocate for their communities.

---

## 🛠 Ways You Can Contribute

### 🧑‍💻 Engineering
- Help define and build microservices
- Contribute to data ingestion, RAG pipelines, or LLM tooling
- Work on the API gateway and service communication layers
- Set up local dev tooling (Docker, CI/CD, logging)

### 📐 UX / UI / Docs
- Help mock up dashboard interfaces or content editors
- Improve README, service guides, and technical documentation

### 🧠 Strategy & Research
- Map campaign workflows to technical features
- Research legal/ethical compliance requirements
- Analyze API/data source viability (e.g., OpenStates, FEC, local laws)

### 🧪 Testing
- Create integration test suites
- Help implement service health checks and observability dashboards

---

## 🔧 Local Development (Coming Soon)
Each microservice will have its own README with setup instructions. In general:

1. Clone this repository and any services you want to work on
2. Follow `infra/docker-compose.yml` to spin up local services
3. Use the shared `.env` template or service-specific `.env` files

---

## 📬 Getting Started

1. Fork this repository (or any service repo)
2. Open an issue or join an active one to express interest
3. Submit a PR following our commit format and review guidelines (TBD)
4. Use clear commit messages and document major decisions in PRs

---

## 📎 Communication

- Issues and discussions will live in GitHub for transparency
- For more involved work, please include architecture sketches, diagrams, or workflow drafts when proposing a change
- Community chat (Discord/Matrix/email list) will be established once initial contributors onboard

---

## ⚖️ Code of Conduct

We follow the [Contributor Covenant 3.0](CODE_OF_CONDUCT.md). It says what's expected and how to report a problem. Why we chose it: [decision 0001](docs/decisions/0001-license.md). Respect and inclusion are non-negotiable. The goal is to empower people to build tools that empower others.

---

## 🏛 Governance

**Who decides today.** PoliForge has one maintainer, who reviews and merges every change and makes
the final call on direction. The rules for changing the repository are in `AGENTS.md`.

**How decisions are recorded.** Significant choices (license, stack, data sources, data policy)
are written down in [`docs/decisions/`](docs/decisions/): the context, the decision, the
alternatives and the consequences. Anyone can propose a change by opening an issue. A decision
record starts as "proposed" in a pull request. Once the maintainer approves it, its status is
changed to "accepted", with the date, in the last commit before merging.

**License and contribution terms.** PoliForge is licensed under the
[GNU AGPL, version 3 or later](LICENSE). Contributions are accepted under the
[Developer Certificate of Origin 1.1](https://developercertificate.org/): sign off each commit
with `git commit -s`, which adds a `Signed-off-by:` line certifying that you have the right to
submit the work under the project's license. The sign-off includes the name and email in your
git settings and stays public forever, so you may use your GitHub noreply address instead of a
personal one, and a pseudonym or your GitHub username instead of your legal name. You keep the copyright in your contributions. See
[decision 0001](docs/decisions/0001-license.md).

**Political views.** Contributors may support any party, candidate or cause, or none, and may
be working for rival campaigns. Everyone is treated the same under the code of conduct. Project
spaces are for building PoliForge, not for campaigning. Conduct reports are handled privately,
never in public issues or pull requests.

**What would change this.** One maintainer is a single point of failure, and it means conduct
reports about the maintainer have no independent route yet. When regular contributors arrive, the
project intends to add more maintainers, with the rules for adding and removing them recorded in a
decision record. Forming a nonprofit or foundation would also change who decides, and would be
recorded the same way.

---

Thank you again for contributing. This is not just software — it’s scaffolding for a more participatory democracy.

