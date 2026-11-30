-- Sell inventory SKUs directly on POS (price + is_sellable)

begin;

alter table public.inventory_items
  add column if not exists base_price numeric(14, 2) not null default 0 check (base_price >= 0),
  add column if not exists is_sellable boolean not null default false;

alter table public.order_lines
  add column if not exists inventory_item_id uuid references public.inventory_items (id) on delete set null;

alter table public.order_lines drop constraint if exists order_lines_line_type_check;

alter table public.order_lines
  add constraint order_lines_line_type_check
  check (line_type in ('product', 'service', 'inventory'));

-- Copy retail price from linked products where inventory has no price yet
update public.inventory_items i
set
  base_price = p.base_price,
  is_sellable = true
from public.products p
where p.inventory_item_id = i.id
  and p.is_active
  and (i.base_price = 0 or i.is_sellable = false);

drop function if exists public.create_inventory_item(text, text, text, text, numeric);

create or replace function public.create_inventory_item(
  p_sku text,
  p_name text,
  p_category text default 'Supplies',
  p_unit text default 'pc',
  p_reorder_level numeric default 5,
  p_base_price numeric default 0,
  p_is_sellable boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  item_id uuid;
  clean_sku text;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage inventory';
  end if;
  clean_sku := upper(trim(p_sku));
  if clean_sku = '' or trim(p_name) = '' then
    raise exception 'sku and name required';
  end if;

  insert into public.inventory_items (sku, name, category, unit, reorder_level, base_price, is_sellable)
  values (
    clean_sku,
    trim(p_name),
    coalesce(nullif(trim(p_category), ''), 'Supplies'),
    coalesce(nullif(trim(p_unit), ''), 'pc'),
    greatest(coalesce(p_reorder_level, 5), 0),
    greatest(coalesce(p_base_price, 0), 0),
    coalesce(p_is_sellable, false)
  )
  on conflict (sku) do update
  set name = excluded.name,
      category = excluded.category,
      unit = excluded.unit,
      reorder_level = excluded.reorder_level,
      base_price = excluded.base_price,
      is_sellable = excluded.is_sellable,
      is_active = true
  returning id into item_id;

  insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
  select b.id, item_id, 0
  from public.branches b
  where b.is_active
  on conflict (branch_id, inventory_item_id) do nothing;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'create_inventory_item',
    'inventory_item',
    item_id,
    jsonb_build_object('sku', clean_sku, 'sellable', coalesce(p_is_sellable, false))
  );

  return item_id;
end;
$$;

revoke all on function public.create_inventory_item(text, text, text, text, numeric, numeric, boolean) from public;
grant execute on function public.create_inventory_item(text, text, text, text, numeric, numeric, boolean) to authenticated;

create or replace function public.update_inventory_pos_settings(
  p_item_id uuid,
  p_base_price numeric,
  p_is_sellable boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage inventory';
  end if;
  if p_item_id is null then
    raise exception 'item required';
  end if;
  if coalesce(p_base_price, -1) < 0 then
    raise exception 'invalid price';
  end if;

  update public.inventory_items
  set
    base_price = coalesce(p_base_price, 0),
    is_sellable = coalesce(p_is_sellable, false)
  where id = p_item_id;

  if not found then
    raise exception 'inventory item not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'update_inventory_pos_settings',
    'inventory_item',
    p_item_id,
    jsonb_build_object('base_price', p_base_price, 'is_sellable', p_is_sellable)
  );
end;
$$;

revoke all on function public.update_inventory_pos_settings(uuid, numeric, boolean) from public;
grant execute on function public.update_inventory_pos_settings(uuid, numeric, boolean) to authenticated;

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
        select inventory_item_id into inv_id from public.products where id = prod_id;
        if inv_id is not null then
          perform public.apply_stock_delta(
            p_branch_id, inv_id, -qty, 'sale_product', ord_num
          );
        end if;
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

revoke all on function public.checkout_order(uuid, numeric, text, text, text, jsonb) from public;
grant execute on function public.checkout_order(uuid, numeric, text, text, text, jsonb) to authenticated;

commit;