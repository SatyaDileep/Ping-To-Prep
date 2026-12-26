-- ============================================================================
-- Proof — Order & Cost Tracker (Home Business Edition)
-- 0001_init.sql
--
-- Security model in one glance:
--   • Admin = a Google-authenticated user whose email is in public.admin_users.
--   • menu_items, orders, ingredients, expenses and admin_users are admin-only.
--   • Customers read the menu ONLY through public_menu_items (no costs, no archived
--     items) and read their own orders ONLY through public_customer_orders (no
--     estimated_cost, no extra_cost, no per-item unit_cost).
--   • Customer order requests are created ONLY through submit_order_request(),
--     which re-prices every line from menu_items server-side and returns a
--     cost-free payload.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Admin allowlist
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_users_email_lowercase check (email = lower(btrim(email)))
);

comment on table public.admin_users is
  'Google account emails allowed to use the owner studio. Add rows manually in the Supabase SQL editor.';

-- ----------------------------------------------------------------------------
-- 2. Domain tables
-- ----------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 90),
  description text not null default '',
  category text not null default 'Cakes',
  variant_label text not null default 'Standard',
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  base_estimated_cost numeric(12, 2) not null default 0 check (base_estimated_cost >= 0),
  variants jsonb not null default '[]'::jsonb check (jsonb_typeof(variants) = 'array'),
  image_url text,
  is_available boolean not null default true,
  is_archived boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_source text not null default 'manual'
    check (order_source in ('whatsapp_ocr', 'manual', 'web_request')),
  customer_user_id uuid references auth.users (id) on delete set null,
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 120),
  customer_phone text not null default '',
  delivery_datetime timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'in_progress', 'dispatched', 'completed', 'rejected', 'cancelled')),
  items_json jsonb not null default '[]'::jsonb check (jsonb_typeof(items_json) = 'array'),
  total_price numeric(12, 2) not null default 0 check (total_price >= 0),
  estimated_cost numeric(12, 2) not null default 0 check (estimated_cost >= 0),
  extra_cost numeric(12, 2) not null default 0 check (extra_cost >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  quantity_text text not null default '',
  status text not null default 'in_stock' check (status in ('in_stock', 'low', 'out')),
  last_cost numeric(12, 2) not null default 0 check (last_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null default 'other'
    check (category in ('ingredients', 'packaging', 'delivery', 'other')),
  amount numeric(12, 2) not null check (amount >= 0),
  expense_date date not null default current_date,
  linked_order_id uuid references public.orders (id) on delete set null,
  ingredient_id uuid references public.ingredients (id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_delivery_datetime_idx on public.orders (delivery_datetime);
create index if not exists orders_customer_user_id_idx on public.orders (customer_user_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists expenses_expense_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_linked_order_id_idx on public.expenses (linked_order_id);
create index if not exists expenses_ingredient_id_idx on public.expenses (ingredient_id);
create index if not exists ingredients_status_idx on public.ingredients (status);
create index if not exists menu_items_sort_order_idx on public.menu_items (sort_order, name);

-- ----------------------------------------------------------------------------
-- 3. updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menu_items_set_updated_at on public.menu_items;
create trigger menu_items_set_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists ingredients_set_updated_at on public.ingredients;
create trigger ingredients_set_updated_at
  before update on public.ingredients
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Auth helpers
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.email = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

comment on function public.is_admin() is
  'True only when the current JWT email is in the admin_users allowlist. Used by every RLS policy.';

create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when auth.uid() is null then null
    when public.is_admin() then 'admin'
    else 'customer'
  end;
$$;

comment on function public.get_my_role() is
  'Returns admin, customer or null (not signed in) for the current session.';

-- ----------------------------------------------------------------------------
-- 5. Safe read surfaces (views run with the owner''s rights so they can bypass
--    the admin-only RLS on base tables, but expose ONLY public-safe columns).
-- ----------------------------------------------------------------------------

-- Public menu: strip base costs from both the primary columns and variant JSON,
-- and hide archived items entirely.
create or replace view public.public_menu_items
with (security_barrier = true)
as
select
  m.id,
  m.name,
  m.description,
  m.category,
  m.variant_label,
  m.selling_price,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'label', t.v ->> 'label',
          'selling_price', coalesce((t.v ->> 'selling_price')::numeric, 0)
        )
        order by t.ord
      )
      from jsonb_array_elements(m.variants) with ordinality as t(v, ord)
      where coalesce(t.v ->> 'label', '') <> ''
    ),
    '[]'::jsonb
  ) as variants,
  m.is_available,
  m.image_url,
  m.sort_order,
  m.updated_at
from public.menu_items m
where m.is_archived = false;

