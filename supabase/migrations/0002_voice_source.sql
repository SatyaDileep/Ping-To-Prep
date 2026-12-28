-- Extend orders.order_source check constraint to include 'voice'
alter table public.orders
  drop constraint if exists orders_order_source_check;

alter table public.orders
  add constraint orders_order_source_check
  check (order_source in ('voice', 'whatsapp_ocr', 'manual', 'web_request'));
