-- Inventory consumption: POS checkout lines + job completion; service recipes (BOM).

begin;

alter table public.products
  add column if not exists inventory_item_id uuid references public.inventory_items (id) on delete set null;

update public.products p
set inventory_item_id = i.id
from public.inventory_items i
where i.sku = p.sku
  and p.inventory_item_id is null;

create table if not exists public.service_consumables (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items (id) on delete restrict,
  qty_per_unit numeric(14, 4) not null check (qty_per_unit > 0),
  unique (service_id, inventory_item_id)
);

create index if not exists service_consumables_service_idx on public.service_consumables (service_id);

alter table public.job_orders
  add column if not exists service_id uuid references public.services (id) on delete set null,
  add column if not exists service_qty numeric(14, 3) not null default 1 check (service_qty > 0),
  add column if not exists materials_consumed_at timestamptz;

alter table public.stock_movements enable row level security;
drop policy if exists stock_movements_select on public.stock_movements;
create policy stock_movements_select on public.stock_movements for select to authenticated
  using (public.is_app_owner() or branch_id in (select public.allowed_branch_ids()));

alter table public.service_consumables enable row level security;
create policy service_consumables_select on public.service_consumables for select to authenticated using (true);
grant select on table public.service_consumables to authenticated;

-- Per-line inventory delta (negative qty_delta = consumption). Internal: called from RPCs only.
create or replace function public.apply_stock_delta(
  p_branch_id uuid,
  p_inventory_item_id uuid,
  p_qty_delta numeric,
  p_movement_type text,
  p_reference text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  on_hand numeric;
begin
  if p_qty_delta = 0 then
    return;
  end if;

  insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
  values (p_branch_id, p_inventory_item_id, 0)
  on conflict (branch_id, inventory_item_id) do nothing;

  select bs.qty_on_hand into on_hand
  from public.branch_stock bs
  where bs.branch_id = p_branch_id and bs.inventory_item_id = p_inventory_item_id
  for update;

  if on_hand is null then
    raise exception 'stock row missing';
  end if;

  if on_hand + p_qty_delta < 0 then
    raise exception 'insufficient stock';
  end if;

  update public.branch_stock
  set qty_on_hand = qty_on_hand + p_qty_delta
  where branch_id = p_branch_id and inventory_item_id = p_inventory_item_id;

  insert into public.stock_movements (branch_id, inventory_item_id, movement_type, qty_delta, reference, created_by)
  values (p_branch_id, p_inventory_item_id, p_movement_type, p_qty_delta, p_reference, auth.uid());
end;
$$;

revoke all on function public.apply_stock_delta(uuid, uuid, numeric, text, text) from public;

create or replace function public.consume_for_service(
  p_branch_id uuid,
  p_service_id uuid,
  p_multiplier numeric,
  p_reference text,
  p_movement_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if p_service_id is null then
    return;
  end if;
  if p_multiplier is null or p_multiplier <= 0 then
    raise exception 'invalid quantity';
  end if;

  for r in
    select sc.inventory_item_id, sc.qty_per_unit * p_multiplier as need_qty
    from public.service_consumables sc
    where sc.service_id = p_service_id
  loop
    perform public.apply_stock_delta(
      p_branch_id,
      r.inventory_item_id,
      -r.need_qty,
      p_movement_type,
      p_reference
    );
  end loop;
end;
$$;

revoke all on function public.consume_for_service(uuid, uuid, numeric, text, text) from public;

drop function if exists public.checkout_order(uuid, numeric, text, text, text);

create or replace function public.checkout_order(
  p_branch_id uuid,
  p_total numeric,
  p_channel text,
  p_idempotency_key text,
  p_customer_name text default null,
  p_lines jsonb default '[]'::jsonb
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
  line jsonb;
  line_type text;
  prod_id uuid;
  svc_id uuid;
  qty numeric;
  unit_px numeric;
  line_tot numeric;
  computed numeric := 0;
  inv_id uuid;
  desc_txt text;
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

  if jsonb_typeof(p_lines) = 'array' then
    for line in select * from jsonb_array_elements(p_lines)
    loop
      qty := coalesce((line->>'quantity')::numeric, 0);
      unit_px := coalesce((line->>'unit_price')::numeric, 0);
      computed := computed + qty * unit_px;
    end loop;
    if abs(computed - p_total) > 0.02 then
      raise exception 'cart total mismatch';
    end if;
  end if;

  ord_num := 'ORD-' || to_char(now(), 'YYMMDD-HH24MISS');
  insert into public.orders (branch_id, order_number, status, customer_name, subtotal, total)
  values (p_branch_id, ord_num, 'completed', p_customer_name, p_total, p_total)
  returning id into ord_id;

  if jsonb_typeof(p_lines) = 'array' then
    for line in select * from jsonb_array_elements(p_lines)
    loop
      line_type := line->>'line_type';
      qty := coalesce((line->>'quantity')::numeric, 1);
      unit_px := coalesce((line->>'unit_price')::numeric, 0);
      line_tot := qty * unit_px;
      desc_txt := coalesce(line->>'description', line_type);
      prod_id := nullif(line->>'product_id', '')::uuid;
      svc_id := nullif(line->>'service_id', '')::uuid;

      insert into public.order_lines (
        order_id, line_type, product_id, service_id, description, quantity, unit_price, line_total
      )
      values (ord_id, line_type, prod_id, svc_id, desc_txt, qty, unit_px, line_tot);

      if line_type = 'product' and prod_id is not null then
        select inventory_item_id into inv_id from public.products where id = prod_id;
        if inv_id is not null then
          perform public.apply_stock_delta(
            p_branch_id, inv_id, -qty, 'sale_product', ord_num
          );
        end if;
      elsif line_type = 'service' and svc_id is not null then
        perform public.consume_for_service(p_branch_id, svc_id, qty, ord_num, 'sale_service');
      end if;
    end loop;
  end if;

  insert into public.payments (branch_id, order_id, channel, amount, reference)
  values (p_branch_id, ord_id, p_channel, p_total, p_idempotency_key)
  returning id into pay_id;

  insert into public.idempotency_keys (key, resource_type, resource_id)
  values (p_idempotency_key, 'payment', pay_id);

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(), p_branch_id, 'checkout', 'payment', pay_id,
    jsonb_build_object('order_id', ord_id, 'line_count', jsonb_array_length(coalesce(p_lines, '[]'::jsonb)))
  );

  return pay_id;
end;
$$;

revoke all on function public.checkout_order(uuid, numeric, text, text, text, jsonb) from public;
grant execute on function public.checkout_order(uuid, numeric, text, text, text, jsonb) to authenticated;

create or replace function public.create_job_order(
  p_branch_id uuid,
  p_service_id uuid,
  p_customer_name text default null,
  p_service_qty numeric default 1,
  p_due_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  job_id uuid;
  job_num text;
begin
  if p_branch_id is null then
    raise exception 'branch required';
  end if;
  if p_service_id is null then
    raise exception 'service required for material tracking';
  end if;
  if p_service_qty is null or p_service_qty <= 0 then
    raise exception 'invalid quantity';
  end if;
  if not public.is_app_owner() and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  job_num := 'JO-' || to_char(now(), 'YYMMDD-HH24MISS');
  insert into public.job_orders (
    branch_id, job_number, customer_name, production_status, payment_status,
    due_date, service_id, service_qty
  )
  values (
    p_branch_id, job_num, p_customer_name, 'in_production', 'unpaid',
    p_due_date, p_service_id, p_service_qty
  )
  returning id into job_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_branch_id, 'create_job', 'job_order', job_id, jsonb_build_object('job_number', job_num));

  return job_id;
end;
$$;

revoke all on function public.create_job_order(uuid, uuid, text, numeric, date) from public;
grant execute on function public.create_job_order(uuid, uuid, text, numeric, date) to authenticated;

create or replace function public.complete_job_order(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  j record;
begin
  if p_job_id is null then
    raise exception 'job required';
  end if;

  select * into j
  from public.job_orders
  where id = p_job_id
  for update;

  if not found then
    raise exception 'job not found';
  end if;

  if not public.is_app_owner() and not (j.branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  if j.production_status in ('completed', 'cancelled') then
    raise exception 'job already closed';
  end if;

  if j.materials_consumed_at is null and j.service_id is not null then
    perform public.consume_for_service(
      j.branch_id, j.service_id, j.service_qty, j.job_number, 'job_complete'
    );
    update public.job_orders set materials_consumed_at = now() where id = p_job_id;
  end if;

  update public.job_orders
  set production_status = 'completed'
  where id = p_job_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), j.branch_id, 'complete_job', 'job_order', p_job_id, jsonb_build_object('job_number', j.job_number));
end;
$$;

revoke all on function public.complete_job_order(uuid) from public;
grant execute on function public.complete_job_order(uuid) to authenticated;

create or replace function public.replace_service_consumables(
  p_service_id uuid,
  p_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  inv_id uuid;
  qty numeric;
begin
  if not public.is_app_owner() then
    raise exception 'owner only';
  end if;
  if p_service_id is null then
    raise exception 'service required';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'items must be array';
  end if;

  delete from public.service_consumables where service_id = p_service_id;

  for item in select * from jsonb_array_elements(p_items)
  loop
    inv_id := nullif(item->>'inventory_item_id', '')::uuid;
    qty := coalesce((item->>'qty_per_unit')::numeric, 0);
    if inv_id is null or qty <= 0 then
      raise exception 'invalid consumable row';
    end if;
    insert into public.service_consumables (service_id, inventory_item_id, qty_per_unit)
    values (p_service_id, inv_id, qty);
  end loop;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'replace_service_consumables', 'service', p_service_id, p_items);
end;
$$;

revoke all on function public.replace_service_consumables(uuid, jsonb) from public;
grant execute on function public.replace_service_consumables(uuid, jsonb) to authenticated;

-- Demo recipes (idempotent)
insert into public.service_consumables (service_id, inventory_item_id, qty_per_unit)
select s.id, i.id, 0.05
from public.services s
cross join public.inventory_items i
where s.name = 'Photo printing' and i.sku = 'PHP-A4-GL'
  and not exists (
    select 1 from public.service_consumables c
    where c.service_id = s.id and c.inventory_item_id = i.id
  );

insert into public.service_consumables (service_id, inventory_item_id, qty_per_unit)
select s.id, i.id, 1
from public.services s
cross join public.inventory_items i
where s.name = 'PVC ID' and i.sku = 'LAM-A4'
  and not exists (
    select 1 from public.service_consumables c
    where c.service_id = s.id and c.inventory_item_id = i.id
  );

commit;