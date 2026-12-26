# Proof — Order & Cost Tracker (Home Business Edition)

A mobile-first PWA for home bakeries: a public price menu, Google sign-in order requests, an owner studio with a visual order pipeline and one-click WhatsApp replies, WhatsApp-screenshot order intake, per-order costing, an ingredient stock drawer with a shopping list, monthly money summaries and CSV exports.

Brand in the demo: **Proof** for **Maya's Bakehouse** (Bengaluru, owner Maya Iyer).

---

## Try it in 60 seconds (demo mode)

No accounts, keys or database needed. Everything is stored in your browser's `localStorage`.

```powershell
cd F:\Coding\order-cost-tracker
npm install          # already done on this machine
npm run dev          # http://localhost:3000
```

For a production-like preview (Service Worker, PWA install, offline page):

```powershell
npm run build
npm run start        # http://localhost:3000
```

Open `http://localhost:3000/login` and pick a side:

| Role | Demo identity | What you can do |
| --- | --- | --- |
| Customer | Aarav Kapoor | Browse the menu, pick sizes, add to bag, request a delivery slot, follow requests in **My orders**. |
| Owner | Maya Iyer | Dashboard, order board, approve/bake/dispatch/complete, WhatsApp messages, screenshot & manual intake, menu pricing, stock, finances, CSV. |

Reset the demo at any time from **Account → Reset demo data** (bottom of the page). Admin screens live under `/admin`; a signed-in customer who opens `/admin` sees a friendly access gate, never owner data.

The project starts in **demo mode** whenever Supabase credentials are absent. Add them to `.env.local` to switch to **live mode** — no code changes required.

---

## What's inside

### Customer storefront (`/`)
- Editorial hero, category tabs, search, size/variant picker on every bake, sold-out badges, install-app button.
- Floating bag → checkout bottom sheet: **Step 1** review bag, **Step 2** delivery date/time + notes and phone. In live mode this requires Google sign-in; requests are re-priced server-side.
- Success sheet with a clear "what happens next" and a link to `/orders`.
- **My orders** (`/orders`): five-step progress tracker, delivery details, status explanation. Costs and profit never appear here.
- **Account** (`/account`): demo mode switch, install steps, reset demo data.

### Owner studio (`/admin`)
- **Today** (`/admin`): pending approvals with inline Approve + WhatsApp reply, today's baking queue, stock pulse, month money snapshot.
- **Orders** (`/admin/orders`): filter tabs (All, Pending, Upcoming, Dispatched, Completed, Closed), search, advance status, WhatsApp quick-send. Order detail (`/admin/orders/[id]`) has the full pipeline stepper (`pending → approved → in_progress → dispatched → completed`, plus `rejected` / `cancelled` / restore), cost breakdown, editable items, WhatsApp composer with message variants, and delete.
- **New order** (`/admin/orders/new`):
  - **Quick entry** — manual order form prefilled from the menu; add custom lines, override price/cost, extra costs, delivery slot, notes.
  - **WhatsApp screenshot** — upload/drop/paste a chat screenshot. `/api/parse-order` sends it to Gemini with a strict JSON schema, fuzzy-matches extracted items to your menu, and pre-fills the same order form for you to check and edit.
  - **Hard guardrail:** extraction never saves anything. An order exists only after you press **Save order**.
- **Menu** (`/admin/menu`): add/edit/archive/restore items, multiple sizes/packs per item with selling price, base cost and live margin; availability toggle; photo presets or custom URL. Costs are owner-only.
- **Stock** (`/admin/inventory`): ingredient list with in stock / low / out status, restock budget, search, add/edit/delete, and a **Shopping list** view with copy-to-clipboard and a pre-written WhatsApp share link.
- **Money** (`/admin/finances`): This week / This month / Last 30 days. Revenue, estimated order costs, estimated profit and margin, logged expenses, a revenue/profit/expense bar chart, spend-by-category bars, per-order profit list, expense log (add/edit/delete, optional link to an order or ingredient) and **Orders CSV** / **Expenses CSV** downloads.

