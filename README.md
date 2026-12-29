<div align="center">

<img src="docs/assets/hero.jpg" alt="Ping-To-Prep — From WhatsApp ping to prepped order across bakeries, tiffin kitchens, and local retail" width="100%" />

# Ping-To-Prep

**Deploy a zero-cost WhatsApp Ops & Profit Tracker for your mom’s, partner’s, or friend’s home business in 15 minutes.**

*Almost every software engineer knows someone running a small hustle inside WhatsApp. Ping-To-Prep was built first for **Uma's Bakehub** (a real small-batch home bakery), then architected with swappable **Business Profiles** so any developer — or AI coding agent — can tweak, rehost, and gift a calm ops studio to a baker, tiffin kitchen, florist, or local shop.*

[![License: MIT](https://img.shields.io/badge/License-MIT-5b3322.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-3f2216?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3-5b3322?logo=react&logoColor=white)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-2f5e3e?logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini-3.5%20Flash--Lite-8a621c)](https://aistudio.google.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-5b3322)](#)

[**Why It Exists**](#why-ping-to-prep-exists) · [**How We Beat Subscriptions**](#how-this-compares) · [**Architecture**](#system-architecture) · [**Business Profiles**](#one-engine-any-micro-business) · [**Quick Start**](#quick-start) · [**Docs**](#documentation)

</div>

---

## Why Ping-To-Prep Exists

Millions of micro-businesses — home bakers, tiffin kitchens, homemade pickle & chutney makers, florists, and neighborhood retail shops — run their entire business inside **WhatsApp**.

WhatsApp is unbeatable for human relationships, **and terrible as an operations system**:

- **Orders get buried** inside long chat threads and re-typed into paper notebooks or spreadsheets.
- **Customers ask the same questions** every day (*"What's the price for 500g?"*, *"Is it available today?"*).
- **Word-of-mouth leads vanish** because there's nowhere lightweight to jot *"maybe Saturday evening"*.
- **Costs, stock, and real profit** never get reconciled — leaving owners busy without knowing their actual margins.

**Ping-To-Prep** keeps WhatsApp exactly where customers already trust it, while replacing chaos behind the scenes with a calm, mobile-first studio — **with zero SaaS subscriptions and zero Meta Cloud API fees.**

---

## How This Compares

Most alternatives force small sellers into recurring USD subscriptions, order caps, or complex Meta webhook infrastructure:

| Solution | Cost & Model | Catch for Micro-Businesses |
|---|---|---|
| **Take App** | Free up to 50 orders/mo, then **\$29–\$50/mo** + per-message add-ons | Closed-source SaaS; order caps & recurring fees |
| **Menuthere** | **\$25–\$39/mo** | Subscription-only, locked to one schema |
| **WISMO / Bakesy** | Free up to ~30 orders, then paid | Closed-source, bakery-only |
| **Most GitHub bots** | Free code | Require Meta WhatsApp Business API, webhooks, and n8n |
| **Ping-To-Prep** | **₹0 / mo** (Vercel + Supabase + Gemini free tiers) | **MIT open-source**, no order caps, no Meta API fees, agent-extensible |

### Our Moat: Profile-Driven + Agentic-First

Instead of building a brittle single-shop app or an over-engineered multi-tenant SaaS, Ping-To-Prep separates **the universal commerce engine** from **the business vertical**:

1. **One core engine** handles catalog, dual WhatsApp + DB checkout, voice order capture (`EN / HI / TE`), 5-stage fulfillment, stock/shopping list, expenses, profit ledger, and a privacy-first Daily Assistant.
2. **One `BusinessProfile` file** transforms the name, vocabulary, pipeline stage labels, notes heading, and AI domain context.
3. **One Vercel deploy + free Supabase project per business** gives complete data isolation, instant phone ↔ laptop sync, and zero cross-tenant risk.
4. **Built for AI coding agents**: point any agent at [`docs/ADD_A_VERTICAL.md`](docs/ADD_A_VERTICAL.md) and spin up a tailored app for a completely new industry in minutes.

---

## One Engine, Any Micro-Business

<p align="center">
  <img src="docs/assets/personas.svg" alt="One core engine powering Home Bakery, Tiffin Kitchen, and Local Battery Retail personas" width="100%" />
</p>

Three built-in profiles ship right in the repo — switch between them with a single environment variable: `NEXT_PUBLIC_PROFILE`.

| Persona / Profile ID | Business Type | Workspace Tabs | Notes & Unit Language | Active Stage Copy |
|---|---|---|---|---|
| **`umas-bakehub`** *(flagship)* | Small-batch home bakery | `Menu` · `Stock` | `Kitchen notes` · *"bake"* | `Lead` → `Approved` → `In progress` → `Dispatched` → `Completed` |
| **`tiffin-kitchen`** | Dosas, batters & chutneys | `Menu` · `Pantry` | `Spice & packing notes` · *"meal"* | `Lead` → `Confirmed` → `Cooking` → `Out for delivery` → `Delivered` |
| **`local-retail`** | Inverter & car batteries | `Catalog` · `Inventory` | `Fitment & warranty notes` · *"unit"* | `Inquiry` → `Confirmed` → `Packing` → `Out for delivery` → `Completed` |

> **The pitch:** *Uma's Bakehub* proves the platform works in real life. Every other vertical proves anyone can fork the same codebase and own their operations end-to-end.

---

## System Architecture

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Ping-To-Prep three-layer system architecture" width="100%" />
</p>

For the full deep-dive (database schema, RLS policies, optimistic sync, and security boundaries), read **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)**.

---

## How Business Profiles Load & Scale

<p align="center">
  <img src="docs/assets/profile-loading.svg" alt="How BusinessProfile loads from NEXT_PUBLIC_PROFILE and merges Vercel environment overrides" width="100%" />
</p>

**Why this guarantees zero breakage when evolving the platform:**

1. `src/profiles/index.ts` reads `NEXT_PUBLIC_PROFILE` and safely falls back to `umas-bakehub` if unset or unknown.
2. `src/lib/config.ts` merges runtime `NEXT_PUBLIC_*` environment variables on top — **env vars always win**, so personal phone numbers, API keys, and business names never need to live in Git.
3. Database UUIDs, tables, and RLS policies stay **100% identical** across every vertical — upgrading the UI, voice parser, or assistant upgrades **every** deployed business with zero migrations.

---

## Order Intake & Fulfillment Pipeline

<p align="center">
  <img src="docs/assets/order-lifecycle.svg" alt="Order intake channels and 5-stage fulfillment pipeline" width="100%" />
</p>

```mermaid
flowchart LR
    A["Public Storefront\n(No Login)"] -->|"Send on WhatsApp\nor DB-only RPC"| P["pending\nRequests / Leads"]
    B["Voice-to-Order\n(EN / HI / TE)"] -->|"Human Review\n(never auto-saves)"| P
    C["Manual Entry\nWhom · When · What"] --> P
    P -->|"Confirm"| AP["approved"]
    AP -->|"Start"| IP["in_progress"]
    IP -->|"Send"| DS["dispatched"]
    DS -->|"Done"| CO["completed"]
    P -.->|"Reject / Cancel"| CA["cancelled\n(dedicated tab)"]
    AP -.->|"Cancel"| CA
    AP & IP & DS & CO --> WA["1-Tap WhatsApp Update\n(api.whatsapp.com · NFC emojis)"]
```

---

## Feature Highlights

### Public Storefront (`/`)
- **Zero customer login required** — guests browse live availability, variants, and prices immediately.
- **Dual checkout flow** — **Send on WhatsApp** saves the pending request straight to Supabase *and* opens a pre-filled WhatsApp message; an **"Or request without WhatsApp"** option lets customers submit directly into your database.
- **Server-side pricing guardrail** — `submit_order_request()` re-prices every line from `menu_items` inside Postgres and returns a cost-free payload to the browser.

### Owner Workspace (`/admin`)
- **Headerless mobile-first UX** — two compact floating top-right controls (**AI Assist** + **Owner / AI Usage**), sticky bottom navigation (`Today`, `Orders`, `Menu`/`Catalog`, `Stock`/`Pantry`/`Inventory`, `Money`, `+` contextual quick-add).
- **Today (`/admin`)** — upcoming schedule only with native calendar picker (past dates clamped to today), one-tap stage advancement, call button, and WhatsApp **Notify**.
- **Orders (`/admin/orders`)** — 5 dedicated tabs (**Requests**, **Active**, **Leads**, **Done**, **Cancel**) with instant search and 0 ms optimistic updates.
- **New Order (`/admin/orders/new`)**:
  - **Voice-to-Order (`EN` · `HI` · `TE`)** powered by Gemini (`gemini-3.5-flash-lite`) with offline deterministic fallback for Telugu, Hindi, and English transcripts. Never auto-saves — pre-fills an editable draft first.
  - **Manual Entry (`Whom → When → What`)** with sleek `− / +` item steppers, sticky top **Save order** bar, and optional unchecked-by-default **"Also save to menu"** checkbox for ad-hoc items.
- **Order Detail (`/admin/orders/[id]`)** — 5-step horizontal progress rail (no horizontal scrollbar), itemized receipt + inline notes, and pre-built emoji-safe WhatsApp status templates via `api.whatsapp.com` (NFC encoded).
- **Catalog / Menu (`/admin/menu`)** — one-tap availability toggle (optimistic 0 ms + rollback on error), variants, archive/restore, and private **cost & margin** fields hidden from public queries.
- **Stock / Pantry / Inventory (`/admin/inventory`)** — lightweight `In stock` / `Low` / `Out` toggles, ingredient deletion (preserving expense history), and a shareable **Shopping List**.
- **Money (`/admin/finances`)** — Revenue, Spent, Net Profit, trend chart, CSV export, and a **Voice / Natural-Language expense bar** (*"Large packing boxes 450"* auto-fills title, amount, and category).
- **Daily Assistant & Real AI Usage Meter** — instant deterministic 0 ms briefing (*today's orders, next due time, pending requests, shopping list*), 1-tap **Mark all in stock**, anonymized Gemini Q&A, real Google `usageMetadata` token counters (`In / Out / Today / Total`), soft daily cap progress bar, HTTP `429` alerts, and a direct link to Google AI Studio quota.

---

## Security & Privacy by Design

- **Private costs never leak publicly**: `menu_items`, `orders`, `ingredients`, and `expenses` are locked behind Supabase Row Level Security (`is_admin()`). Guests read only the `public_menu_items` view (no `base_estimated_cost`, no archived items).
- **No PII sent to AI**: `/api/assistant` sends only anonymized operational counts/totals (never customer phone numbers or full names).
- **Server-only API keys**: `GEMINI_API_KEY` is never prefixed with `NEXT_PUBLIC_` and never bundled into client JavaScript or APKs.
- **Owner-only access**: email/password sign-in via Supabase Auth restricted to rows in `public.admin_users`. Unconfigured OAuth buttons are cleanly omitted.
- **Zero hardcoded client secrets**: all personal phone numbers, emails, and keys live strictly in environment variables.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5` |
| **Styling & Motion** | Tailwind CSS `4.3.3`, DM Sans & Fraunces variable fonts |
| **Database & Auth** | Supabase PostgreSQL + Row Level Security + `@supabase/ssr` *(optional; Demo Mode works offline)* |
| **AI & Voice** | `@google/genai` (`gemini-3.5-flash-lite`) + Web Speech API + deterministic EN/HI/TE fallback parser |
| **UI Utilities** | Lucide React, Recharts `3`, Sonner, Zod `4`, `date-fns` |
| **Hosting** | Vercel Free Tier (installable Android/iOS PWA) |

---

## Quick Start

### 1. Run Locally (Zero-Setup Demo Mode)

```bash
git clone https://github.com/SatyaDileep/Ping-To-Prep.git
cd Ping-To-Prep
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase keys, the app boots automatically in **Demo Mode** (`localStorage`) with the clean-slate seed (fixed catalog, procured stock, 0 orders, ₹0 profit).
Default demo owner sign-in: `owner@example.com` / `demo123` (override via `.env.local`).

### 2. Switch Business Profiles

```env
# Built-in: umas-bakehub | tiffin-kitchen | local-retail
NEXT_PUBLIC_PROFILE=tiffin-kitchen
```

### 3. Connect Live Supabase (Multi-Device Sync)

1. Create a free project at [supabase.com/dashboard](https://supabase.com/dashboard) (pick **Mumbai / `ap-south-1`** for India).
2. In **SQL Editor**, run the migrations **in order**:
   - `supabase/migrations/0001_init.sql` — core tables, RLS policies, safe views, `submit_order_request()` RPC
   - `supabase/migrations/0002_voice_source.sql` — adds `'voice'` to `orders.order_source`
   - `supabase/migrations/0003_public_order_requests.sql` — allows no-login guest storefront requests via `submit_order_request()`
   - *(Optional)* `supabase/seed.sql` — starter 6 menu items, 10 ingredients (`2 kg` in stock), and initial procurement expenses
3. Grant owner access in **SQL Editor**:
   ```sql
   insert into public.admin_users (email)
   values (lower('your-owner-email@example.com'))
   on conflict (email) do nothing;
   ```
4. Create the matching owner user in **Authentication → Users → Add user** (check **Auto Confirm User**).
5. Copy `.env.example` → `.env.local` (or add these in **Vercel → Settings → Environment Variables**):

| Variable | Required | Scope | Description |
|---|---|---|---|
| `NEXT_PUBLIC_PROFILE` | No | Public | `umas-bakehub` (default), `tiffin-kitchen`, or `local-retail` |
| `NEXT_PUBLIC_SUPABASE_URL` | For live | Public | Supabase project URL (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For live | Public | Supabase **Publishable key** (`sb_publishable_...`) or legacy `anon` public key |
| `GEMINI_API_KEY` | For AI | Server-only | Key from [Google AI Studio](https://aistudio.google.com/apikey) (`AIza...` or `AQ...`) |
| `GEMINI_MODEL` | No | Server-only | Defaults to `gemini-3.5-flash-lite` |
| `NEXT_PUBLIC_BUSINESS_NAME` | No | Public | Overrides profile business name |
| `NEXT_PUBLIC_OWNER_NAME` | No | Public | Overrides profile owner name |
| `NEXT_PUBLIC_BUSINESS_CITY` | No | Public | Overrides profile city |
| `NEXT_PUBLIC_BUSINESS_TAGLINE` | No | Public | Overrides profile storefront tagline |
| `NEXT_PUBLIC_BUSINESS_WHATSAPP` | Yes (live) | Public | Country code + digits only (e.g. `919876543210`) |
| `NEXT_PUBLIC_GOOGLE_REVIEW_URL` | No | Public | Optional Google Maps review link |
| `NEXT_PUBLIC_OWNER_EMAIL` | Demo only | Public | Demo login email fallback (`owner@example.com`) |
| `NEXT_PUBLIC_OWNER_PASSWORD` | Demo only | Public | Demo login password fallback (`demo123`) |
| `NEXT_PUBLIC_SITE_URL` | Prod | Public | Canonical URL (e.g. `https://your-app.vercel.app`) |

6. **Redeploy** on Vercel. If you ever need to reset production expenses cleanly without touching your menu or stock, run `supabase/reset_money.sql`.

---

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Documentation

| Document | Purpose |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Deep-dive architecture, DB schema, RLS security model, optimistic state & voice pipeline |
| [`docs/ADD_A_VERTICAL.md`](docs/ADD_A_VERTICAL.md) | Step-by-step guide + copy-paste AI agent prompts for launching new business verticals |
| [`docs/PRODUCT_NOTES.md`](docs/PRODUCT_NOTES.md) | Honest product critique, ops-first "tweak & rehost" thesis, free-tier caveats & backlog |
| [`docs/BUILDER_PIPELINE.md`](docs/BUILDER_PIPELINE.md) | Draft blueprint for instant kitchen previews, agent-assisted PRs & Open-Core licensing |
| [`docs/VISION.md`](docs/VISION.md) | Original Product Requirements Document (PRD) and problem statement |

---

## Roadmap

- [x] Public zero-login catalog + dual WhatsApp & DB checkout (`0003` anon RPC)
- [x] Multilingual Voice-to-Order (`EN / HI / TE`) + offline fallback parser
- [x] 5-tab order pipeline (`Requests / Active / Leads / Done / Cancel`)
- [x] Optimistic 0 ms UI updates with automatic error rollback
- [x] Voice / natural-language expense entry + real Gemini `usageMetadata` token meter
- [x] Swappable `BusinessProfile` engine (`umas-bakehub`, `tiffin-kitchen`, `local-retail`)
- [x] Per-profile CSS theme tokens (`data-profile` palettes)
- [x] Ingredient price compare MVP (Instamart, Blinkit, Amazon, Flipkart + optional aggregator hook)
- [x] Optional **Ops-Only mode** (`NEXT_PUBLIC_STOREFRONT_ORDERING=false` for internal-only logging & WhatsApp updates)
- [x] Paste / screenshot WhatsApp chat → editable draft order
- [ ] UPI advance / balance tracking + `upi://pay` link in confirmation messages
- [ ] Capacity & lead-time rules (max orders/day, min hours notice, blocked dates)
- [ ] Commercial-safe deploy guide (Cloudflare Pages / Docker + automated backups)
- [ ] Profile-specific `supabase/seeds/<slug>.sql` and demo catalogs
- [ ] Optional customer repeat-order history (when OAuth is enabled)

---

## License

Released under the [MIT License](LICENSE). Built with care for independent micro-businesses everywhere.
