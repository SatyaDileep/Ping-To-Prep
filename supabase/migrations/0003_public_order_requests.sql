-- Allow anonymous (no-login) storefront guests to submit pending order requests
-- via submit_order_request() while preserving server-side re-pricing and
-- returning a cost-free payload.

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
      raise exception '% has an invalid price right now.', v_menu.name using errcode = '22023';
    end if;

    v_total := v_total + (v_unit_price * v_qty);
    v_cost_total := v_cost_total + (v_unit_cost * v_qty);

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

grant execute on function public.submit_order_request(text, text, timestamptz, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