comment on view public.public_menu_items is
  'Customer-safe menu. Never exposes base_estimated_cost, per-variant cost or archived items.';

-- Customer orders: only the signed-in customer''s own orders, and only the
-- fields they need. Costs (estimated_cost, extra_cost, items_json[].unit_cost)
-- are deliberately absent.
create or replace view public.public_customer_orders
with (security_barrier = true)
as
select
  o.id,
  o.order_source,
  o.customer_user_id,
  o.customer_name,
  o.customer_phone,
  o.delivery_datetime,
  o.status,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'menu_item_id', t.item ->> 'menu_item_id',
          'name', coalesce(t.item ->> 'name', 'Item'),
          'variant_label', coalesce(t.item ->> 'variant_label', 'Standard'),
          'quantity', coalesce((t.item ->> 'quantity')::numeric, 1),
          'unit_price', coalesce((t.item ->> 'unit_price')::numeric, 0),
          'notes', t.item ->> 'notes'
        )
        order by t.ord
      )
      from jsonb_array_elements(o.items_json) with ordinality as t(item, ord)
    ),
    '[]'::jsonb
  ) as items_json,
  o.total_price,
  o.notes,
  o.created_at,
  o.updated_at
from public.orders o
where o.customer_user_id is not null
  and o.customer_user_id = auth.uid();

comment on view public.public_customer_orders is
  'Customer-safe projection of the signed-in user''s own orders. Owned by the view owner, so it bypasses admin-only RLS on orders but filters strictly by auth.uid().';

-- ----------------------------------------------------------------------------
-- 6. Privileges + Row Level Security
-- ----------------------------------------------------------------------------
revoke all on table public.admin_users from public, anon, authenticated;
revoke all on table public.menu_items from public, anon, authenticated;
revoke all on table public.orders from public, anon, authenticated;
revoke all on table public.ingredients from public, anon, authenticated;
revoke all on table public.expenses from public, anon, authenticated;
revoke all on table public.public_menu_items from public, anon, authenticated;
revoke all on table public.public_customer_orders from public, anon, authenticated;

grant select, insert, update, delete on table public.menu_items to authenticated;
grant select, insert, update, delete on table public.orders to authenticated;
grant select, insert, update, delete on table public.ingredients to authenticated;
grant select, insert, update, delete on table public.expenses to authenticated;
grant select on table public.public_menu_items to anon, authenticated;
grant select on table public.public_customer_orders to authenticated;

alter table public.admin_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.ingredients enable row level security;
alter table public.expenses enable row level security;

-- admin_users: no client policies at all. Only security-definer helpers and the
-- service role can read it.

drop policy if exists "Admins manage menu items" on public.menu_items;
create policy "Admins manage menu items"
  on public.menu_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders"
  on public.orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage ingredients" on public.ingredients;
