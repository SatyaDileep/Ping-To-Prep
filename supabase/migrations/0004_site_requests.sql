-- Tier 1 Builder Pipeline: public intake requests + privacy-safe single-slug preview RPC.
-- Security model:
--   • Public/anon users can submit a request via submit_site_request() (validated server-side).
--   • Public/anon users can view ONE preview by slug via get_site_preview(slug) with
--     contact details (phone, email, raw_notes) stripped.
--   • Shop owner admins (public.is_admin(), e.g. Uma) CANNOT read or approve site_requests.
--   • Only platform maintainers listed in public.platform_admins (is_platform_admin())
--     can list all requests or set status = 'approved'.
--
-- To grant yourself platform admin access after running this migration:
--   insert into public.platform_admins (user_id) values ('<your-auth-user-uuid>');

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;

drop policy if exists "Platform admins can view self" on public.platform_admins;
create policy "Platform admins can view self"
  on public.platform_admins
  for select
  using (auth.uid() = user_id);

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;

grant execute on function public.is_platform_admin() to authenticated;

create table if not exists public.site_requests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'new'
    check (status in ('new', 'previewed', 'approved', 'pr_opened', 'live', 'archived')),
  business_name text not null,
  owner_name text not null,
  city text not null,
  vertical text not null default 'bakery'
    check (vertical in ('bakery', 'tiffin', 'hampers', 'florist', 'retail')),
  whatsapp_phone text,
  contact_email text,
  theme_preset text not null default 'chocolate'
    check (theme_preset in ('chocolate', 'terracotta', 'slate', 'matcha', 'berry')),
  storefront_ordering boolean not null default false,
  tagline text,
  sample_items_json jsonb not null default '[]'::jsonb,
  raw_notes text,
  pr_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_requests_status_created_idx
  on public.site_requests (status, created_at desc);

alter table public.site_requests enable row level security;

drop policy if exists "Admins manage site requests" on public.site_requests;
drop policy if exists "Platform admins manage site requests" on public.site_requests;
create policy "Platform admins manage site requests"
  on public.site_requests
  for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Keep updated_at fresh
drop trigger if exists site_requests_set_updated_at on public.site_requests;
create trigger site_requests_set_updated_at
  before update on public.site_requests
  for each row execute function public.set_updated_at();

