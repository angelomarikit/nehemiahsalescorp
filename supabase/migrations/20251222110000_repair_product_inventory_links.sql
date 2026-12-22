-- Repair product ↔ inventory links when consumable rows point at missing/inactive items.

begin;

delete from public.product_consumables pc
where not exists (
  select 1
  from public.inventory_items i
  where i.id = pc.inventory_item_id
    and i.is_active
);

insert into public.product_consumables (product_id, inventory_item_id, qty_per_unit)
select p.id, i.id, 1
from public.products p
join public.inventory_items i on i.sku = p.sku and i.is_active
where p.is_active
  and not exists (
    select 1 from public.product_consumables c where c.product_id = p.id
  );

update public.products p
set inventory_item_id = i.id
from public.inventory_items i
where i.sku = p.sku
  and i.is_active
  and p.is_active
  and p.inventory_item_id is distinct from i.id;

commit;