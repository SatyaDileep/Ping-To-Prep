-- ============================================================================
-- Uma's Bakehub — Production Seed Script (Menu, Stock, Initial Expenses)
-- Safe to run multiple times (uses deterministic UUIDs + ON CONFLICT DO NOTHING).
-- Run this in Supabase Dashboard → SQL Editor → New query.
-- ============================================================================

-- 1. Fixed Menu Items (6 bakes with prices, costs, variants, and images)
insert into public.menu_items (
  id, name, description, category, variant_label,
  selling_price, base_estimated_cost, variants,
  is_available, is_archived, image_url, sort_order
)
values
  (
    '6a0f3c11-0001-4a10-9001-000000000001',
    'Egg Blondie',
    'Buttery blondie with white chocolate chunks, chewy centre and crackle top. Assorted flavours — Biscoff, Nutella & Pista — at extra cost.',
    'Blondies',
    '500 g',
    320,
    120,
    '[{"label":"500 g","selling_price":320,"base_estimated_cost":120}]'::jsonb,
    true,
    false,
    '/images/menu/egg-blondie.png',
    1
  ),
  (
    '6a0f3c11-0002-4a10-9001-000000000002',
    'Eggless Blondie',
    'Egg-free version of our buttery blondie — same chewy centre, same crackle top. Assorted flavours at extra cost.',
    'Blondies',
    '500 g',
    299,
    115,
    '[{"label":"500 g","selling_price":299,"base_estimated_cost":115}]'::jsonb,
    true,
    false,
    '/images/menu/eggless-blondie.png',
    2
  ),
  (
    '6a0f3c11-0003-4a10-9001-000000000003',
    'Egg Cakey Brownie',
    'Light, cakey chocolate brownie with a soft crumb — perfect with chai. Assorted flavours at extra cost.',
    'Brownies',
    '500 g',
    380,
    140,
    '[{"label":"500 g","selling_price":380,"base_estimated_cost":140}]'::jsonb,
    true,
    false,
    '/images/menu/egg-cakey-brownie.png',
    3
  ),
  (
    '6a0f3c11-0004-4a10-9001-000000000004',
    'Eggless Cakey Brownie',
    'Egg-free cakey brownie — soft crumb, deep cocoa flavour. Assorted flavours at extra cost.',
    'Brownies',
    '500 g',
    350,
    130,
    '[{"label":"500 g","selling_price":350,"base_estimated_cost":130}]'::jsonb,
    false,
    false,
    '/images/menu/eggless-cakey-brownie.png',
    4
  ),
  (
    '6a0f3c11-0005-4a10-9001-000000000005',
    'Eggless Fudgy Brownie',
    'Dense, fudgy and deeply chocolate — the eggless one everyone reorders. Assorted flavours at extra cost.',
    'Brownies',
    '500 g',
    380,
    140,
    '[{"label":"500 g","selling_price":380,"base_estimated_cost":140}]'::jsonb,
    true,
    false,
    '/images/menu/eggless-fudgy-brownie.png',
    5
  ),
  (
    '6a0f3c11-0006-4a10-9001-000000000006',
    'Egg-Based Fudgy Brownie',
    'The original fudgy brownie — dense, glossy and rich. Assorted flavours at extra cost.',
    'Brownies',
    '500 g',
    399,
    145,
    '[{"label":"500 g","selling_price":399,"base_estimated_cost":145}]'::jsonb,
    true,
    false,
    '/images/menu/egg-fudgy-brownie.png',
    6
  )
on conflict (id) do nothing;

-- 2. Initial Stock (all In Stock at 2 kg / ready bulk packs)
insert into public.ingredients (id, name, quantity_text, status, last_cost)
values
  ('7b0f3c11-0001-4a10-9001-000000000001', 'Dark chocolate compound', '2 kg', 'in_stock', 900),
  ('7b0f3c11-0002-4a10-9001-000000000002', 'All-purpose flour', '2 kg', 'in_stock', 120),
  ('7b0f3c11-0003-4a10-9001-000000000003', 'Unsalted cultured butter', '2 kg', 'in_stock', 1120),
  ('7b0f3c11-0004-4a10-9001-000000000004', 'Whipping cream', '2 L', 'in_stock', 420),
  ('7b0f3c11-0005-4a10-9001-000000000005', 'Cream cheese', '2 kg', 'in_stock', 1240),
  ('7b0f3c11-0006-4a10-9001-000000000006', 'Farm eggs', '2 trays', 'in_stock', 420),
  ('7b0f3c11-0007-4a10-9001-000000000007', 'Cake & brownie boxes', '2 packs', 'in_stock', 350),
  ('7b0f3c11-0008-4a10-9001-000000000008', 'Almond flour', '2 kg', 'in_stock', 1920),
  ('7b0f3c11-0009-4a10-9001-000000000009', 'Dutch cocoa powder', '2 kg', 'in_stock', 1280),
  ('7b0f3c11-0010-4a10-9001-000000000010', 'Vanilla bean paste', '200 ml', 'in_stock', 680)
on conflict (id) do nothing;

-- 3. Initial Procurement Expenses (no orders / zero profit yet)
insert into public.expenses (id, title, category, amount, expense_date, ingredient_id, notes)
values
  ('8c0f3c11-0001-4a10-9001-000000000001', 'Dark chocolate compound — 2 kg', 'ingredients', 900, current_date, '7b0f3c11-0001-4a10-9001-000000000001', 'Initial stock purchase, ready for orders.'),
  ('8c0f3c11-0002-4a10-9001-000000000002', 'All-purpose flour — 2 kg', 'ingredients', 120, current_date, '7b0f3c11-0002-4a10-9001-000000000002', 'Initial stock purchase.'),
  ('8c0f3c11-0003-4a10-9001-000000000003', 'Unsalted cultured butter — 2 kg', 'ingredients', 1120, current_date, '7b0f3c11-0003-4a10-9001-000000000003', 'Initial stock purchase.'),
  ('8c0f3c11-0004-4a10-9001-000000000004', 'Dutch cocoa powder — 2 kg', 'ingredients', 1280, current_date, '7b0f3c11-0009-4a10-9001-000000000009', 'Initial stock purchase.'),
  ('8c0f3c11-0005-4a10-9001-000000000005', 'Almond flour — 2 kg', 'ingredients', 1920, current_date, '7b0f3c11-0008-4a10-9001-000000000008', 'Initial stock purchase.'),
  ('8c0f3c11-0006-4a10-9001-000000000006', 'Cream cheese — 2 kg & whipping cream — 2 L', 'ingredients', 1660, current_date, '7b0f3c11-0005-4a10-9001-000000000005', 'Initial chilled stock.'),
  ('8c0f3c11-0007-4a10-9001-000000000007', 'Farm eggs — 2 trays & vanilla paste', 'ingredients', 1100, current_date, '7b0f3c11-0006-4a10-9001-000000000006', 'Initial baking prep stock.'),
  ('8c0f3c11-0008-4a10-9001-000000000008', 'Cake & brownie boxes — 2 packs', 'packaging', 350, current_date, '7b0f3c11-0007-4a10-9001-000000000007', 'Ready for packing first orders.')
on conflict (id) do nothing;
