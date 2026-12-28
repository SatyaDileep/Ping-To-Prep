# Ping-To-Prep · Architecture Guide

This document explains how **Ping-To-Prep** stays simple enough for a solo non-technical business owner to operate from a phone, while remaining clean, secure, and extensible enough for developers and AI coding agents to adapt to any vertical.

---

## 1. Design Principles

1. **Zero-fee WhatsApp first**: Customers never download an app or create an account. Outbound communication uses `https://api.whatsapp.com/send` deep links with Unicode NFC normalization so emojis render reliably across Android, iOS, and WhatsApp Web — zero Meta Business API bills.
2. **Dual-mode persistence**: Runs immediately in **Demo Mode** (`localStorage`) when Supabase keys are absent, and switches automatically to **Live Mode** (PostgreSQL + RLS) when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured (`src/lib/supabase/config.ts`).
3. **Human-in-the-loop AI**: Voice parsing (`/api/parse-order`) *never* auto-saves to the database. It returns a structured draft that populates the editable **Whom → When → What** form for verification.
4. **Optimistic, instant UX**: Every live Supabase mutation in `src/lib/store.tsx` updates local React state immediately (with snapshot rollback on error for availability toggles and stock status changes) so mobile interactions feel instantaneous.
5. **Swappable verticals, single core**: Business identity, vocabulary, status labels, and AI domain hints live inside `src/profiles/`.

---

## 2. Repository Map

```text
Ping-To-Prep/
├── docs/
│   ├── assets/
│   │   ├── hero.jpg                 # Editorial showcase banner
│   │   ├── architecture.svg         # 3-layer system architecture
│   │   ├── personas.svg             # Multi-vertical persona comparison
│   │   ├── profile-loading.svg      # Profile resolution & env override flow
│   │   └── order-lifecycle.svg      # Intake channels & 5-stage pipeline
│   ├── ARCHITECTURE.md              # This file
│   ├── ADD_A_VERTICAL.md            # Vertical extension guide & agent prompts
│   └── VISION.md                    # Original PRD
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Public storefront (no login)
│   │   ├── login/                   # Owner email/password sign-in
│   │   ├── admin/                   # Protected owner workspace
│   │   │   ├── page.tsx             # Today schedule + upcoming picker
│   │   │   ├── orders/              # 5-tab board + [id] detail + new (voice/manual)
│   │   │   ├── menu/                # Catalog, variants, private costs & margins
│   │   │   ├── inventory/           # Stock status + shareable Shopping List
│   │   │   └── finances/            # Revenue, expenses, profit, voice expense log
│   │   └── api/
│   │       ├── parse-order/         # POST: Gemini audio/text → strict JSON draft
│   │       └── assistant/           # POST: Anonymized summary → concise Q&A
│   ├── components/
│   │   ├── admin/                   # Workspace shell, OrderCard, OrderForm, Assistant, OwnerMenu
│   │   └── shop/                    # Storefront, OrderSheet (dual WhatsApp + DB checkout)
│   ├── lib/
│   │   ├── config.ts                # Merges ACTIVE_PROFILE + NEXT_PUBLIC_* env overrides
│   │   ├── status.ts                # Maps DB statuses to profile labels + color tokens
│   │   ├── store.tsx                # Dual-mode store (Demo localStorage / Live Supabase)
│   │   ├── voice-order.ts           # Deterministic offline parser (EN / HI / TE)
│   │   ├── whatsapp.ts              # NFC-encoded api.whatsapp.com templates & URLs
│   │   ├── ai-usage.ts              # Tracks Gemini calls, real tokens & HTTP 429 alerts
│   │   └── supabase/                # Browser/server SSR clients & config validation
│   └── profiles/
│       ├── types.ts                 # BusinessProfile TypeScript contract
│       ├── index.ts                 # Registry selecting ACTIVE_PROFILE
│       ├── umas-bakehub.ts          # Flagship home bakery profile
│       ├── tiffin-kitchen.ts        # Dosas, batters & chutneys profile
│       └── local-retail.ts          # Batteries & spare parts retail profile
└── supabase/
    ├── migrations/
    │   ├── 0001_init.sql            # Schema, RLS, safe views, submit_order_request()
    │   ├── 0002_voice_source.sql    # Adds 'voice' to orders.order_source check
    │   └── 0003_public_order_requests.sql # Grants anon guest order submission
    ├── seed.sql                     # Idempotent starter menu, 2kg stock & expenses
    └── reset_money.sql              # Safe one-line production expense wipe
```

---

## 3. Database Schema & Security Model (Supabase RLS)