create policy "Admins manage ingredients"
  on public.ingredients
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage expenses" on public.expenses;
create policy "Admins manage expenses"
  on public.expenses
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Customer order requests
--    Security definer: validates the signed-in customer, re-prices every line
--    from menu_items (never trusts client prices), stores full cost data for the
--    owner, and returns a cost-free JSON object to the customer.
-- ----------------------------------------------------------------------------
create or replace function public.submit_order_request(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_datetime timestamptz,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_phone_digits text;
  v_notes text := btrim(coalesce(p_notes, ''));
  v_elem jsonb;
  v_menu public.menu_items%rowtype;
  v_item_id uuid;
  v_variant_label text;
  v_variant jsonb;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_unit_cost numeric(12, 2);
  v_total numeric(12, 2) := 0;
  v_cost_total numeric(12, 2) := 0;
  v_items_full jsonb := '[]'::jsonb;
  v_items_public jsonb := '[]'::jsonb;
  v_order public.orders%rowtype;
begin
  if v_user_id is null then
    raise exception 'Please sign in with Google to request an order.' using errcode = '28000';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Please enter your full name.' using errcode = '22023';
  end if;

  v_phone_digits := regexp_replace(v_phone, '[^0-9]', '', 'g');
  if char_length(v_phone_digits) < 10 or char_length(v_phone_digits) > 13 then
    raise exception 'Please enter a valid WhatsApp number with 10 to 13 digits.' using errcode = '22023';
  end if;

  if p_delivery_datetime is null or p_delivery_datetime <= now() then
    raise exception 'Please choose a delivery date and time in the future.' using errcode = '22023';
  end if;

  if char_length(v_notes) > 800 then
    raise exception 'Please keep order notes under 800 characters.' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your order is empty.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Please split orders with more than 50 lines into separate requests.' using errcode = '22023';
  end if;

  for v_elem in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_elem) <> 'object' then
      raise exception 'An item in your order could not be read.' using errcode = '22023';
    end if;

    begin
      v_item_id := (v_elem ->> 'menu_item_id')::uuid;
    exception when others then
      raise exception 'An item in your order is no longer on the menu.' using errcode = '22023';
    end;

    v_variant_label := btrim(coalesce(v_elem ->> 'variant_label', ''));
    begin
      v_qty := coalesce((v_elem ->> 'quantity')::integer, 1);
    exception when others then
      v_qty := 1;
    end;
    v_qty := greatest(1, least(100, v_qty));

    select * into v_menu from public.menu_items where id = v_item_id;
    if not found or v_menu.is_archived then
      raise exception 'An item in your order is no longer on the menu.' using errcode = '22023';
    end if;
    if not v_menu.is_available then
      raise exception '% is sold out right now. Please remove it to continue.', v_menu.name using errcode = '22023';
    end if;

    v_variant := null;
    select t.v into v_variant
    from jsonb_array_elements(coalesce(v_menu.variants, '[]'::jsonb)) as t(v)
    where lower(btrim(coalesce(t.v ->> 'label', ''))) = lower(v_variant_label)
    limit 1;

    if v_variant is null
      and (v_menu.variants is null or jsonb_array_length(v_menu.variants) = 0)
      and lower(btrim(coalesce(v_menu.variant_label, ''))) = lower(v_variant_label)
    then
      v_variant := jsonb_build_object(
        'label', v_menu.variant_label,
        'selling_price', v_menu.selling_price,
        'base_estimated_cost', v_menu.base_estimated_cost
      );
    end if;

    if v_variant is null then
      raise exception '% is not available in that size.', v_menu.name using errcode = '22023';
    end if;

    v_unit_price := round(coalesce((v_variant ->> 'selling_price')::numeric, 0), 2);
    v_unit_cost := round(coalesce((v_variant ->> 'base_estimated_cost')::numeric, 0), 2);

    if v_unit_price < 0 or v_unit_cost < 0 then
      raise exception '% has an invalid price right now. Please contact the bakery.', v_menu.name using errcode = '22023';
    end if;

    v_total := v_total + (v_unit_price * v_qty);
    v_cost_total := v_cost_total + (v_unit_cost * v_qty);

    -- Full line (with cost) is stored for the owner studio only.
    v_items_full := v_items_full || jsonb_build_array(
      jsonb_build_object(
        'menu_item_id', v_menu.id,
        'name', v_menu.name,
        'variant_label', v_variant ->> 'label',
        'quantity', v_qty,
        'unit_price', v_unit_price,
        'unit_cost', v_unit_cost
      )
    );

    -- Cost-free line is returned to the customer.
    v_items_public := v_items_public || jsonb_build_array(
      jsonb_build_object(
        'menu_item_id', v_menu.id,
        'name', v_menu.name,
        'variant_label', v_variant ->> 'label',
        'quantity', v_qty,
        'unit_price', v_unit_price
      )
    );
  end loop;

  insert into public.orders (
    order_source,
    customer_user_id,
    customer_name,
    customer_phone,
    delivery_datetime,
    status,
    items_json,
    total_price,
    estimated_cost,
    extra_cost,
    notes
  )
  values (
    'web_request',
    v_user_id,
    v_name,
    v_phone,
    p_delivery_datetime,
    'pending',
    v_items_full,
    round(v_total, 2),
    round(v_cost_total, 2),
    0,
    v_notes
  )
  returning * into v_order;

  return jsonb_build_object(
    'id', v_order.id,
    'order_source', v_order.order_source,
    'customer_user_id', v_order.customer_user_id,
    'customer_name', v_order.customer_name,
    'customer_phone', v_order.customer_phone,
    'delivery_datetime', v_order.delivery_datetime,
    'status', v_order.status,
    'items_json', v_items_public,
    'total_price', v_order.total_price,
    'notes', v_order.notes,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at
  );
end;
$$;

comment on function public.submit_order_request(text, text, timestamptz, text, jsonb) is
  'Creates a pending web_request order for the signed-in customer, re-pricing every line from menu_items. Returns a cost-free JSON payload.';

-- ----------------------------------------------------------------------------
-- 8. Function privileges
-- ----------------------------------------------------------------------------
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.get_my_role() from public, anon, authenticated;
revoke all on function public.submit_order_request(text, text, timestamptz, text, jsonb) from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.get_my_role() to authenticated;
grant execute on function public.submit_order_request(text, text, timestamptz, text, jsonb) to authenticated;

-- ----------------------------------------------------------------------------
-- 9. PostgREST schema cache reload
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
