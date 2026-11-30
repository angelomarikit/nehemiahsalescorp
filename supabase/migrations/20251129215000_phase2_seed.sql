-- Phase 2 demo seed (idempotent inserts by natural keys)

begin;

insert into public.product_categories (name, sort_order)
values ('School/Office Supplies', 1), ('Photo supplies', 2)
on conflict (name) do nothing;

insert into public.service_categories (name, color, sort_order)
values
  ('Photo & Document', '#2563eb', 1),
  ('Identification', '#059669', 2),
  ('Large Format', '#ea580c', 3)
on conflict (name) do nothing;

insert into public.products (sku, name, category_id, base_price, unit)
select 'PPR-A4-80', 'Bond paper A4', c.id, 320, 'ream'
from public.product_categories c where c.name = 'School/Office Supplies'
on conflict (sku) do nothing;

insert into public.products (sku, name, category_id, base_price, unit)
select 'PEN-BP-12', 'Ballpen set', c.id, 120, 'set'
from public.product_categories c where c.name = 'School/Office Supplies'
on conflict (sku) do nothing;

insert into public.services (name, category_id, price_method, base_price)
select 'Photo printing', c.id, 'per page', 15
from public.service_categories c
where c.name = 'Photo & Document'
  and not exists (select 1 from public.services s where s.name = 'Photo printing');

insert into public.services (name, category_id, price_method, base_price)
select 'PVC ID', c.id, 'per piece', 140
from public.service_categories c
where c.name = 'Identification'
  and not exists (select 1 from public.services s where s.name = 'PVC ID');

insert into public.inventory_items (sku, name, category, unit, reorder_level)
values
  ('PPR-A4-80', 'Bond paper A4', 'Paper', 'ream', 10),
  ('LAM-A4', 'Lamination pouch A4', 'Supplies', 'pack', 5),
  ('PHP-A4-GL', 'Photo paper gloss A4', 'Photo', 'pack', 6)
on conflict (sku) do nothing;

insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
select b.id, i.id,
  case when b.code = 'NVSU-BAYOMBONG' and i.sku = 'PPR-A4-80' then 42
       when b.code = 'NVSU-BAMBANG' and i.sku = 'PPR-A4-80' then 18
       when b.code = 'NVSU-BAYOMBONG' and i.sku = 'LAM-A4' then 4
       else 6 end
from public.branches b
cross join public.inventory_items i
where i.sku in ('PPR-A4-80', 'LAM-A4', 'PHP-A4-GL')
on conflict (branch_id, inventory_item_id) do update set qty_on_hand = excluded.qty_on_hand;

insert into public.stock_transfers (ref_code, from_branch_id, to_branch_id, status)
select 'TR-001', bf.id, bt.id, 'in_transit'
from public.branches bf, public.branches bt
where bf.code = 'NVSU-BAYOMBONG' and bt.code = 'NVSU-BAMBANG'
on conflict (ref_code) do nothing;

insert into public.job_orders (branch_id, job_number, customer_name, production_status, payment_status, due_date)
select b.id, 'JO-1042', 'Walk-in customer', 'in_production', 'partial', current_date + 1
from public.branches b where b.code = 'NVSU-BAYOMBONG'
on conflict (branch_id, job_number) do nothing;

insert into public.job_orders (branch_id, job_number, customer_name, production_status, payment_status, due_date)
select b.id, 'JO-1041', 'Walk-in customer', 'pending', 'deposit', current_date + 3
from public.branches b where b.code = 'NVSU-BAMBANG'
on conflict (branch_id, job_number) do nothing;

insert into public.expenses (branch_id, category, amount, status, expense_date)
select b.id, 'Utilities', 4200, 'posted', current_date - 1
from public.branches b where b.code = 'NVSU-BAYOMBONG';

insert into public.cash_sessions (branch_id, session_label, expected_cash, actual_cash)
select b.id, 'Nov 28 AM', 12400, 12380
from public.branches b where b.code = 'NVSU-BAYOMBONG'
limit 1;

insert into public.payroll_runs (branch_id, period_start, period_end, status, total_amount)
values
  (null, date '2026-11-16', date '2026-11-30', 'pending_approval', 142800),
  (null, date '2026-11-01', date '2026-11-15', 'posted', 138400);

insert into public.audit_log (actor_id, branch_id, action, entity_type, metadata)
select p.id, null, 'Viewed dashboard', 'page', '{"pageId":"1.01"}'::jsonb
from public.profiles p where p.is_owner = true limit 1;

insert into public.orders (branch_id, order_number, status, customer_name, subtotal, total)
select b.id, 'ORD-1001', 'completed', 'Walk-in', 1570, 1570
from public.branches b where b.code = 'NVSU-BAYOMBONG'
  and not exists (select 1 from public.orders o where o.order_number = 'ORD-1001');

insert into public.payments (branch_id, order_id, channel, amount, reference)
select b.id, o.id, 'Cash', 450, 'TX-4421'
from public.branches b
join public.orders o on o.branch_id = b.id and o.order_number = 'ORD-1001'
where b.code = 'NVSU-BAYOMBONG'
  and not exists (select 1 from public.payments p where p.reference = 'TX-4421');

insert into public.payments (branch_id, channel, amount, reference)
select b.id, 'GCash', 1200, 'TX-4420'
from public.branches b where b.code = 'NVSU-BAMBANG'
  and not exists (select 1 from public.payments p where p.reference = 'TX-4420');

commit;