### PWA
- Installable manifest (`/manifest.webmanifest`), generated icons, Apple touch icon, theme colour, standalone display.
- Service worker (`public/sw.js`): precached shell + `/offline`, cached pages and static assets, network-first navigation with offline fallback.
- `/offline` page with retry, custom 404 page.
- Private paths (`/admin`, `/api`, `/auth`) are never cached by the service worker.

---

## How money is calculated

- **Revenue** is recognised when an order is `dispatched` or `completed`, dated by its delivery time. Pending, approved, in-progress, rejected and cancelled orders do not count.
- **Estimated order cost** = sum of each line's menu-variant base cost × quantity (or the overridden unit cost) + the order's extra cost.
- **Estimated profit** = revenue − estimated order cost. It is *not* reduced again by logged expenses.
- **Logged expenses** are real cash outflows recorded in the expense ledger. They are shown separately so a purchase is never double-counted.
- **CSV exports** cover the selected period and include a UTF-8 BOM so `₹`, names and notes open cleanly in Excel, Google Sheets or Numbers.

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on `http://localhost:3000`. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | ESLint. |
| `npm run generate:icons` | Re-render `public/icons/*` from the source mark (uses `sharp`). |

Requires Node.js 20.9+ (built and verified on Node 24, npm 11).

---

## Going live (Supabase + Google + Gemini + Vercel)

The target is the free tier of each service. Budget roughly 30–40 minutes.

### 1. Supabase project
1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor → New query**, paste and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. Optional: run [`supabase/seed.sql`](supabase/seed.sql) to load the starter Maya's Bakehouse menu (edit names, prices, costs and image paths afterwards from **Menu**).
4. Register yourself as the owner. Replace the email with the Google account you will sign in with:
   ```sql
   insert into public.admin_users (email) values ('you@example.com');
   ```
   Only emails in `admin_users` can read or write orders, costs, stock, expenses or the menu. Everyone else is a customer.

