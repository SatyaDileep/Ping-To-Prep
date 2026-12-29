# Builder Pipeline Blueprint — From Kitchen Intake to Live Preview & PR

> **Status:** Draft architecture blueprint (no app code changes yet).
> **Goal:** Let shy, non-technical home cooks and micro-business owners describe their business in 2 minutes and instantly see a live clickable preview — while keeping an autonomous, human-gated AI pipeline ready to turn serious leads into custom profiles, PRDs, and build-ready Pull Requests.

---

## 1. Core Principle: Preview Fast, Automate Only Approved Leads

Don't spin up a new GitHub fork, CI build, or Vercel account for every form submission.

- **Tier 1 (Instant, ₹0 extra infra):** One intake form → one `site_requests` row → one dynamic `/preview/[slug]` route running in Demo Mode. Live clickable preview in ~5 seconds.
- **Tier 2 (Agent-assisted, human-gated):** *Only* when a lead requests to go live (or the owner approves the row), a scheduled GitHub Action / agent generates the tailored profile, 1-page PRD, seed SQL, build verification, and screenshots inside a single **Pull Request**.

```mermaid
flowchart TD
    A["Home cook fills 2-min form (/launch)"] --> B["Insert into site_requests (status: 'new')"]
    B --> C["Instant live preview (/preview/[slug])<br/>Demo Mode · Zero DB · Zero fork"]
    C --> D{"Lead loves it &<br/>requests go-live?"}
    D -- "No / just exploring" --> E["Stays as preview link<br/>(no CI/token cost)"]
    D -- "Yes + Owner approves" --> F["Scheduled Agent / GitHub Action<br/>picks up status = 'approved'"]
    F --> G["Generates:<br/>• src/profiles/&lt;slug&gt;.ts<br/>• docs/prds/&lt;slug&gt;.md<br/>• supabase/seeds/&lt;slug&gt;.sql"]
    G --> H["Opens PR + runs typecheck/build<br/>+ captures mobile & desktop screenshots"]
    H --> I["Human review, polish & deploy<br/>to client's real Supabase/host"]
```

---

## 2. Draft Data Model (`site_requests`)

Lives in a single Supabase project (independent of client production data):

```sql
create table if not exists public.site_requests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'new'
    check (status in ('new', 'previewed', 'approved', 'pr_opened', 'live', 'archived')),
  business_name text not null,
  owner_name text not null,
  city text not null,
  vertical text not null default 'bakery',       -- bakery | tiffin | hampers | florist | retail
  whatsapp_phone text,                           -- optional at preview stage
  contact_email text,                            -- optional for sending screenshots/PRD
  theme_preset text not null default 'chocolate',-- maps to ProfileTheme presets
  storefront_ordering boolean not null default false,
  tagline text,
  sample_items_json jsonb not null default '[]'::jsonb,
  raw_notes text,
  pr_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### Security & Anti-Spam Guardrails
- **Never run autonomous codegen on unvetted `status = 'new'` rows.** Only `status = 'approved'` (flipped manually by the maintainer) triggers the agent.
- **Sanitize `slug` and `sample_items_json`** strictly with Zod before storing or generating files.
- **Rate-limit `/launch` submissions** (and keep a simple honeypot field) to block bot spam.
- **Do not commit real personal phone numbers/emails** from `site_requests` into public GitHub PRs — use neutral placeholders in `src/profiles/<slug>.ts` and inject real numbers via deployment env vars.

---

## 3. Tier 1 vs. Tier 2 Breakdown

### Tier 1 — Instant Live Preview (First Build)
- **Public intake page (`/launch`)**: Minimal, warm, non-technical form (Business name, Owner name, City, Kind, Theme swatch, 3–5 sample dishes, optional "Ops-only vs. online ordering" toggle).
- **Dynamic preview route (`/preview/[slug]`)**: Loads the `site_requests` row, applies its `ProfileTheme` + copy + sample menu inside Demo Mode, and shows a tasteful banner (*"Preview for [Business] — Want to make this real?"*).
- **Zero wasted infra**: No forks, no extra Vercel projects, no token spend.

### Tier 2 — Autonomous Agent PR Pipeline (Second Build)
- **Trigger**: Scheduled GitHub Action (e.g., daily cron or manual `workflow_dispatch`) querying Supabase for `status = 'approved'`.
- **Outputs per approved lead**:
  1. `src/profiles/<slug>.ts` — complete `BusinessProfile` with tailored `vocab`, `statusCopy`, `theme`, and `aiContext`.
  2. `docs/prds/<slug>.md` — concise 1-page PRD generated from the intake answers.
  3. `supabase/seeds/<slug>.sql` — starter menu/items SQL.
- **Verification & Visuals**: Runs `npm run typecheck && npm run build`, starts the built app locally, captures mobile + desktop screenshots with Playwright, and posts them cleanly to the PR comment.
- **Human Gate**: Maintainer reviews the PR, applies bespoke taste/UX tweaks, and promotes the client to a real deployment.

---

## 4. Licensing Strategy: Open Source vs. Collab-Based vs. Open-Core

Right now the repository uses the **MIT License** ([`LICENSE`](../LICENSE)). Before changing it, weigh the three realistic options:

| Option | Pros | Trade-offs | Best Fit |
| --- | --- | --- | --- |
| **Keep MIT (True Open Source)** | Max trust on GitHub, LinkedIn, HN, and `r/selfhosted`. Easy for developers to fork for family & contribute back. | Anyone *can* clone and sell it commercially without paying you. | Building reputation, stars, and community goodwill. |
| **Source-Available / Non-Commercial** (e.g., PolyForm NC) | Code stays public to read & learn; commercial resale requires your permission/collaboration. | Not OSI open source — hurts community goodwill and adoption; even a home baker selling brownies is *technically* commercial. | Strict commercial protection (usually overkill at early stage). |
| **Open-Core (MIT Core + Private Builder)** *(Recommended)* | Keeps `Ping-To-Prep` **MIT** (stars, trust, contributions) while keeping the **hosted intake site, autonomous agent pipeline, and client PRDs/packs** private. | Requires separating private automation into a second repo once you build Tier 2. | **Your exact vision**: open-source credibility + owning the builder pipeline & client relationships. |

### Bottom Line
**Keep the `Ping-To-Prep` core MIT open source**, and run the **Builder Pipeline (intake automation, scheduled agent, client PRDs, and custom deployment tooling)** in a private repo (or private branch/org). Your real moat isn't CRUD code — it's your UX taste, the automated pipeline, and the trust you build helping real kitchens go live.

---

## 5. Rollout Order

- [ ] **Step 1:** Add `site_requests` migration (with RLS: public insert via RPC/validation, admin-only read/update for list).
- [ ] **Step 2:** Build `/launch` intake form (clean, mobile-first, 60-second completion).
- [ ] **Step 3:** Build `/preview/[slug]` dynamic Demo Mode preview route (zero extra Vercel projects).
- [ ] **Step 4:** Add a private `/admin/requests` review view to flip promising leads to `approved`.
- [ ] **Step 5:** Set up the scheduled agent / GitHub Action in a **private pipeline repo** that reads `approved` rows, opens tailored PRs with PRDs + screenshots, and leaves final deploy to you.
