-- ============================================================================
-- Uma's Bakehub — Production Money / Expenses Reset (Clean Slate)
-- Run in Supabase Dashboard → SQL Editor → New query.
-- Leaves your menu_items and ingredients completely untouched.
-- ============================================================================

-- 1. Wipe all old expenses so Money tab starts completely clean (₹0 spent)
delete from public.expenses;

-- 2. (Optional) Uncomment the line below ONLY if you also want to clear sample orders:
-- delete from public.orders;
