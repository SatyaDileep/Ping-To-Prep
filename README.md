# Ping-To-Prep

**A calm, open-source, WhatsApp-first order, stock, and cost tracker for micro-businesses — built to run on ₹0 free-tier infrastructure.**

Originally built for **[Uma's Bakehub](https://github.com/SatyaDileep/Ping-To-Prep)** (a real home bakery running on WhatsApp), and architected with swappable **Business Profiles** so anyone — or any AI coding agent — can adapt it for a dosa & chutney kitchen, florist, tiffin service, or local battery shop in minutes.

---

## Why Ping-To-Prep?

Micro-businesses run inside WhatsApp. Chats are great for conversations, but terrible as an operations tool:

- Orders get buried in threads and re-typed into notebooks.
- Customers constantly ask for current prices and availability.
- Stock, per-order costs, and profit margins rarely get reconciled.

**Ping-To-Prep** keeps WhatsApp as the customer interface while giving the owner a focused, mobile-first workspace behind the scenes:

- **Customers** browse a clean public catalog and send a pre-filled WhatsApp order in one tap — **no login required**.
- **Owners** manage Today's queue, **Requests / In progress / Leads / Completed / Cancelled** orders, **Voice-to-Order** (EN / HI / TE), catalog & private margins, stock/shopping list, expenses, and a privacy-first **Daily Assistant** — all on free-tier Vercel + Supabase + Gemini.

---

## Built-in Business Profiles

Switch verticals with a single environment variable: `NEXT_PUBLIC_PROFILE`.

| Profile ID | Showcase Vertical | Vocabulary |
|---|---|---|
| `umas-bakehub` | Home bakery (flagship live case study) | `Menu` · `Stock` · `Kitchen notes` |
| `tiffin-kitchen` | Dosas, batters & chutneys | `Menu` · `Pantry` · `Spice & packing notes` |
| `local-retail` | Batteries, spare parts & local retail | `Catalog` · `Inventory` · `Fitment & warranty notes` |

Want to add your own vertical (manually or with an AI coding agent)? Read **[docs/ADD_A_VERTICAL.md](docs/ADD_A_VERTICAL.md)** — it includes a copy-paste agent prompt.

---

## Key Features

### Public Storefront (`/`)
- Clean, mobile-first catalog with category tabs, variants, and one-tap **Add to order**.
- Two-step checkout sheet composing a pre-filled WhatsApp message via `api.whatsapp.com` (preserves emojis cleanly).
- Zero customer login required to browse or order.

### Owner Studio (`/admin`)
- **Headerless mobile UX**: persistent floating top-right **AI Assist** and **Owner** buttons + sticky bottom navigation (`Today`, `Orders`, `Menu`, `Stock`, `Money`, `+ New order`).
- **Today (`/admin`)**: Upcoming schedule only with native calendar picker, one-tap stage progression, call button, and WhatsApp **Notify**.
- **Orders (`/admin/orders`)**: 5-tab pipeline (**Requests**, **Active**, **Leads**, **Done**, **Cancel**) with instant search and optimistic sync.
- **New Order (`/admin/orders/new`)**:
  - **Voice-to-Order** in **English, Hindi, and Telugu** using Gemini (`gemini-3.5-flash-lite`) with offline deterministic fallback.
  - Fast **Manual** entry (`Whom → When → What`) with `− / +` item steppers, sticky top **Save order** bar, and optional **"Also save to menu"** for ad-hoc items.
- **Order Detail (`/admin/orders/[id]`)**: 5-step horizontal progress rail, itemized total + inline notes, and pre-built WhatsApp status templates (with emoji-safe NFC URL encoding).
- **Menu (`/admin/menu`)**: Items, variants, availability toggles, and private cost & margin tracking.
- **Stock (`/admin/inventory`)**: One-tap `In stock` / `Low` / `Out` toggles and shareable Shopping List.
- **Money (`/admin/finances`)**: Revenue, spent, net profit, trend chart, expense logging, and CSV export.
- **Daily Assistant & AI Usage**: Deterministic 0ms catch-up briefing, quick-action pills (including 1-tap *Mark all in stock*), anonymized Gemini Q&A, real Google `usageMetadata` token counters, daily soft-cap meter, and HTTP `429` alerts.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4
- **Backend (optional)**: Supabase PostgreSQL + Row Level Security + Email/Password (or Google OAuth)
- **AI (optional)**: Gemini (`gemini-3.5-flash-lite`) via server-only API routes (`/api/parse-order`, `/api/assistant`)
- **PWA**: Installable on Android Chrome / iOS Safari (`manifest.webmanifest` + service worker)

---

## Quick Start

### 1. Run locally (instant Demo Mode)
```bash
npm install
npm run dev
```
No database or API key required — starts in local demo mode automatically.

### 2. Connect Supabase (live multi-device sync)
1. Create a free project at [supabase.com](https://supabase.com/dashboard).
2. In **SQL Editor**, run:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_voice_source.sql`
   - `supabase/seed.sql` *(optional starter catalog, stock, and expenses)*
3. Add your owner email to `public.admin_users`:
   ```sql
   insert into public.admin_users (email)
   values (lower('your-owner-email@gmail.com'))
   on conflict (email) do nothing;
   ```
4. Create the matching owner account under **Authentication → Users → Add user** (check **Auto Confirm User**).
5. Copy `.env.example` → `.env.local` (or add the same keys in **Vercel → Settings → Environment Variables**).
   - Newer Supabase projects label the anon key as **Publishable key** (`sb_publishable_...`) — paste it into `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### 3. Enable AI Voice & Assistant (optional)
Add your server-only `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) in `.env.local` / Vercel (defaults to `gemini-3.5-flash-lite`).

---

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Product Vision & Docs

- [docs/VISION.md](docs/VISION.md) — Original PRD and problem statement
- [docs/ADD_A_VERTICAL.md](docs/ADD_A_VERTICAL.md) — Guide + AI agent prompt to create a new business vertical

---

## License

[MIT](LICENSE)
