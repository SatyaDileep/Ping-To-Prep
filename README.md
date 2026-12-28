# Uma's Bakehub — Order & Cost Tracker for Home Bakeries

**Every order, from chat to warm box.**

A calm, mobile-first app for home bakers. Share a live menu, take orders on WhatsApp or by screenshot, see what needs baking today, and know what each bake really earns you.

Built for small-batch bakers who run on WhatsApp and a notebook. Now the notebook thinks back.

---

## Why it helps

- **You look professional.** A lovely menu page with your bakes, prices and sizes. No more "send me the price list".
- **Orders come in faster.** Customers send their bag on WhatsApp in one tap. Chat screenshots become a ready-to-check order form.
- **Your day is clear.** Open Today and see what to approve, what to bake and what goes out.
- **You know your money.** Each order shows its cost and margin. Stock, shopping lists and monthly totals live in the same place.
- **Your customers feel the love.** Warm, cheerful WhatsApp updates are written for you. You just press send.

---

## Try the demo

No accounts, keys or database needed. Everything stays in your browser (`localStorage`).

```bash
npm install
npm run dev          # http://localhost:3000
```

Open `http://localhost:3000/login`. The owner login needs the email and password below (the password is not pre-filled):

| Role | Demo identity | What you can do |
| --- | --- | --- |
| Owner | Uma (`uma@umasbakehub.in` / `uma123`) | Today, orders, menu, stock, money, WhatsApp updates, CSV exports. |
| Customer | Aarav Kapoor | Browse the menu, build a bag and send the order on WhatsApp. Follow requests in **My orders**. |

Admin screens live under `/admin`. A non-owner user who opens `/admin` sees a friendly access gate, never owner data.

You can reset the demo any time from **Account → Reset demo data**.

The app runs in **demo mode** when Supabase keys are absent. Add them to `.env.local` to switch to **live mode** — no code changes needed.

---

## What's inside

### Customer storefront (`/`)
- Warm hero, category tabs, search, size and pack picker, sold-out badges and an install-app button.
- Floating bag → checkout sheet: review the bag, pick a delivery date and time, add notes and a phone number.
- **Send on WhatsApp** opens the chat with the full order written out, cheerful and ready to send.
- **My orders** (`/orders`): a five-step progress tracker, delivery details and plain-language status. Costs and profit never appear here.
- **Account** (`/account`): install steps and demo reset.

### Owner studio (`/admin`)
- **Today** (`/admin`): pending approvals with inline Approve + WhatsApp reply, today's baking queue, stock pulse and a month snapshot.
- **Orders** (`/admin/orders`): filter tabs, search, quick status moves and WhatsApp updates. Order cards stay clean — phone opens with a tap on the phone icon, notes open behind the message icon.
- **Order detail** (`/admin/orders/[id]`): pipeline stepper (`pending → approved → in_progress → dispatched → completed`, plus reject, cancel and restore), one clear total, editable details, a WhatsApp composer with message types, and delete.
- **New order** (`/admin/orders/new`):
  - **Quick entry** — manual order form prefilled from your menu. Add custom lines, override price or cost, add extra costs, set the delivery slot.
  - **WhatsApp screenshot** — drop or paste a chat screenshot. `/api/parse-order` reads it with Gemini, matches the items to your menu and fills the form for you to check.
  - **Safe by design:** reading a screenshot never saves an order. An order exists only after you press **Save order**.
- **Menu** (`/admin/menu`): add, edit, archive and restore bakes. Sizes and packs with selling price, base cost and live margin. Toggle availability and pick a photo.
- **Stock** (`/admin/inventory`): ingredients with in stock / low / out status, restock budget, search, a shopping list with copy-to-clipboard and a WhatsApp share link.
- **Money** (`/admin/finances`): week, month or last 30 days. Revenue, costs, profit and margin (hidden until you choose to show them), expenses, charts, per-order profit and **Orders CSV** / **Expenses CSV** exports.

### App feel
- Installable on phones (PWA manifest, icons, standalone display).
- Service worker precaches the app shell and `/offline`, caches pages, and falls back gracefully when the network drops.
- Private areas (`/admin`, `/api`, `/auth`) are never cached.

---

## How money is calculated

- **Revenue** counts when an order is `dispatched` or `completed`, dated by its delivery time. Pending, approved, in-progress, rejected and cancelled orders do not count.
- **Estimated order cost** = each line's base cost × quantity (or the overridden unit cost) + the order's extra cost.
- **Estimated profit** = revenue − estimated order cost. Logged expenses are not subtracted again.
- **Logged expenses** are real cash outflows in the expense ledger. They stay separate so a purchase is never double-counted.
- **CSV exports** cover the selected period and include a UTF-8 BOM, so `₹`, names and notes open cleanly in Excel, Google Sheets or Numbers.

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on `http://localhost:3000`. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | ESLint. |
| `npm run generate:icons` | Re-render `public/icons/*` from the source mark. |

Requires Node.js 20.9 or newer.

