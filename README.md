<div align="center">

<img src="assets/readme/hero.gif" width="1200" alt="PIMX STUDY: a 3D study workspace with Discrete Mathematics, Physics I, Math 1 cards, PDF notes, and an orbiting atom" />

**[English](README.md) · [🇮🇷 فارسی](README.fa.md)**

</div>

# 📚 PIMX STUDY

<!-- pimx-live-site:start -->
## Live website

**[Open PIMXSTUDY ↗](https://pimxstudy.pages.dev/)**
<!-- pimx-live-site:end -->

A Persian-first AI study workspace and PWA built with Next.js for **Discrete Mathematics**, **Physics I**, and **Math 1** (grounded in the bundled Farshteh Mizani PDF index), featuring BYOK multi-provider routing, a 3-role team solver, local per-subject memory, and Cloudflare Pages + D1 support.

[GitHub](https://github.com/MOHAMMADREZAABEDINPOOR/PIMX_STUDY) · [PIMX / Profile](https://github.com/MOHAMMADREZAABEDINPOOR) · [Static artwork](assets/readme/hero.png)

![LEARNING / PERSIAN STEM STUDY WORKSPACE](assets/readme/identity.svg)

| At a glance | Details |
|:---|:---|
| 📚 Experience | Persian STEM study web application & PWA |
| 🧮 Subjects | Discrete Mathematics · Physics I · Math 1 (PDF-grounded) |
| 🧰 Built with | `React` · `Next.js` · `TypeScript` · `Tailwind CSS` · `Three.js` · `Motion` · `KaTeX` |
| ☁️ Hosting | Cloudflare Pages (`out/` + `functions/`) & D1 (`DB`) or standalone Node.js |
| 🌐 Documentation | [English](README.md) · [فارسی](README.fa.md) |

[✨ Features](#features) · [🧰 Stack](#stack) · [🚀 Getting started](#getting-started) · [⚙️ Configuration](#configuration) · [🌍 Deployment](#deployment)

---

<a id="features"></a>

## ✨ Features

| Area | Included capability |
|:---|:---|
| 📐 Three subject assistants | Dedicated workspaces and prompts for **Discrete Mathematics**, **Physics I**, and **Math 1** (using the bundled Farshteh Mizani PDF index—no re-upload required) |
| 🔌 Bring-Your-Own-Key routing | Connect built-in or custom OpenAI/Anthropic-compatible endpoints, local models, or auto-detected base URLs with key rotation and fallback |
| 🧠 3-role team solving | Optional per-subject **Team & Thinking** mode: solver and reviewer run in parallel, followed by a synthesizer (up to 3 model requests per turn) |
| 📎 Attachments & math rendering | Supports up to 4 attachments (7 MB total per message) with KaTeX math formulas and Markdown rendering |
| 💾 Local-first memory & backup | Conversations, study memory, usage/cost counters, and preferences stay in browser storage per account with portable JSON backup/restore |
| 👤 Accounts & security | Optional server accounts on SQLite or Cloudflare D1, Gmail SMTP one-time codes & device alerts, admin panel (`/admin`), and Turnstile verification |

<a id="stack"></a>

## 🧰 Stack

| Tool | Version / source |
|---|---|
| React | `^19.2.1` |
| Next.js | `^15.4.9` |
| TypeScript | `5.9.3` |
| Tailwind CSS | `4.1.11` |
| Three.js | `^0.187.0` |
| Motion | `^14.14.0` |
| KaTeX | `^0.19.1` |
| GSAP | `^3.15.1` |

<a id="getting-started"></a>

## 🚀 Getting started

Requires **Node.js 22.13+** (see `package.json`).

```bash
git clone https://github.com/MOHAMMADREZAABEDINPOOR/PIMX_STUDY.git
cd PIMX_STUDY

npm ci
npm run dev
```

Open `http://localhost:3000/` for the landing page and `http://localhost:3000/chat` for the study workspace.

For a production Node.js build:

```bash
npm test
npx tsc --noEmit
npm run build
npm start
```

> If deploying `.next/standalone/server.js`, copy `public` to `.next/standalone/public` and `.next/static` to `.next/standalone/.next/static`.

<a id="configuration"></a>

## ⚙️ Configuration

Variables declared in `.env.example` and `wrangler.jsonc`. Supply secrets only in `.env.local` or your hosting environment—never commit them.

| Name | Role |
|---|---|
| `SITE_URL` | Canonical HTTPS site origin (e.g. `https://pimxstudy.pages.dev`) |
| `CONTACT_EMAIL` | Public/reply-to contact email address |
| `ENABLE_ANALYTICS` | Enables public path analytics when set to `1` (disabled by default) |
| `PROXY_ALLOWED_HOSTS` | Comma-separated allowlist of upstream AI hosts for the server proxy |
| `NEXT_PUBLIC_TURNSTILE_SITEKEY` | Public Cloudflare Turnstile sitekey |
| `TURNSTILE_SECRET` | Private Cloudflare Turnstile secret key |
| `TURNSTILE_HOSTNAMES` | Allowed hostnames for Turnstile verification |
| `DARSAI_DB_PATH` | SQLite path for Node.js standalone deployments (`.data/accounts.sqlite`) |
| `DARSAI_ACCOUNT_KEY` | 64-hex AES-256-GCM key for OTP digests and managed provider keys |
| `DARSAI_ADMIN_EMAIL` | Administrator email address |
| `DARSAI_SMTP_USER` | SMTP sender username (e.g. Gmail address) |
| `DARSAI_SMTP_APP_PASSWORD` | Gmail App Password (keep private) |
| `DARSAI_SMTP_HOST` | SMTP host (`smtp.gmail.com`) |
| `DARSAI_SMTP_PORT` | SMTP TLS port (`465`) |
| `TRUSTED_CLIENT_IP_HEADER` | Trusted header for client IP behind a reverse proxy |
| `DARSAI_TRUSTED_REGION_HEADER` | Trusted header for region detection in login alerts |

Cloudflare Pages binding: `DB` (D1 database `pimxstudy-db`).

<a id="project-structure"></a>

## 🗂️ Project structure

| Path | Role |
|---|---|
| [`app/`](app/) | Next.js App Router pages and Node API routes |
| [`assets/`](assets/) | README artwork (`hero.gif`, `hero.png`, `identity.svg`) |
| [`components/`](components/) | Study workspace, chat stage, settings, and landing UI |
| [`db/`](db/) | Cloudflare D1 schema (`d1-schema.sql`) and migrations |
| [`functions/`](functions/) | Cloudflare Pages Functions (`/api/*`, `/chat`, `/account`) and D1/SMTP helpers |
| [`hooks/`](hooks/) | Reusable React hooks |
| [`lib/`](lib/) | Agent profiles (`discrete`, `physics`, `general1`), routing, memory, and tests |
| [`public/`](public/) | Static assets, PWA icons, and service worker (`sw.js`) |
| [`scripts/`](scripts/) | Build (`build-cf-pages.mjs`), D1 seeding, and admin setup scripts |
| [`workers/`](workers/) | Companion Cloudflare Worker (`activity-digest`) |
| [`wrangler.jsonc`](wrangler.jsonc) | Cloudflare Pages & D1 configuration |
| [`package.json`](package.json) | Dependencies and scripts |

<a id="commands-and-checks"></a>

## 🧪 Commands and checks

| Command | Purpose |
|:---|:---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production Node.js build (`.next`) |
| `npm run build:pages` | Bundle agent profiles and export static site to `out/` for Cloudflare Pages |
| `npm run start` | Start production Node.js server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests via `tsx --test` |
| `npx tsc --noEmit` | Run TypeScript type check |

<a id="deployment"></a>

## 🌍 Deployment

### Cloudflare Pages (GitHub CI/CD)

This repository is configured for automatic Cloudflare Pages deployments from `main`:

- **Build command:** `npm run build:pages`
- **Build output directory:** `out`
- **Bindings & vars:** Defined in [`wrangler.jsonc`](wrangler.jsonc) (`DB` D1 database, `SITE_URL`, `TURNSTILE_HOSTNAMES`, `PROXY_ALLOWED_HOSTS`, `DARSAI_ADMIN_EMAIL`)
- **Secrets:** Set `DARSAI_ACCOUNT_KEY`, `DARSAI_SMTP_USER`, `DARSAI_SMTP_APP_PASSWORD`, `DARSAI_SMTP_HOST`, `DARSAI_SMTP_PORT`, `CONTACT_EMAIL`, and `TURNSTILE_SECRET` in Cloudflare Pages project settings.

---

Part of **PIMX** · Documentation in English and Persian.

<div align="center">

📚 **PIMX STUDY** · [English](README.md) · [فارسی](README.fa.md)

</div>
