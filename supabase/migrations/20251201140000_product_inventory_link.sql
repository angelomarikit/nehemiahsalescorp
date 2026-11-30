-- Wire sellable products to inventory rows (POS stock deduction).

begin;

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
  if not public.is_app_owner() then
    raise exception 'owner only';
  end if;
  if p_product_id is null or p_inventory_item_id is null then
    raise exception 'product and inventory item required';
  end if;

  update public.products
  set inventory_item_id = p_inventory_item_id
  where id = p_product_id;

  if not found then
    raise exception 'product not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'link_product_inventory',
    'product',
    p_product_id,
    jsonb_build_object('inventory_item_id', p_inventory_item_id)
  );
end;
$$;

revoke all on function public.link_product_inventory(uuid, uuid) from public;
grant execute on function public.link_product_inventory(uuid, uuid) to authenticated;

create or replace function public.sync_product_inventory_by_sku()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  if not public.is_app_owner() then
    raise exception 'owner only';
  end if;

  update public.products p
  set inventory_item_id = i.id
  from public.inventory_items i
  where i.sku = p.sku
    and p.inventory_item_id is distinct from i.id;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

revoke all on function public.sync_product_inventory_by_sku() from public;
grant execute on function public.sync_product_inventory_by_sku() to authenticated;

commit;