---

## Go live (Supabase + Google + Gemini + Vercel)

Each service has a free tier. Plan about 30–40 minutes.

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in the SQL Editor.
3. Optional: run [`supabase/seed.sql`](supabase/seed.sql) for a starter menu. Edit it later from **Menu**.
4. Add the owner's email to `admin_users`:
   ```sql
   insert into public.admin_users (email) values ('you@example.com');
   ```
   Only emails in `admin_users` can read or change orders, costs, stock, expenses or the menu. Everyone else is a customer.

### 2. Google sign-in
1. Enable the Google provider in Supabase and paste a Client ID + Secret from [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Add the redirect URI shown by Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`) to the Google OAuth client.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to your production URL and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` as redirect URLs.

### 3. Environment variables
Copy `.env.example` to `.env.local` and fill in:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
GEMINI_API_KEY=<server-only key from Google AI Studio>
GEMINI_MODEL=gemini-2.5-flash
NEXT_PUBLIC_BUSINESS_NAME=Uma's Bakehub
NEXT_PUBLIC_OWNER_NAME=Uma
NEXT_PUBLIC_BUSINESS_CITY=Hyderabad
NEXT_PUBLIC_OWNER_EMAIL=uma@umasbakehub.in
NEXT_PUBLIC_OWNER_PASSWORD=uma123
NEXT_PUBLIC_BUSINESS_WHATSAPP=919876543210
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- Both Supabase values are needed to leave demo mode.
- `GEMINI_API_KEY` is read only by `/api/parse-order`. Never prefix it with `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_BUSINESS_*` values set the brand across the storefront, WhatsApp messages and page titles.
- `NEXT_PUBLIC_BUSINESS_WHATSAPP` takes digits only, with country code.
- `NEXT_PUBLIC_SITE_URL` drives canonical URLs, Open Graph data and absolute links.

### 4. Vercel
1. Import the GitHub repo in Vercel.
2. Add the same variables in **Project → Settings → Environment Variables**.
3. Deploy. `/api/parse-order` is dynamic and allows up to 45 seconds.
4. Add the Vercel domain to Supabase redirect URLs and set `NEXT_PUBLIC_SITE_URL` to it.

PWA install and the service worker need HTTPS (Vercel gives you this) or `localhost`.

### 5. First live check
- [ ] `/` shows the menu. No costs, no archived bakes.
- [ ] Owner Google account opens `/admin`. Any other account sees the access gate.
- [ ] A customer request appears on `/admin` as pending, with prices set by the database.
- [ ] Approving opens WhatsApp with a warm message ready to send.
- [ ] A screenshot fills the order form. Nothing is saved until **Save order**.
- [ ] An expense and both CSV downloads work.

---

## Security in plain words

- **Owner access** = a Google account whose email is in `public.admin_users`. Every owner rule checks this on the database side.
- **Private tables** (`admin_users`, `menu_items`, `orders`, `ingredients`, `expenses`) are readable and writable only by the owner.
- **Customers** see only public-safe views: the menu without costs, and their own orders without costs or margins.
- **Order requests** go through `submit_order_request()`. It checks the input, re-prices every line from the menu and ignores any price sent by the browser.
- **Screenshot parsing** needs an owner session in live mode, accepts JPEG/PNG/WebP/HEIC up to 6 MB, asks Gemini for strict JSON and never writes an order.
- **Demo mode** is client-side only. It is for exploring the product, not for real customer data.

---

## Project map

```
src/
  app/
    (shop)/              storefront, /orders, /account
    login/               sign-in screen
    admin/               owner studio (Today, Orders, New, Menu, Stock, Money)
    api/parse-order/     Gemini screenshot extraction route (JSON only)
    auth/callback/       Supabase OAuth code exchange
    manifest.ts          PWA manifest
    offline/, not-found.tsx
  components/
    admin/               dashboard, orders-list, order-detail, order-form, order-new,
                         menu-manager, inventory-manager, finance-dashboard, shell
    shop/                storefront, order-sheet, orders-view, account-view,
                         login-view, chrome
    ui.tsx, brand.tsx    shared buttons, fields, sheets, pills, empty states
  lib/
    store.tsx            demo + live data access, auth, mutations
    demo-data.ts         demo bakery, menu, orders, stock, expenses
    ocr.ts, ocr-match.ts screenshot prompt + schema, fuzzy menu matching
    finance.ts, csv.ts   period math, summaries, CSV builders
    whatsapp.ts          message templates + wa.me links
    status.ts, format.ts labels, money and date formatting
    supabase/            browser, server, mapper and config helpers
    pwa.tsx, cart.tsx    service-worker registration, install prompt, demo cart
supabase/
  migrations/0001_init.sql   schema, triggers, RLS, views, RPC
  seed.sql                   optional starter menu
public/
  sw.js, icons/, images/menu/
scripts/generate-icons.mjs
```

`.env*` is git-ignored except `.env.example`, so no secrets are committed.
