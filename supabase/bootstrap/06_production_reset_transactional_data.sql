-- Production data reset: remove operational/transaction history only.
-- KEEPS: auth.users, profiles, branch_memberships, branches, catalog,
--        inventory_items, branch_stock (on-hand), service_consumables, product links.

begin;

delete from public.idempotency_keys;
delete from public.stock_movements;
delete from public.order_lines;
delete from public.payments;
delete from public.orders;
delete from public.expenses;
delete from public.job_orders;
delete from public.cash_sessions;
delete from public.payroll_runs;
delete from public.stock_transfers;
delete from public.attendance_events;
delete from public.audit_log;

commit;

-- Quick counts (should be 0 for transactional tables):
select 'orders' as tbl, count(*)::bigint as n from public.orders
union all select 'payments', count(*) from public.payments
union all select 'stock_movements', count(*) from public.stock_movements
union all select 'job_orders', count(*) from public.job_orders
union all select 'profiles', count(*) from public.profiles
union all select 'branch_memberships', count(*) from public.branch_memberships
order by 1;