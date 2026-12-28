# Product Vision & PRD — Order & Cost Tracker PWA (Home Business Edition)

## 1. Overview & Problem Statement

Home-based and micro-business owners (such as home bakers taking custom orders) rely almost exclusively on WhatsApp for customer conversations. While WhatsApp is frictionless for chats, it breaks down as an operations tool:

- Orders get buried in chat threads and require manual re-typing into notes or spreadsheets.
- Customers constantly ask for updated prices and available items.
- Tracking ingredient inventory, per-order estimated costs, and post-dispatch profit margins is manual, error-prone, and rarely reconciled.

**Product Vision:** A lightweight, mobile-first Progressive Web App (PWA) installable on Android that bridges WhatsApp order intake with a structured order board, public price menu, ingredient tracker, and simple cost/margin ledger — built to run permanently on free-tier infrastructure.

## 2. User Roles & Access Control

| Role | Authentication Method | Access Scope |
|---|---|---|
| Guest (Public) | None required | View live menu, item variants, descriptions, and current prices. |
| Customer | WhatsApp self-serve checkout (or optional Google OAuth) | Submit order requests with preferred date/time and notes. |
| Admin (Owner) | Owner credentials / Google Sign-In restricted to `ADMIN_EMAIL` | Full CRUD on Menu, Orders, Ingredients, Expenses, and Screenshot-to-Order parsing. |

## 3. Functional Requirements

### 3.1 Public Price Menu & Catalog
- **Customer View:** Clean, mobile-first catalog displaying item name, photo, category, weight/size variants, current selling price, and Sold Out status when unavailable.
- **Admin Controls:** Add, edit, archive, or toggle item availability in one tap.
- **Hidden Cost Field:** Each menu item stores an internal `base_estimated_cost` visible only to the Admin to calculate estimated margins on incoming orders.

### 3.2 Multi-Channel Order & Lead Intake
- **Voice-to-Order / Push-to-Talk (Admin):** Tap the mic, speak an order or word-of-mouth lead in English, Hindi, Telugu, or Hinglish → Gemini audio translation (with offline browser speech fallback) extracts structured JSON → pre-fills an editable form (never auto-saves).
- **Probable Orders (Leads):** Word-of-mouth enquiries can be captured in seconds with optional phone number and tentative items, kept under the **Leads** tab until confirmed.
- **Manual Quick-Entry (Admin):** Fast mobile form for phone calls or walk-in orders.
- **Customer Self-Serve Checkout:** Select items from the public menu, pick date/time and notes, and launch a pre-filled WhatsApp message to confirm directly with the baker.

### 3.3 Order Lifecycle & WhatsApp Bridge
- **Status Pipeline:** `pending` → `approved` → `in_progress` → `dispatched` → `completed` (plus `rejected` / `cancelled`).
- **Today View:** Upcoming orders for Today, Tomorrow, and future days (no past-day clutter).
- **Orders Board:** Open orders grouped into **Needs approval**, **In the oven**, **Confirmed**, and **Out for delivery**.
- **1-Click WhatsApp Updates:** Pre-filled `wa.me` deep links for confirming, baking updates, dispatch, thank-you notes, and polite declines.

### 3.4 Cost & Expense Tracking
- **Per-Order Estimated Cost:** Auto-calculated from `base_estimated_cost × quantity` plus editable `extra_cost`.
- **Expense Ledger:** Log real-world purchases (ingredients, packaging, delivery, other) with optional order or ingredient links.
- **Simple Summary:** Revenue, Spent, and Est. Profit for This week / This month / Last 30 days, plus CSV export.

### 3.5 Ingredient Inventory Tracker
- Lightweight stock list without rigid per-gram recipe deduction.
- Fields: Ingredient name, quantity text, status (`in_stock`, `low`, `out`), and last purchase cost.
- One-tap status toggle and filterable **Shopping list** view with WhatsApp share/copy.

## 4. Phased Rollout

| Phase | Scope | Goal |
|---|---|---|
| Phase 1: Core MVP | Public menu, Owner login, manual entry, WhatsApp checkout, order pipeline, 1-click `wa.me` replies, cost/expense ledger, PWA installability. | Replace notebook/chat tracking end-to-end. |
| Phase 2: Automation & Inventory | WhatsApp screenshot OCR parser, ingredient tracker + Shopping List, Revenue vs. Spent summary. | Eliminate manual re-typing and track kitchen stock. |
| Phase 3: Polish | UPI payment links/QR in WhatsApp messages, repeat-customer history, CSV export. | Streamline payment collection and bookkeeping. |

## 5. Success Metrics
- **Time to Log Order:** Under 20 seconds for manual or screenshot-based entry.
- **Zero Missed Orders:** 100% of active orders visible with delivery timestamps.
- **Cost Visibility:** Monthly revenue vs. actual spend and estimated profit visible at a glance.
- **Operating Cost:** ₹0/month within Vercel & Supabase free-tier limits.
