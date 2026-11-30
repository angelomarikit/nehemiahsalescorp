-- Inventory: optional SKU, always POS-visible stock, branch row edit/remove

begin;

update public.inventory_items set is_sellable = true where is_active = true;

create or replace function public.create_inventory_item(
  p_sku text default null,
  p_name text default null,
  p_category text default 'Supplies',
  p_unit text default 'pc',
  p_reorder_level numeric default 5,
  p_base_price numeric default 0,
  p_is_sellable boolean default true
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
  if trim(coalesce(p_name, '')) = '' then
    raise exception 'item name required';
  end if;

  clean_sku := upper(trim(coalesce(p_sku, '')));
  if clean_sku = '' then
    clean_sku := 'INV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  end if;

  insert into public.inventory_items (sku, name, category, unit, reorder_level, base_price, is_sellable)
  values (
    clean_sku,
    trim(p_name),
    coalesce(nullif(trim(p_category), ''), 'Supplies'),
    coalesce(nullif(trim(p_unit), ''), 'pc'),
    greatest(coalesce(p_reorder_level, 5), 0),
    greatest(coalesce(p_base_price, 0), 0),
    true
  )
  on conflict (sku) do update
  set name = excluded.name,
      category = excluded.category,
      unit = excluded.unit,
      reorder_level = excluded.reorder_level,
      base_price = excluded.base_price,
      is_sellable = true,
      is_active = true
  returning id into item_id;

  insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
  select b.id, item_id, 0
  from public.branches b
  where b.is_active
  on conflict (branch_id, inventory_item_id) do nothing;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'create_inventory_item', 'inventory_item', item_id, jsonb_build_object('sku', clean_sku));

  return item_id;
end;
$$;

revoke all on function public.create_inventory_item(text, text, text, text, numeric, numeric, boolean) from public;
grant execute on function public.create_inventory_item(text, text, text, text, numeric, numeric, boolean) to authenticated;

create or replace function public.update_inventory_branch_row(
  p_branch_id uuid,
  p_inventory_item_id uuid,
  p_qty_on_hand numeric,
  p_unit text,
  p_reorder_level numeric,
  p_base_price numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_qty numeric;
  delta numeric;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage inventory';
  end if;
  if p_branch_id is null or p_inventory_item_id is null then
    raise exception 'branch and item required';
  end if;
  if not public.is_app_owner() and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;
  if coalesce(p_qty_on_hand, -1) < 0 then
    raise exception 'invalid quantity';
  end if;

  update public.inventory_items
  set
    unit = coalesce(nullif(trim(p_unit), ''), unit),
    reorder_level = greatest(coalesce(p_reorder_level, reorder_level), 0),
    base_price = greatest(coalesce(p_base_price, base_price), 0),
    is_sellable = true
  where id = p_inventory_item_id and is_active = true;

  if not found then
    raise exception 'inventory item not found';
  end if;

  insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
  values (p_branch_id, p_inventory_item_id, 0)
  on conflict (branch_id, inventory_item_id) do nothing;

  select bs.qty_on_hand into current_qty
  from public.branch_stock bs
  where bs.branch_id = p_branch_id and bs.inventory_item_id = p_inventory_item_id
  for update;

  current_qty := coalesce(current_qty, 0);
  delta := p_qty_on_hand - current_qty;

  if delta <> 0 then
    perform public.apply_stock_delta(p_branch_id, p_inventory_item_id, delta, 'adjustment', 'manual-edit');
  end if;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    p_branch_id,
    'update_inventory_branch_row',
    'inventory_item',
    p_inventory_item_id,
    jsonb_build_object('qty_on_hand', p_qty_on_hand, 'unit', p_unit, 'reorder_level', p_reorder_level)
  );
end;
$$;

revoke all on function public.update_inventory_branch_row(uuid, uuid, numeric, text, numeric, numeric) from public;
grant execute on function public.update_inventory_branch_row(uuid, uuid, numeric, text, numeric, numeric) to authenticated;

create or replace function public.deactivate_inventory_item(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage inventory';
  end if;
  update public.inventory_items
  set is_active = false, is_sellable = false
  where id = p_item_id;
  if not found then
    raise exception 'inventory item not found';
  end if;
  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), 'deactivate_inventory_item', 'inventory_item', p_item_id);
end;
$$;

revoke all on function public.deactivate_inventory_item(uuid) from public;
grant execute on function public.deactivate_inventory_item(uuid) to authenticated;

commit;