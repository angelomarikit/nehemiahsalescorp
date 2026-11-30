-- Remove Phase 2 demo *transactions* only (catalog, branches, stock levels stay).
-- Safe to run after go-live; idempotent by natural keys.

begin;

delete from public.payments
where reference in ('TX-4420', 'TX-4421');

delete from public.orders
where order_number = 'ORD-1001';

delete from public.job_orders
where job_number in ('JO-1041', 'JO-1042');

delete from public.expenses
where category = 'Utilities'
  and amount = 4200
  and expense_date = current_date - 1;

delete from public.cash_sessions
where session_label = 'Nov 28 AM';

delete from public.payroll_runs
where period_start in (date '2026-11-01', date '2026-11-16')
  and total_amount in (138400, 142800);

delete from public.stock_transfers
where ref_code = 'TR-001';

delete from public.audit_log
where action = 'Viewed dashboard'
  and entity_type = 'page'
  and metadata @> '{"pageId":"1.01"}'::jsonb;

commit;