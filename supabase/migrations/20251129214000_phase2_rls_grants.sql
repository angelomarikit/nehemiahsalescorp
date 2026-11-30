-- Phase 2 RLS + grants (read via client; writes via RPC later)

begin;

alter table public.product_categories enable row level security;
alter table public.service_categories enable row level security;
alter table public.products enable row level security;
alter table public.services enable row level security;
alter table public.inventory_items enable row level security;
alter table public.branch_stock enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_transfers enable row level security;
alter table public.orders enable row level security;
alter table public.order_lines enable row level security;
alter table public.payments enable row level security;
alter table public.job_orders enable row level security;
alter table public.expenses enable row level security;
alter table public.cash_sessions enable row level security;
alter table public.attendance_events enable row level security;
alter table public.payroll_runs enable row level security;
alter table public.audit_log enable row level security;

-- Catalog: readable by any authenticated user (no cost fields beyond base_price)
create policy product_categories_select on public.product_categories for select to authenticated using (true);
create policy service_categories_select on public.service_categories for select to authenticated using (true);
create policy products_select on public.products for select to authenticated using (is_active = true);
create policy services_select on public.services for select to authenticated using (is_active = true);

-- Branch-scoped tables
create policy branch_stock_select on public.branch_stock for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy inventory_items_select on public.inventory_items for select to authenticated using (is_active = true);

create policy stock_movements_select on public.stock_movements for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy stock_transfers_select on public.stock_transfers for select to authenticated
  using (
    public.is_app_owner()
    or from_branch_id in (select public.allowed_branch_ids())
    or to_branch_id in (select public.allowed_branch_ids())
  );

create policy orders_select on public.orders for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy order_lines_select on public.order_lines for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (public.is_app_owner() or o.branch_id in (select public.allowed_branch_ids()))
    )
  );

create policy payments_select on public.payments for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy job_orders_select on public.job_orders for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy expenses_select on public.expenses for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy cash_sessions_select on public.cash_sessions for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy attendance_select on public.attendance_events for select to authenticated
  using (
    public.is_app_owner()
    or user_id = auth.uid()
    or branch_id in (select public.allowed_branch_ids())
  );

create policy payroll_select on public.payroll_runs for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

create policy audit_select on public.audit_log for select to authenticated
  using (public.is_app_owner());

grant select on table public.product_categories to authenticated;
grant select on table public.service_categories to authenticated;
grant select on table public.products to authenticated;
grant select on table public.services to authenticated;
grant select on table public.inventory_items to authenticated;
grant select on table public.branch_stock to authenticated;
grant select on table public.stock_movements to authenticated;
grant select on table public.stock_transfers to authenticated;
grant select on table public.orders to authenticated;
grant select on table public.order_lines to authenticated;
grant select on table public.payments to authenticated;
grant select on table public.job_orders to authenticated;
grant select on table public.expenses to authenticated;
grant select on table public.cash_sessions to authenticated;
grant select on table public.attendance_events to authenticated;
grant select on table public.payroll_runs to authenticated;
grant select on table public.audit_log to authenticated;

commit;