create or replace function public.submit_site_request(
  p_business_name text,
  p_owner_name text,
  p_city text,
  p_vertical text default 'bakery',
  p_theme_preset text default 'chocolate',
  p_storefront_ordering boolean default false,
  p_tagline text default '',
  p_whatsapp_phone text default null,
  p_contact_email text default null,
  p_sample_items jsonb default '[]'::jsonb,
  p_raw_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_business text := btrim(coalesce(p_business_name, ''));
  v_owner text := btrim(coalesce(p_owner_name, ''));
  v_city text := btrim(coalesce(p_city, ''));
  v_vertical text := lower(btrim(coalesce(p_vertical, 'bakery')));
  v_theme text := lower(btrim(coalesce(p_theme_preset, 'chocolate')));
  v_tagline text := btrim(coalesce(p_tagline, ''));
  v_phone text := nullif(btrim(coalesce(p_whatsapp_phone, '')), '');
  v_email text := nullif(btrim(coalesce(p_contact_email, '')), '');
  v_notes text := nullif(btrim(coalesce(p_raw_notes, '')), '');
  v_slug_base text;
  v_slug text;
  v_items jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_item_name text;
  v_item_size text;
  v_item_price numeric(12, 2);
  v_row public.site_requests%rowtype;
begin
  if char_length(v_business) < 2 or char_length(v_business) > 80 then
    raise exception 'Please enter a business name (2–80 characters).' using errcode = '22023';
  end if;
  if char_length(v_owner) < 2 or char_length(v_owner) > 60 then
    raise exception 'Please enter the owner name.' using errcode = '22023';
  end if;
  if char_length(v_city) < 2 or char_length(v_city) > 60 then
    raise exception 'Please enter your city.' using errcode = '22023';
  end if;

  if v_vertical not in ('bakery', 'tiffin', 'hampers', 'florist', 'retail') then
    v_vertical := 'bakery';
  end if;
  if v_theme not in ('chocolate', 'terracotta', 'slate', 'matcha', 'berry') then
    v_theme := 'chocolate';
  end if;

  if char_length(v_tagline) > 160 then
    v_tagline := left(v_tagline, 160);
  end if;
  if v_notes is not null and char_length(v_notes) > 800 then
    v_notes := left(v_notes, 800);
  end if;
  if v_email is not null and char_length(v_email) > 120 then
    raise exception 'Please enter a shorter email address.' using errcode = '22023';
  end if;
  if v_phone is not null and char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) > 15 then
    raise exception 'Please enter a valid WhatsApp number.' using errcode = '22023';
  end if;

  if p_sample_items is not null and jsonb_typeof(p_sample_items) = 'array' then
    for v_elem in select value from jsonb_array_elements(p_sample_items) limit 8
    loop
      if jsonb_typeof(v_elem) = 'object' then
        v_item_name := btrim(coalesce(v_elem ->> 'name', ''));
        v_item_size := btrim(coalesce(v_elem ->> 'variant_label', 'Standard'));
        begin
          v_item_price := greatest(0, least(1000000, round(coalesce((v_elem ->> 'price')::numeric, 0), 2)));
        exception when others then
          v_item_price := 0;
        end;
        if char_length(v_item_name) >= 2 then
          v_items := v_items || jsonb_build_array(
            jsonb_build_object(
              'name', left(v_item_name, 60),
              'variant_label', left(case when v_item_size = '' then 'Standard' else v_item_size end, 32),
              'price', v_item_price
            )
          );
        end if;
      end if;
    end loop;
  end if;

  v_slug_base := regexp_replace(lower(v_business), '[^a-z0-9]+', '-', 'g');
  v_slug_base := btrim(v_slug_base, '-');
  if char_length(v_slug_base) < 2 then
    v_slug_base := 'kitchen';
  end if;
  v_slug_base := left(v_slug_base, 36);
  v_slug := v_slug_base || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 5);

  insert into public.site_requests (
    slug,
    status,
    business_name,
    owner_name,
    city,
    vertical,
    whatsapp_phone,
    contact_email,
    theme_preset,
    storefront_ordering,
    tagline,
    sample_items_json,
    raw_notes
  )
  values (
    v_slug,
    'new',
    v_business,
    v_owner,
    v_city,
    v_vertical,
    v_phone,
    v_email,
    v_theme,
    coalesce(p_storefront_ordering, false),
    nullif(v_tagline, ''),
    v_items,
    v_notes
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'slug', v_row.slug,
    'status', v_row.status,
    'business_name', v_row.business_name,
    'owner_name', v_row.owner_name,
    'city', v_row.city,
    'vertical', v_row.vertical,
    'theme_preset', v_row.theme_preset,
    'storefront_ordering', v_row.storefront_ordering,
    'tagline', v_row.tagline,
    'sample_items', v_row.sample_items_json,
    'created_at', v_row.created_at
  );
end;
$$;

create or replace function public.get_site_preview(p_slug text)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', sr.id,
    'slug', sr.slug,
    'status', sr.status,
    'business_name', sr.business_name,
    'owner_name', sr.owner_name,
    'city', sr.city,
    'vertical', sr.vertical,
    'theme_preset', sr.theme_preset,
    'storefront_ordering', sr.storefront_ordering,
    'tagline', sr.tagline,
    'sample_items', sr.sample_items_json,
    'created_at', sr.created_at
  )
  from public.site_requests sr
  where sr.slug = lower(btrim(coalesce(p_slug, '')))
    and sr.status <> 'archived'
  limit 1;
$$;

create or replace function public.request_site_golive(p_slug text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.site_requests
  set status = 'previewed'
  where slug = lower(btrim(coalesce(p_slug, '')))
    and status = 'new';
  return found;
end;
$$;

grant execute on function public.submit_site_request(text, text, text, text, text, boolean, text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.get_site_preview(text) to anon, authenticated;
grant execute on function public.request_site_golive(text) to anon, authenticated;

notify pgrst, 'reload schema';
