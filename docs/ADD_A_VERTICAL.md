# Adding a New Business Vertical

**Ping-To-Prep** is a WhatsApp-first micro-business order, stock, and cost tracker powered by swappable **Business Profiles**. **Uma's Bakehub** is the flagship showcase profile — you can adapt the exact same app for a dosa & chutney kitchen, inverter battery shop, florist, or tiffin service in minutes.

## How Profiles Work

```text
src/profiles/
  types.ts             # BusinessProfile schema
  index.ts             # Selects ACTIVE_PROFILE from NEXT_PUBLIC_PROFILE
  umas-bakehub.ts      # Flagship home bakery profile
  <your-shop>.ts       # Your new vertical
```

1. **Copy** `src/profiles/umas-bakehub.ts` to `src/profiles/<your-slug>.ts`.
2. **Update** `id`, `business`, `vocab`, `statusCopy`, `sourceCopy`, and `aiContext`.
3. **Register** it in `PROFILES` inside `src/profiles/index.ts`.
4. **Set** `NEXT_PUBLIC_PROFILE=<your-slug>` (and your own `NEXT_PUBLIC_BUSINESS_WHATSAPP`, `GEMINI_API_KEY`, and Supabase keys) in `.env.local` or **Vercel → Settings → Environment Variables**.
5. *(Optional)* Copy `supabase/seed.sql` to seed your own catalog, stock list, and starting expenses in Supabase.

## Copy-Paste Prompt for AI Coding Agents

> Create a new Ping-To-Prep BusinessProfile for my **[business type, e.g. local inverter battery shop / dosa & chutney kitchen]** named **[Shop Name]** in **[City]**. Follow `src/profiles/types.ts` and `src/profiles/umas-bakehub.ts`, register it in `src/profiles/index.ts`, and generate a matching idempotent SQL seed file at `supabase/seed-<slug>.sql`. Keep all phone numbers and API keys strictly in environment variables.
