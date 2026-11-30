-- Branch admins and staff (catalog permission) can link products ↔ inventory and service recipes.

begin;

create or replace function public.can_manage_catalog()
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
        and m.role = 'branch_admin'::public.app_role
    )
    or exists (
      select 1
      from public.branch_memberships m
      where m.user_id = auth.uid()
        and m.is_active
        and m.role = 'staff'::public.app_role
        and coalesce((m.permissions->>'catalog')::boolean, false)
    );
$$;

revoke all on function public.can_manage_catalog() from public;
grant execute on function public.can_manage_catalog() to authenticated;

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

create or replace function public.sync_product_inventory_by_sku()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  if not public.can_manage_catalog() then
    raise exception 'not authorized to manage catalog links';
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
  if not public.can_manage_catalog() then
    raise exception 'not authorized to manage catalog links';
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

commit;