-- Product BOM (multiple inventory per product), service price updates, checkout deduction.

begin;

create table if not exists public.product_consumables (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items (id) on delete restrict,
  qty_per_unit numeric(14, 4) not null check (qty_per_unit > 0),
  unique (product_id, inventory_item_id)
);

create index if not exists product_consumables_product_idx on public.product_consumables (product_id);

alter table public.product_consumables enable row level security;
drop policy if exists product_consumables_select on public.product_consumables;
create policy product_consumables_select on public.product_consumables
  for select to authenticated using (true);
grant select on table public.product_consumables to authenticated;

insert into public.product_consumables (product_id, inventory_item_id, qty_per_unit)
select p.id, p.inventory_item_id, 1
from public.products p
where p.inventory_item_id is not null
  and not exists (
    select 1 from public.product_consumables c where c.product_id = p.id
  );

create or replace function public.can_edit_service_price()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_app_owner()
    or exists (
      select 1
      from public.branch_memberships m
      where m.user_id = auth.uid()
        and m.is_active
        and m.role in ('branch_admin'::public.app_role, 'staff'::public.app_role)
    );
$$;

revoke all on function public.can_edit_service_price() from public;
grant execute on function public.can_edit_service_price() to authenticated;

create or replace function public.update_service_price(
  p_service_id uuid,
  p_base_price numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_edit_service_price() then
    raise exception 'not authorized to change service price';
  end if;
  if p_service_id is null then
    raise exception 'service required';
  end if;
  if p_base_price is null or p_base_price < 0 then
    raise exception 'invalid price';
  end if;

  update public.services
  set base_price = p_base_price
  where id = p_service_id and is_active;

  if not found then
    raise exception 'service not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'update_service_price',
    'service',
    p_service_id,
    jsonb_build_object('base_price', p_base_price)
  );
end;
$$;

revoke all on function public.update_service_price(uuid, numeric) from public;
grant execute on function public.update_service_price(uuid, numeric) to authenticated;

create or replace function public.consume_for_product(
  p_branch_id uuid,
  p_product_id uuid,
  p_multiplier numeric,
  p_reference text,
  p_movement_type text default 'sale_product'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  did_consume boolean := false;
  inv_id uuid;
begin
  if p_product_id is null then
    return;
  end if;
  if p_multiplier is null or p_multiplier <= 0 then
    raise exception 'invalid quantity';
  end if;

  for r in
    select pc.inventory_item_id, pc.qty_per_unit * p_multiplier as need_qty
    from public.product_consumables pc
    where pc.product_id = p_product_id
  loop
    did_consume := true;
    perform public.apply_stock_delta(
      p_branch_id,
      r.inventory_item_id,
      -r.need_qty,
      p_movement_type,
      p_reference
    );
  end loop;

  if not did_consume then
    select inventory_item_id into inv_id from public.products where id = p_product_id;
    if inv_id is not null then
      perform public.apply_stock_delta(
        p_branch_id, inv_id, -p_multiplier, p_movement_type, p_reference
      );
    end if;
  end if;
end;
$$;

revoke all on function public.consume_for_product(uuid, uuid, numeric, text, text) from public;
grant execute on function public.consume_for_product(uuid, uuid, numeric, text, text) to authenticated;

create or replace function public.replace_product_consumables(
  p_product_id uuid,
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
  first_inv uuid;
begin
  if not public.can_manage_catalog() then
    raise exception 'not authorized to manage catalog links';
  end if;
  if p_product_id is null then
    raise exception 'product required';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'items must be array';
  end if;

  delete from public.product_consumables where product_id = p_product_id;

  for item in select * from jsonb_array_elements(p_items)
  loop
    inv_id := nullif(item->>'inventory_item_id', '')::uuid;
    qty := coalesce((item->>'qty_per_unit')::numeric, 0);
    if inv_id is null or qty <= 0 then
      raise exception 'invalid consumable row';
    end if;
  insert into public.product_consumables (product_id, inventory_item_id, qty_per_unit)
  values (p_product_id, inv_id, qty);
    if first_inv is null then
      first_inv := inv_id;
    end if;
  end loop;

  update public.products
  set inventory_item_id = first_inv
  where id = p_product_id;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'replace_product_consumables', 'product', p_product_id, p_items);
end;
$$;

revoke all on function public.replace_product_consumables(uuid, jsonb) from public;
grant execute on function public.replace_product_consumables(uuid, jsonb) to authenticated;

create or replace function public.link_product_inventory(
  p_product_id uuid,
  p_inventory_item_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_catalog() then
    raise exception 'not authorized to manage catalog links';
  end if;
  if p_product_id is null or p_inventory_item_id is null then
    raise exception 'product and inventory item required';
  end if;

  perform public.replace_product_consumables(
    p_product_id,
    jsonb_build_array(
      jsonb_build_object(
        'inventory_item_id', p_inventory_item_id,
        'qty_per_unit', 1
      )
    )
  );
end;
$$;

create or replace function public.sync_product_inventory_by_sku()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer := 0;
  r record;
begin
  if not public.can_manage_catalog() then
    raise exception 'not authorized to manage catalog links';
  end if;

  for r in
    select p.id as product_id, i.id as inventory_item_id
    from public.products p
    join public.inventory_items i on i.sku = p.sku
    where p.inventory_item_id is distinct from i.id
       or not exists (select 1 from public.product_consumables c where c.product_id = p.id)
  loop
    perform public.replace_product_consumables(
      r.product_id,
      jsonb_build_array(
        jsonb_build_object('inventory_item_id', r.inventory_item_id, 'qty_per_unit', 1)
      )
    );
    updated_count := updated_count + 1;
  end loop;

  return updated_count;
end;
$$;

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
  inv_line_id uuid;
  qty numeric;
  unit_px numeric;
  line_tot numeric;
  computed numeric := 0;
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
      inv_line_id := nullif(line->>'inventory_item_id', '')::uuid;

      insert into public.order_lines (
        order_id,
        line_type,
        product_id,
        service_id,
        inventory_item_id,
        description,
        quantity,
        unit_price,
        line_total
      )
      values (ord_id, line_type, prod_id, svc_id, inv_line_id, desc_txt, qty, unit_px, line_tot);

      if line_type = 'product' and prod_id is not null then
        perform public.consume_for_product(p_branch_id, prod_id, qty, ord_num, 'sale_product');
      elsif line_type = 'service' and svc_id is not null then
        perform public.consume_for_service(p_branch_id, svc_id, qty, ord_num, 'sale_service');
      elsif line_type = 'inventory' and inv_line_id is not null then
        perform public.apply_stock_delta(
          p_branch_id, inv_line_id, -qty, 'sale_inventory', ord_num
        );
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

commit;