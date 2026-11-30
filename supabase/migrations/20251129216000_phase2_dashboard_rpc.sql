-- Owner dashboard aggregate RPC (read-only)

begin;

create or replace function public.owner_dashboard_kpis()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
  gross numeric;
  tx_count bigint;
  expense_total numeric;
begin
  if not public.is_app_owner() then
    raise exception 'not authorized';
  end if;

  select coalesce(sum(total), 0), count(*) into gross, tx_count from public.orders;
  select coalesce(sum(amount), 0) into expense_total from public.expenses where status = 'posted';

  result := jsonb_build_object(
    'gross_sales', gross,
    'order_count', tx_count,
    'expense_total', expense_total,
    'net_sales', greatest(gross - expense_total, 0)
  );
  return result;
end;
$$;

revoke all on function public.owner_dashboard_kpis() from public;
grant execute on function public.owner_dashboard_kpis() to authenticated;

commit;