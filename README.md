# Ping-To-Prep · Uma's Bakehub

A calm, mobile-first Progressive Web App (PWA) that turns WhatsApp bakery chats into a simple, structured daily workflow — built for home bakers who love baking, not spreadsheets.

## Why We Built This

Home bakers run their entire business inside WhatsApp. Chats are great for customers, but terrible as an operations tool:

- Orders get buried in threads and re-typed into notes.
- Customers repeatedly ask for current prices and availability.
- Ingredients, per-order costs, and profit margins rarely get tracked.

**Ping-To-Prep** bridges that gap without changing how customers already talk to the baker. Customers browse a clean public menu and send a pre-filled WhatsApp order in one minute. The owner gets a quiet, chocolate-and-white studio built around what actually matters each day.

Read the full product vision and PRD in [docs/VISION.md](docs/VISION.md).

## How the App Shaped Up

### Customer Storefront (`/`)
- Clean, chocolate-and-white design with zero sticky header clutter.
- Non-sticky top row pairing **Uma's Bakehub** with **Owner login**.
- Category tabs with live counts, crisp photography, size/pack variants, and one-tap **Add to order**.
- Two-step mobile checkout sheet with aligned date/time pickers and a pinned **Send on WhatsApp** footer that launches a pre-filled message straight to the baker.

### Owner Studio (`/admin`)
No top header bar on mobile — navigation lives in a sleek, GPU-composited bottom glass dock (`Today`, `Orders`, `Menu`, `Stock`, `Money`) with an integrated **`+` New order** button and subtle nudge pills for today's active orders and pending approvals.

- **Today (`/admin`)**: Current day, tomorrow, and upcoming orders only (no backward clutter). Calm cards with status, time, call button, items, next-stage action (`Confirm` → `Start baking` → `Dispatch` → `Complete`), and one-tap WhatsApp **Notify**.
- **Orders (`/admin/orders`)**: Compact, icon-led list (`Open`, `Leads`, `Completed`, `Closed`, `All`) with search, one-tap status progression, `WA` updates, call, and notes.
- **New Order (`/admin/orders/new`)**: **Voice-to-Order** (tap-to-speak in EN / HI / TE with live transcript, Gemini multilingual audio translation when configured, and instant browser fallback) + fast **Manual** entry. Supports both confirmed **Orders** and tentative word-of-mouth **Leads** (phone & items optional) and never auto-saves.
- **Menu (`/admin/menu`)**: Manage items, photos, variants, one-tap availability toggles, archive/restore, and an optional **Cost & profit** toggle for private margins.
- **Stock (`/admin/inventory`)**: Lightweight ingredient tracker with one-tap `In stock` / `Low` / `Out` toggles and a **Shopping list** ready to copy or share on WhatsApp.
- **Money (`/admin/finances`)**: Three sharp numbers (**Revenue**, **Spent**, **Est. profit**), a clean **Revenue vs. spent** chart, expense logging, and CSV exports tucked neatly at the bottom.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Styling**: Tailwind CSS 4, DM Sans & Fraunces variable fonts
- **Data & Auth**: Demo mode out of the box (no backend required) + optional Supabase PostgreSQL & Google OAuth (`supabase/migrations/0001_init.sql`)
- **AI Parsing**: `@google/genai` (Gemini Flash) for screenshot-to-order JSON extraction
- **Charts & UI**: Recharts, Lucide React, Sonner, Zod

## Getting Started

```bash
npm install
npm run dev
```

Demo owner login defaults are configured in `src/lib/config.ts` and can be overridden with environment variables:

```env
NEXT_PUBLIC_BUSINESS_NAME="Uma's Bakehub"
NEXT_PUBLIC_OWNER_NAME="Uma"
NEXT_PUBLIC_BUSINESS_CITY="Hyderabad"
NEXT_PUBLIC_BUSINESS_WHATSAPP="919032015506"
NEXT_PUBLIC_OWNER_EMAIL="uma@umasbakehub.in"
NEXT_PUBLIC_OWNER_PASSWORD="your-password"
```

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

## License

Private project.
