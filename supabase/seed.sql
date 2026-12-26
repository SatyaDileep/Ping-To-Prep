-- ============================================================================
-- Proof — optional starter menu for a fresh live Supabase project.
-- Run AFTER 0001_init.sql if you want Maya's Bakehouse demo menu to appear in
-- your live storefront. Edit names, prices and costs to match your own bakery.
-- Image paths point to the local /public/images/menu folder shipped with the app.
-- ============================================================================

insert into public.menu_items
  (id, name, description, category, variant_label, selling_price, base_estimated_cost, variants, image_url, is_available, is_archived, sort_order)
values
  (
    '6a0f3c11-0001-4a10-9001-000000000001',
    'Belgian Dark Chocolate Cake',
    'Deep 55% dark chocolate sponge, whipped ganache and a mirror-smooth glaze. Baked fresh the morning of your delivery.',
    'Cakes', '500 g', 850, 340,
    '[{"label":"500 g","selling_price":850,"base_estimated_cost":340},{"label":"1 kg","selling_price":1650,"base_estimated_cost":640}]'::jsonb,
    '/images/menu/chocolate-cake.jpg', true, false, 1
  ),
  (
    '6a0f3c11-0002-4a10-9001-000000000002',
    'Almond Rose Cheesecake',
    'Silky baked cheesecake with toasted almond praline, a whisper of rose water and a buttery biscuit base.',
    'Cakes', '500 g', 950, 410,
    '[{"label":"500 g","selling_price":950,"base_estimated_cost":410},{"label":"1 kg","selling_price":1800,"base_estimated_cost":760}]'::jsonb,
    '/images/menu/cheesecake.jpg', true, false, 2
  ),
  (
    '6a0f3c11-0003-4a10-9001-000000000003',
    'Butter Croissants',
    'Laminated over two days with cultured butter, then baked until the shatter is audible. Flaky, airy, golden.',
    'Bakes', 'Box of 4', 360, 140,
    '[{"label":"Box of 4","selling_price":360,"base_estimated_cost":140},{"label":"Box of 8","selling_price":680,"base_estimated_cost":255}]'::jsonb,
    '/images/menu/croissants.jpg', true, false, 3
  ),
  (
    '6a0f3c11-0004-4a10-9001-000000000004',
    'Sea Salt Brownie Box',
    'Dense, fudgy middles with crackled tops, dark chocolate chunks and a finishing pinch of flaky sea salt.',
    'Bakes', 'Box of 6', 480, 195,
    '[{"label":"Box of 6","selling_price":480,"base_estimated_cost":195},{"label":"Box of 12","selling_price":880,"base_estimated_cost":355}]'::jsonb,
    '/images/menu/brownies.jpg', true, false, 4
  ),
  (
    '6a0f3c11-0005-4a10-9001-000000000005',
    'Vanilla Bean Cupcakes',
    'Madagascar vanilla sponge under a cloud of mascarpone buttercream, finished with a little edible gold.',
    'Bakes', 'Box of 6', 520, 215,
    '[{"label":"Box of 6","selling_price":520,"base_estimated_cost":215},{"label":"Box of 12","selling_price":980,"base_estimated_cost":405}]'::jsonb,
    '/images/menu/cupcakes.jpg', false, false, 5
  ),
  (
    '6a0f3c11-0006-4a10-9001-000000000006',
    'Classic French Macarons',
    'Delicate almond shells with a crisp bite, filled with dark chocolate, pistachio and salted caramel ganache.',
    'Confections', 'Box of 6', 540, 250,
    '[{"label":"Box of 6","selling_price":540,"base_estimated_cost":250},{"label":"Box of 12","selling_price":980,"base_estimated_cost":458}]'::jsonb,
    '/images/menu/macarons.jpg', true, false, 6
  ),
  (
    '6a0f3c11-0007-4a10-9001-000000000007',
    'Masala Chai Loaf',
    'A soft, spiced tea cake steeped with ginger, cardamom and black tea. Perfect with your evening chai.',
    'Breads', '450 g loaf', 320, 112,
    '[{"label":"450 g loaf","selling_price":320,"base_estimated_cost":112}]'::jsonb,
    '/images/menu/chai-loaf.jpg', true, false, 7
  )
on conflict (id) do nothing;

notify pgrst, 'reload schema';
