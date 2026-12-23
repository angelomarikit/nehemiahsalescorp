-- Branch-owned inventory SKUs: create/link stock for one branch only (no fan-out).

begin;

alter table public.inventory_items
  add column if not exists branch_id uuid references public.branches (id) on delete set null;

create index if not exists inventory_items_branch_idx on public.inventory_items (branch_id);

drop policy if exists inventory_items_select on public.inventory_items;

create policy inventory_items_select on public.inventory_items
  for select to authenticated
  using (
    public.is_app_owner()
    or branch_id is null
    or branch_id in (select public.allowed_branch_ids())
  );

-- Replace create_inventory_item (add required branch; single branch_stock row).
drop function if exists public.create_inventory_item(text, text, text, text, numeric, numeric, boolean);

create or replace function public.create_inventory_item(
  p_branch_id uuid,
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
  if p_branch_id is null then
    raise exception 'branch required';
  end if;
  if not public.is_app_owner()
    and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;
  if trim(coalesce(p_name, '')) = '' then
    raise exception 'item name required';
  end if;

  clean_sku := upper(trim(coalesce(p_sku, '')));
  if clean_sku = '' then
    clean_sku := 'INV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  end if;

  insert into public.inventory_items (
    sku, name, category, unit, reorder_level, base_price, is_sellable, branch_id
  )
  values (
    clean_sku,
    trim(p_name),
    coalesce(nullif(trim(p_category), ''), 'Supplies'),
    coalesce(nullif(trim(p_unit), ''), 'pc'),
    greatest(coalesce(p_reorder_level, 5), 0),
    greatest(coalesce(p_base_price, 0), 0),
    coalesce(p_is_sellable, true),
    p_branch_id
  )
  on conflict (sku) do update
  set
    name = excluded.name,
    category = excluded.category,
    unit = excluded.unit,
    reorder_level = excluded.reorder_level,
    base_price = excluded.base_price,
    is_sellable = true,
    is_active = true,
    branch_id = coalesce(public.inventory_items.branch_id, excluded.branch_id)
  returning id into item_id;

  insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
  values (p_branch_id, item_id, 0)
  on conflict (branch_id, inventory_item_id) do nothing;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    p_branch_id,
    'create_inventory_item',
    'inventory_item',
    item_id,
    jsonb_build_object('sku', clean_sku)
  );

  return item_id;
end;
$$;

revoke all on function public.create_inventory_item(uuid, text, text, text, text, numeric, numeric, boolean) from public;
grant execute on function public.create_inventory_item(uuid, text, text, text, text, numeric, numeric, boolean) to authenticated;

-- Replace upsert_catalog_product (branch when creating inventory).
drop function if exists public.upsert_catalog_product(text, text, text, numeric, text, boolean, uuid);

create or replace function public.upsert_catalog_product(
  p_sku text,
  p_name text,
  p_category_name text default 'School/Office Supplies',
  p_base_price numeric default 0,
  p_unit text default 'pc',
  p_create_inventory boolean default false,
  p_inventory_item_id uuid default null,
  p_branch_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  cat_id uuid;
  prod_id uuid;
  inv_id uuid;
  clean_sku text;
  clean_name text;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage products';
  end if;

  clean_sku := upper(trim(coalesce(p_sku, '')));
  clean_name := trim(coalesce(p_name, ''));
  if clean_sku = '' or clean_name = '' then
    raise exception 'sku and name required';
  end if;

  select id into cat_id
  from public.product_categories
  where name = coalesce(nullif(trim(p_category_name), ''), 'School/Office Supplies')
  limit 1;

  if cat_id is null then
    insert into public.product_categories (name, sort_order)
    values (trim(p_category_name), 99)
    on conflict (name) do nothing
    returning id into cat_id;
    if cat_id is null then
      select id into cat_id from public.product_categories where name = trim(p_category_name);
    end if;
  end if;

  select id into prod_id from public.products where sku = clean_sku limit 1;

  if prod_id is null then
    insert into public.products (sku, name, category_id, base_price, unit)
    values (
      clean_sku,
      clean_name,
      cat_id,
      greatest(coalesce(p_base_price, 0), 0),
      coalesce(nullif(trim(p_unit), ''), 'pc')
    )
    returning id into prod_id;
  else
    update public.products
    set name = clean_name,
        category_id = cat_id,
        base_price = greatest(coalesce(p_base_price, base_price), 0),
        unit = coalesce(nullif(trim(p_unit), ''), unit),
        is_active = true
    where id = prod_id;
  end if;

  inv_id := p_inventory_item_id;

  if inv_id is null and p_create_inventory then
    if p_branch_id is null then
      raise exception 'branch required when creating inventory';
    end if;
    if not public.is_app_owner()
      and not (p_branch_id in (select public.allowed_branch_ids())) then
      raise exception 'branch not allowed';
    end if;

    insert into public.inventory_items (
      sku, name, category, unit, reorder_level, base_price, is_sellable, branch_id
    )
    values (
      clean_sku,
      clean_name,
      coalesce(nullif(trim(p_category_name), ''), 'Supplies'),
      coalesce(nullif(trim(p_unit), ''), 'pc'),
      5,
      greatest(coalesce(p_base_price, 0), 0),
      true,
      p_branch_id
    )
    on conflict (sku) do update
    set
      name = excluded.name,
      category = excluded.category,
      unit = excluded.unit,
      base_price = excluded.base_price,
      is_sellable = true,
      is_active = true,
      branch_id = coalesce(public.inventory_items.branch_id, excluded.branch_id)
    returning id into inv_id;

    insert into public.branch_stock (branch_id, inventory_item_id, qty_on_hand)
    values (p_branch_id, inv_id, 0)
    on conflict (branch_id, inventory_item_id) do nothing;
  end if;

  if inv_id is null then
    select i.id into inv_id
    from public.inventory_items i
    where i.sku = clean_sku
      and i.is_active
      and (
        i.branch_id is null
        or p_branch_id is null
        or i.branch_id = p_branch_id
      )
    limit 1;
  end if;

  if inv_id is not null then
    perform public.replace_product_consumables(
      prod_id,
      jsonb_build_array(
        jsonb_build_object('inventory_item_id', inv_id, 'qty_per_unit', 1)
      )
    );
    update public.products set inventory_item_id = inv_id where id = prod_id;
  end if;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    p_branch_id,
    'upsert_catalog_product',
    'product',
    prod_id,
    jsonb_build_object(
      'sku', clean_sku,
      'name', clean_name,
      'linked_inventory', inv_id is not null
    )
  );

  return prod_id;
end;
$$;

revoke all on function public.upsert_catalog_product(text, text, text, numeric, text, boolean, uuid, uuid) from public;
grant execute on function public.upsert_catalog_product(text, text, text, numeric, text, boolean, uuid, uuid) to authenticated;

commit;