### 2. Google sign-in
1. In Supabase: **Authentication → Providers → Google** → enable and paste a Google OAuth Client ID + Secret from [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Add the authorised redirect URI shown by Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`) to the Google OAuth client.
3. In Supabase: **Authentication → URL Configuration**:
   - Site URL: your production URL (e.g. `https://proof-yourbakery.vercel.app`).
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback`.
4. The app redirects to `/auth/callback?next=…`; `/auth/callback` exchanges the code for a session cookie.

### 3. Environment variables
Copy `.env.example` to `.env.local` and fill in:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
GEMINI_API_KEY=<server-only key from Google AI Studio>
GEMINI_MODEL=gemini-2.5-flash
NEXT_PUBLIC_BUSINESS_NAME=Maya's Bakehouse
NEXT_PUBLIC_OWNER_NAME=Maya Iyer
NEXT_PUBLIC_BUSINESS_CITY=Bengaluru
NEXT_PUBLIC_BUSINESS_WHATSAPP=919845012345
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- Both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are required to leave demo mode.
- `GEMINI_API_KEY` is only read by the server route `/api/parse-order`. Never prefix it with `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_BUSINESS_*` values change the branding shown across the storefront, WhatsApp templates and page titles.
- `NEXT_PUBLIC_BUSINESS_WHATSAPP` must be digits only with country code (used for public contact links, e.g. the shopping-list share).
- `NEXT_PUBLIC_SITE_URL` drives canonical URLs, Open Graph metadata and absolute links.

### 4. Vercel
1. Push this repository to GitHub, then **Import Project** in Vercel.
2. Add the same environment variables in **Project → Settings → Environment Variables** (set `NEXT_PUBLIC_SITE_URL` to the production URL).
3. Deploy. `/api/parse-order` is dynamic and declares `maxDuration = 45`.
4. Add the Vercel production domain to Supabase **URL Configuration** and update `NEXT_PUBLIC_SITE_URL`.
5. Optional custom domain: add it in Vercel and repeat step 4.

PWA install prompts and the service worker need HTTPS (Vercel provides it) or `localhost`.

### 5. First live run checklist
- [ ] `/` shows the public menu (no costs, no archived items).
- [ ] Sign in with the owner's Google account → `/admin` opens; sign in with any other Google account → access gate.
- [ ] Submit a request as a customer → it appears on `/admin` pending, with the price computed by the database.
- [ ] Approve it and open the WhatsApp button → the chat opens with the pre-written message.
- [ ] Upload a screenshot in **Import screenshot** → fields fill in → nothing exists until **Save order**.
- [ ] Add an expense and download both CSVs.

---

## Security model

- **Admin = Google user whose email is in `public.admin_users`.** `is_admin()` is a `security definer` check used by every owner policy; `get_my_role()` tells the client whether to render the studio.
- **Owner-only tables:** `admin_users`, `menu_items`, `orders`, `ingredients`, `expenses` — RLS restricts all operations to admins, and the anon/authenticated grants are revoked before admin policies are applied.
- **Customer-readable views:** `public_menu_items` (non-archived items, selling prices and variants only — no `base_estimated_cost`) and `public_customer_orders` (the signed-in user's own orders, stripped of estimated costs, extra costs and per-line unit costs). Both views are owner-rights projections marked `security_barrier = true`: they read the admin-only base tables without granting table access, and expose only public-safe columns.
- **Order requests** are created only through `submit_order_request()`, a `security definer` RPC granted to `authenticated`. It validates inputs, re-computes every line price from `menu_items` / variant tables, ignores any client-supplied prices, inserts the order as `pending` / `web_request`, and returns a cost-free order row.
- **Screenshot parsing** (`/api/parse-order`): in live mode it requires an authenticated session whose `get_my_role()` is `admin` (401/403 otherwise), accepts JPEG/PNG/WebP/HEIC up to 6 MB, asks Gemini for schema-validated JSON only, and returns extraction data to the browser. No order is written by the API.
- **Service worker** never caches `/admin`, `/api` or `/auth` responses.
- **Demo mode** is deliberately client-side and is not a security boundary; it exists so the whole product can be explored without credentials.

---

## Project map

```
src/
  app/
    (shop)/              public storefront, /orders, /account, shop layout
    login/               sign-in screen (Google + demo roles)
    admin/               owner studio (layout + Today, Orders, New, Menu, Stock, Money)
    api/parse-order/     Gemini screenshot extraction route (JSON only)
    auth/callback/       Supabase OAuth code exchange
    manifest.ts          PWA manifest
    offline/, not-found.tsx
  components/
    admin/               dashboard, orders-list, order-detail, order-form, order-new,
                         menu-manager, inventory-manager, finance-dashboard, shell
    shop/                storefront, order-sheet (bag/checkout), orders-view, account-view,
                         login-view, chrome (header, bottom nav, install)
    ui.tsx, brand.tsx   shared buttons, fields, sheets, Switch, Segmented, EmptyState…
  lib/
    store.tsx            mode detection, demo + live data access, auth, mutations
    demo-data.ts         demo bakery, menu, orders, stock, expenses
    ocr.ts, ocr-match.ts prompt + schema, fuzzy menu matching for extraction
    finance.ts, csv.ts   period math, summaries, CSV builders
    whatsapp.ts          message templates + wa.me URLs
    status.ts, format.ts labels, money/date formatting
    supabase/            browser, server, mapper and config helpers
    pwa.tsx, cart.tsx    service-worker registration / install prompt, demo cart
supabase/
  migrations/0001_init.sql   schema, triggers, RLS, views, RPC
  seed.sql                   optional starter menu
public/
  sw.js, icons/, images/menu/
scripts/generate-icons.mjs
```

---

## Linking to GitHub later

Git is already initialised in this folder with the Next.js scaffold commit, and the finished app is in the working tree. When your empty GitHub repository is ready:

```powershell
cd F:\Coding\order-cost-tracker
git add -A
git commit -m "Build Proof order & cost tracker PWA"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

`.env*` is git-ignored except `.env.example`, so no secrets are committed.
