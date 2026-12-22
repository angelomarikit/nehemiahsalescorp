-- Branch admins / catalog staff can add sellable products and link stock.

begin;

create or replace function public.upsert_catalog_product(
  p_sku text,
  p_name text,
  p_category_name text default 'School/Office Supplies',
  p_base_price numeric default 0,
  p_unit text default 'pc',
  p_create_inventory boolean default false,
  p_inventory_item_id uuid default null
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
    insert into public.inventory_items (sku, name, category, unit, reorder_level, base_price, is_sellable)
    values (
      clean_sku,
      clean_name,
      coalesce(nullif(trim(p_category_name), ''), 'Supplies'),
      coalesce(nullif(trim(p_unit), ''), 'pc'),
      5,
      greatest(coalesce(p_base_price, 0), 0),
      true
    )
    on conflict (sku) do update
    set name = excluded.name,
        category = excluded.category,
        unit = excluded.unit,
        base_price = excluded.base_price,
        is_sellable = true,
        is_active = true
    returning id into inv_id;
  end if;

  if inv_id is null then
    select i.id into inv_id
    from public.inventory_items i
    where i.sku = clean_sku and i.is_active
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

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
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

revoke all on function public.upsert_catalog_product(text, text, text, numeric, text, boolean, uuid) from public;
grant execute on function public.upsert_catalog_product(text, text, text, numeric, text, boolean, uuid) to authenticated;

commit;