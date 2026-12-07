<p align="center">
  <img src="./images/PF-logo-1.png" alt="PoliForge Logo" width="400"/>
</p>

# PoliForge

**The Open Operating System for Political Campaigns**

PoliForge is a modular, AI-powered platform designed to empower grassroots candidates and campaign staff with the strategic, analytical, and operational tools normally reserved for well-funded political machines. Our mission is to democratize access to political power — not by taking sides, but by leveling the playing field.

> “If you're not invited to the table, build your own — and make it collapsible so others can carry it, too.”

---

## Run it locally

PoliForge is one repository: a React web app (`apps/web`) and a Node.js API (`apps/api`), in
TypeScript ([decision 0003](docs/decisions/0003-stack.md)). Some sections further down still
describe the older multi-service plan; issue #13 rewrites them.

**Easiest: the dev container.** Open the repository in VS Code with the Dev Containers extension
(Docker needed), or in GitHub Codespaces. Everything below is already set up there.

**Or natively**, with Node.js 26 (see `.nvmrc`):

```bash
npm run setup     # installs exactly what package-lock.json lists, with install scripts off
npm run check     # the same npm scripts CI runs: typecheck, lint, tests, build and every guard
```

Then `npm run dev:api` and, in another terminal, `npm run dev:web`.

---

## 🛍️ Project Overview

PoliForge is built as a **microservice-oriented system**. Each service models a specific domain of a real political campaign — from strategic planning to constituent analysis, outreach coordination, and even counter-campaign strategy. By automating and simplifying critical processes, we aim to reduce the cost, complexity, and gatekeeping associated with running for office in the United States.

### 🔍 What PoliForge Does:
- Scrapes local legislation, news, and voting records
- Analyzes constituent demographics and political sentiment
- Drafts talking points, outreach content, and fundraising messages
- Manages calendars, events, volunteer coordination, and media assets
- Generates issue-based opposition research with citations
- Provides tools for campaign transparency and compliance

All modules are modular, transparent, and open-source — designed to be run individually or as a unified campaign engine.

---

## 🧱 Architecture at a Glance

PoliForge is composed of the following core services:

| Service | Description | Repo |
|--------|-------------|------|
| **Candidate Service** | Manages candidate profile, voice, schedule, and debate prep | _Coming soon_ |
| **Campaign Service** | Orchestrates campaign strategy, messaging, fundraising, and internal ops | _Coming soon_ |
| **Constituency Intelligence** | Collects and analyzes local voter data, trends, and issues | [Repo](https://github.com/tyler-pritchard/constituency-intel) |
| **Counter-Campaign Engine** | Gathers and visualizes opponent misalignments and receipts | _Coming soon_ |
| **Infrastructure Service** | Handles auth, compliance, observability, and data pipelines | _Coming soon_ |
| **Volunteer Mobilizer** | Organizes door-knocking, events, and people power | _Coming soon_ |
| **Event Media Manager** | Generates flyers, banners, decks, and social graphics | _Coming soon_ |
| **VoterBot AI** | Responds to voter questions, FAQs, and simulates town halls | _Coming soon_ |

Each service is deployed independently with Docker and Kubernetes support and can be extended or adapted per campaign.

---

## 📁 Repo Structure

This repository serves as the *central hub* for the project.

```
poliforge/
├── docs/                  # System diagrams, planning docs, vision roadmap
├── infra/                 # Helm charts, compose files, API gateway config
├── gateway/               # Reverse proxy or GraphQL mesh layer (TBD)
├── CONTRIBUTING.md        # How to get involved
├── LICENSE                # GNU AGPL v3 or later
├── README.md              # You are here
└── links.md               # GitHub URLs to all service repos (WIP)
```

Individual services will be hosted in their own public GitHub repositories and referenced here for discoverability and contribution.

---

## 🤝 Get Involved

We are currently in the **system architecture and design phase**. You can contribute by:

- Proposing features, user stories, or use cases
- Reviewing and helping design microservice boundaries
- Helping with compliance/legal research
- Setting up infrastructure and dev tooling
- Providing feedback as someone who has run or worked on a campaign

If you believe the political process should be more **accessible**, **transparent**, and **intelligent**, we’d love your voice in this project.

📬 Reach out by opening an issue or emailing the project maintainer.

---

## ⚠️ Ethics & Usage

PoliForge is a tool, not a platform for ideology. It can be used by candidates across the political spectrum, provided they do not violate U.S. law or GitHub's terms of service. We strongly encourage transparency, evidence-based messaging, and fair use of AI-generated content — but we also recognize that political truth is often contested.

We welcome conversations about ethics, risk, and digital democracy.

---

## 🌐 License

PoliForge is licensed under the [GNU Affero General Public License, version 3 or later](LICENSE)
(`AGPL-3.0-or-later`). Anyone may use, copy and change it, on the same terms. If you change
PoliForge and let others use it over a network, you must offer them your changed source code
under the same license. That keeps PoliForge and its improvements open: nobody can offer others a
closed, changed version. Why we chose it: [decision 0001](docs/decisions/0001-license.md). This
summary is not legal advice; the [license text](LICENSE) is what applies.

---

## 🔥 Why This Matters

Running for office shouldn't require a trust fund, a media empire, or a corporate war chest. The American people deserve representatives who can focus on policy, not fundraising; who can speak clearly, not strategically; who can run to serve — not to survive.

PoliForge exists to make that vision possible — one line of code at a time.

---

_“Build something they can’t ignore.”_