```mermaid
erDiagram
    ADMIN_USERS {
        text email PK "lowercase owner email"
        timestamptz created_at
    }
    MENU_ITEMS {
        uuid id PK
        text name
        text category
        text variant_label
        numeric selling_price "Public via view"
        numeric base_estimated_cost "Admin only (hidden)"
        jsonb variants
        boolean is_available
        boolean is_archived
        int sort_order
    }
    ORDERS {
        uuid id PK
        text order_source "voice | whatsapp_ocr | manual | web_request"
        uuid customer_user_id "Nullable for guest orders"
        text customer_name
        text customer_phone
        timestamptz delivery_datetime
        text status "pending | approved | in_progress | dispatched | completed | rejected | cancelled"
        jsonb items_json
        numeric total_price
        numeric estimated_cost "Admin only"
        numeric extra_cost "Admin only"
        text notes
    }
    INGREDIENTS {
        uuid id PK
        text name
        text quantity_text
        text status "in_stock | low | out"
        numeric last_cost "Admin only"
    }
    EXPENSES {
        uuid id PK
        text title
        text category "ingredients | packaging | delivery | other"
        numeric amount
        date expense_date
        uuid linked_order_id FK "ON DELETE SET NULL"
        uuid ingredient_id FK "ON DELETE SET NULL"
        text notes
    }

    ORDERS ||--o{ EXPENSES : "optional link"
    INGREDIENTS ||--o{ EXPENSES : "optional link"
```

### Security Boundaries
| Actor | Menu Access | Orders Access | Stock & Expenses |
|---|---|---|---|
| **Guest (`anon`)** | Reads `public_menu_items` view (no `base_estimated_cost`, no archived items) | Calls `submit_order_request()` RPC only (server-side re-pricing, cost-free JSON return) | Blocked by RLS |
| **Admin (`public.admin_users`)** | Full CRUD | Full CRUD | Full CRUD |

**Deleting ingredients safely:** `expenses.ingredient_id` uses `ON DELETE SET NULL`, so removing an ingredient from Stock never destroys past financial records.

---

## 4. Profile Resolution Pipeline

1. `NEXT_PUBLIC_PROFILE` is read inside `src/profiles/index.ts`.
2. If it matches a key in `PROFILES` (`umas-bakehub`, `tiffin-kitchen`, `local-retail`), that profile becomes `ACTIVE_PROFILE`; otherwise it safely falls back to `umas-bakehub`.
3. `src/lib/config.ts` constructs `BUSINESS` by layering runtime environment variables (`NEXT_PUBLIC_BUSINESS_NAME`, `NEXT_PUBLIC_OWNER_NAME`, `NEXT_PUBLIC_BUSINESS_CITY`, `NEXT_PUBLIC_BUSINESS_TAGLINE`, `NEXT_PUBLIC_BUSINESS_WHATSAPP`) over `ACTIVE_PROFILE.business`.
4. UI surfaces read `PROFILE.vocab` (nav labels, notes label), `src/lib/status.ts` reads `PROFILE.statusCopy` & `PROFILE.sourceCopy`, and `/api/assistant` injects `PROFILE.aiContext.businessKind`.

---

## 5. Voice-to-Order Pipeline (`EN / HI / TE`)

1. Owner selects **EN**, **HI**, or **TE** on `/admin/orders/new`.
2. Browser records speech (live Web Speech transcript + audio blob when supported).
3. `POST /api/parse-order` sends the audio/transcript + active catalog names to **Gemini (`gemini-3.5-flash-lite`)** with a strict JSON schema (`responseJsonSchema`).
4. If no API key is configured, rate-limited (`429`), or offline, `src/lib/voice-order.ts` runs a deterministic multilingual normalizer (mapping Telugu & Hindi dates, weekdays, numbers, quantities, bakery/order terms, currency, and lead phrases) directly in the browser.
5. The extracted object opens the editable **Whom → When → What** form — never auto-saving.

---

## 6. AI Usage & Privacy Architecture

- **No PII to Gemini**: `/api/assistant` sends only aggregated operational numbers (`todayCount`, `nextDueLabel`, `pendingRequests`, `leadsCount`, `lowStockItems`, `monthRevenue`, `monthExpenses`, `monthProfit`). Customer phone numbers and full names are never transmitted.
- **Real Google token tracking**: Both `/api/parse-order` and `/api/assistant` return Gemini's actual `usageMetadata` (`promptTokenCount`, `candidatesTokenCount`, `totalTokenCount`) and propagate HTTP `429` status codes.
- **Owner & AI Usage sheet** (`src/components/admin/owner-menu.tsx`): surfaces today's call count vs. soft cap (`DAILY_CALL_SOFT_LIMIT = 1000`), per-feature counts (`Voice` / `Assistant`), total/in/out/today tokens, `429` alert banner, and a direct link to Google AI Studio's official quota dashboard.

---

## 7. Scaling Across Multiple Businesses

Ping-To-Prep intentionally uses a **Single-Repo, Multi-Deployment** architecture rather than complex multi-tenant billing databases:

- **One GitHub repo** holds all improvements, bug fixes, and UX polish.
- **Each business gets** its own Vercel deployment (`NEXT_PUBLIC_PROFILE=<slug>`), its own free Supabase project (100% isolated data), and its own server-only `GEMINI_API_KEY`.
- Cost stays **₹0/mo per micro-business** well within free-tier quotas.
