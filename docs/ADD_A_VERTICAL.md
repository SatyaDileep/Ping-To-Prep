# Adding a New Business Vertical

**Ping-To-Prep** is powered by swappable **Business Profiles**. **Uma's Bakehub** is the flagship live case study — you can adapt the exact same app for a dosa & chutney kitchen, inverter battery shop, florist, boutique tailor, or tiffin service in under 10 minutes.

---

## Built-in Profiles

| ID | Vertical | Location | Files |
|---|---|---|---|
| `umas-bakehub` | Small-batch home bakery *(default)* | Hyderabad | `src/profiles/umas-bakehub.ts` |
| `tiffin-kitchen` | Dosas, batters & chutneys | Bengaluru | `src/profiles/tiffin-kitchen.ts` |
| `local-retail` | Inverter, car & solar batteries | Pune | `src/profiles/local-retail.ts` |

---

## Step-by-Step Guide (Manual)

### 1. Copy an existing profile
```bash
cp src/profiles/tiffin-kitchen.ts src/profiles/<your-slug>.ts
```

### 2. Fill in the `BusinessProfile` contract (`src/profiles/types.ts`)

| Field | Purpose | Example (Home Florist) |
|---|---|---|
| `id` | Unique slug matching `NEXT_PUBLIC_PROFILE` | `"petal-craft"` |
| `business.name` | Display name (overridable via `NEXT_PUBLIC_BUSINESS_NAME`) | `"Petal Craft Studio"` |
| `business.ownerName` | Owner greeting name | `"Divya"` |
| `business.city` | City shown on login / meta | `"Chennai"` |
| `business.tagline` | Storefront tagline | `"Fresh bouquets & garlands made to order."` |
| `business.defaultWhatsapp` | **Neutral placeholder only** (real number goes in Vercel env!) | `"919876543210"` |
| `vocab.catalogLabel` | Tab label for `/admin/menu` | `"Catalog"` |
| `vocab.stockLabel` | Tab label for `/admin/inventory` | `"Flowers"` |
| `vocab.ordersLabel` | Tab label for `/admin/orders` | `"Orders"` |
| `vocab.itemSingular` | Singular noun for items | `"bouquet"` |
| `vocab.notesLabel` | Notes heading on Order Detail & Edit modal | `"Ribbon & message card"` |
| `vocab.inProgressLabel` | Active work label | `"Arranging"` |
| `vocab.studioLabel` | Workspace noun | `"studio"` |
| `statusCopy` | Display labels & descriptions for all 7 DB statuses | `Lead`, `Confirmed`, `Arranging`, `Out for delivery`, `Delivered`, `Declined`, `Cancelled` |
| `sourceCopy` | Display labels for `voice`, `whatsapp_ocr`, `manual`, `web_request` | `"Voice note"`, `"WhatsApp chat"`, etc. |
| `aiContext.businessKind` | Short phrase injected into `/api/assistant` prompt | `"a local home florist"` |
| `aiContext.voiceDomainHint` | Domain vocabulary hint for voice order parsing | `"bouquets, garlands, roses, jasmine, ribbon colors, delivery slot"` |

### 3. Register it in `src/profiles/index.ts`

```ts
import { petalCraftProfile } from "./petal-craft";

const PROFILES: Record<string, BusinessProfile> = {
  [umasBakehubProfile.id]: umasBakehubProfile,
  [tiffinKitchenProfile.id]: tiffinKitchenProfile,
  [localRetailProfile.id]: localRetailProfile,
  [petalCraftProfile.id]: petalCraftProfile,
};
```

### 4. Create an idempotent SQL seed (`supabase/seed-<slug>.sql`)
Copy `supabase/seed.sql` and replace the 3 sections (`public.menu_items`, `public.ingredients`, `public.expenses`) using deterministic UUIDs and `on conflict (id) do nothing;`.

### 5. Deploy on Vercel with Environment Variables
```env
NEXT_PUBLIC_PROFILE=<your-slug>
NEXT_PUBLIC_BUSINESS_WHATSAPP=91XXXXXXXXXX
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
GEMINI_API_KEY=your-server-only-key
NEXT_PUBLIC_SITE_URL=https://your-shop.vercel.app
```

---

## Copy-Paste Prompts for AI Coding Agents

### Generic Prompt (Any Vertical)
> Create a new Ping-To-Prep BusinessProfile for my **[business type]** named **[Shop Name]** in **[City]** (owner: **[Owner Name]**). Follow `src/profiles/types.ts` and `src/profiles/umas-bakehub.ts`, register it in `src/profiles/index.ts`, and generate a matching idempotent SQL seed file at `supabase/seed-<slug>.sql` with realistic starter catalog items (with `selling_price` and `base_estimated_cost`), stock items, and initial procurement expenses (0 orders / ₹0 profit). Keep all real phone numbers and API keys strictly in environment variables (use `919876543210` as the placeholder). Verify with `npm run typecheck && npm run build`.

### Example Prompt — Dosa & Chutney Kitchen
> Add a starter SQL seed `supabase/seed-tiffin-kitchen.sql` matching `src/profiles/tiffin-kitchen.ts` with 8 morning breakfast items (Ghee Roast Dosa, Pesarattu, Idli Batter 1kg, Coconut/Peanut/Ginger Chutneys), 8 pantry items (rice, urad dal, coconut, tamarind, containers), and initial procurement expenses.

### Example Prompt — Local Inverter Battery Shop
> Add a starter SQL seed `supabase/seed-local-retail.sql` matching `src/profiles/local-retail.ts` with 6 battery SKUs (150Ah Tall Tubular, 100Ah Solar, 35Ah Car, 5Ah Two-Wheeler, UPS Inverter), stock counts, and wholesale purchase expenses.

---

## Pre-Launch Checklist for a New Client

- [ ] New Supabase project created (region closest to customers, e.g. `ap-south-1` for India)
- [ ] Migrations run in order: `0001_init.sql` → `0002_voice_source.sql` → `0003_public_order_requests.sql`
- [ ] Seed SQL executed (`seed.sql` or `seed-<slug>.sql`)
- [ ] Owner email inserted into `public.admin_users` (lowercase)
- [ ] Matching owner user created in **Authentication → Users** with **Auto Confirm User** checked
- [ ] Vercel env vars configured (`NEXT_PUBLIC_PROFILE`, `NEXT_PUBLIC_BUSINESS_WHATSAPP`, Supabase URL + Publishable key, `GEMINI_API_KEY`)
- [ ] Test storefront checkout (both **Send on WhatsApp** and **Request without WhatsApp**)
- [ ] Test Owner login, Voice-to-Order, optimistic toggle on Menu, and Log off → redirects to `/`
