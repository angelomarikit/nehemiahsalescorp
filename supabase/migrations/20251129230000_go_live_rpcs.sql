-- Go-live: branch summary, transactional writes, provisioning

begin;

-- Idempotency for checkout
create table if not exists public.idempotency_keys (
  key text primary key,
  created_at timestamptz not null default now(),
  resource_type text not null,
  resource_id uuid
);

create or replace function public.owner_branch_summary()
returns table (
  branch_id uuid,
  branch_code text,
  branch_name text,
  gross_sales numeric,
  payment_total numeric,
  expense_total numeric,
  low_stock_count bigint,
  open_jobs bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.id,
    b.code,
    b.name,
    coalesce((select sum(o.total) from public.orders o where o.branch_id = b.id), 0),
    coalesce((select sum(p.amount) from public.payments p where p.branch_id = b.id), 0),
    coalesce((select sum(e.amount) from public.expenses e where e.branch_id = b.id and e.status = 'posted'), 0),
    coalesce((
      select count(*)::bigint
      from public.branch_stock bs
      join public.inventory_items i on i.id = bs.inventory_item_id
      where bs.branch_id = b.id and bs.qty_on_hand <= i.reorder_level
    ), 0),
    coalesce((
      select count(*)::bigint
      from public.job_orders j
      where j.branch_id = b.id and j.production_status not in ('completed', 'cancelled')
    ), 0)
  from public.branches b
  where b.is_active = true
  order by b.code;
$$;

revoke all on function public.owner_branch_summary() from public;
grant execute on function public.owner_branch_summary() to authenticated;

create or replace function public.record_expense(
  p_branch_id uuid,
  p_category text,
  p_amount numeric,
  p_expense_date date default current_date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if p_amount is null or p_amount < 0 then
    raise exception 'invalid amount';
  end if;
  if not public.is_app_owner()
    and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  insert into public.expenses (branch_id, category, amount, status, expense_date)
  values (p_branch_id, p_category, p_amount, 'posted', p_expense_date)
  returning id into new_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id)
  values (auth.uid(), p_branch_id, 'record_expense', 'expense', new_id);

  return new_id;
end;
$$;

revoke all on function public.record_expense(uuid, text, numeric, date) from public;
grant execute on function public.record_expense(uuid, text, numeric, date) to authenticated;

create or replace function public.checkout_order(
  p_branch_id uuid,
  p_total numeric,
  p_channel text,
  p_idempotency_key text,
  p_customer_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  pay_id uuid;
  ord_id uuid;
  ord_num text;
begin
  if p_total is null or p_total <= 0 then
    raise exception 'invalid total';
  end if;
  if length(trim(p_idempotency_key)) < 8 then
    raise exception 'idempotency key required';
  end if;
  if p_branch_id is null then
    raise exception 'branch required';
  end if;
  if not public.is_app_owner() and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  if exists (select 1 from public.idempotency_keys k where k.key = p_idempotency_key) then
    select resource_id into pay_id from public.idempotency_keys where key = p_idempotency_key;
    return pay_id;
  end if;

  ord_num := 'ORD-' || to_char(now(), 'YYMMDD-HH24MISS');
  insert into public.orders (branch_id, order_number, status, customer_name, subtotal, total)
  values (p_branch_id, ord_num, 'completed', p_customer_name, p_total, p_total)
  returning id into ord_id;

  insert into public.payments (branch_id, order_id, channel, amount, reference)
  values (p_branch_id, ord_id, p_channel, p_total, p_idempotency_key)
  returning id into pay_id;

  insert into public.idempotency_keys (key, resource_type, resource_id)
  values (p_idempotency_key, 'payment', pay_id);

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_branch_id, 'checkout', 'payment', pay_id, jsonb_build_object('order_id', ord_id));

  return pay_id;
end;
$$;

revoke all on function public.checkout_order(uuid, numeric, text, text, text) from public;
grant execute on function public.checkout_order(uuid, numeric, text, text, text) to authenticated;

create or replace function public.complete_stock_transfer(p_ref_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_owner() and not exists (
    select 1 from public.branch_memberships m
    where m.user_id = auth.uid() and m.role = 'branch_admin' and m.is_active
  ) then
    raise exception 'not authorized';
  end if;

  update public.stock_transfers
  set status = 'received'
  where ref_code = p_ref_code and status = 'in_transit';

  if not found then
    raise exception 'transfer not found or already completed';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, metadata)
  values (auth.uid(), 'complete_transfer', 'stock_transfer', jsonb_build_object('ref', p_ref_code));
end;
$$;

revoke all on function public.complete_stock_transfer(text) from public;
grant execute on function public.complete_stock_transfer(text) to authenticated;

create or replace function public.post_payroll_run(p_run_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_owner() then
    raise exception 'owner approval required';
  end if;

  update public.payroll_runs
  set status = 'posted'
  where id = p_run_id and status in ('draft', 'pending_approval');

  if not found then
    raise exception 'payroll run not found or already posted';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), 'post_payroll', 'payroll_run', p_run_id);
end;
$$;

revoke all on function public.post_payroll_run(uuid) from public;
grant execute on function public.post_payroll_run(uuid) to authenticated;

create or replace function public.owner_assign_membership(
  p_user_id uuid,
  p_branch_id uuid,
  p_role public.app_role,
  p_permissions jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  mid uuid;
begin
  if not public.is_app_owner() then
    raise exception 'not authorized';
  end if;
  if p_role = 'owner'::public.app_role then
    raise exception 'cannot assign owner role via membership';
  end if;

  insert into public.profiles (id) values (p_user_id)
  on conflict (id) do nothing;

  insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
  values (p_user_id, p_branch_id, p_role, coalesce(p_permissions, '{}'::jsonb), true)
  on conflict on constraint branch_memberships_user_branch_unique
  do update set role = excluded.role, permissions = excluded.permissions, is_active = true
  returning id into mid;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_branch_id, 'assign_membership', 'branch_membership', mid,
    jsonb_build_object('user_id', p_user_id, 'role', p_role::text));

  return mid;
end;
$$;

revoke all on function public.owner_assign_membership(uuid, uuid, public.app_role, jsonb) from public;
grant execute on function public.owner_assign_membership(uuid, uuid, public.app_role, jsonb) to authenticated;

grant select, insert on public.idempotency_keys to authenticated;

alter table public.idempotency_keys enable row level security;
create policy idempotency_select on public.idempotency_keys for select to authenticated using (true);
create policy idempotency_insert on public.idempotency_keys for insert to authenticated with check (true);

grant insert on public.orders to authenticated;
grant insert on public.payments to authenticated;
grant insert on public.expenses to authenticated;
create policy expenses_insert_scoped on public.expenses for insert to authenticated
  with check (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

commit;