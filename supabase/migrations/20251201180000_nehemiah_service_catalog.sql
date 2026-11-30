-- Nehemiah offered services, expense categories, catalog write RPCs

begin;

insert into public.service_categories (name, color, sort_order)
values
  ('Photo & Document', '#c9a227', 1),
  ('Identification', '#059669', 2),
  ('Personalized printing', '#7c3aed', 3),
  ('Large format & print', '#ea580c', 4)
on conflict (name) do nothing;

insert into public.services (name, category_id, price_method, base_price)
select v.name, c.id, v.price_method, v.base_price
from (
  values
    ('Rush Picture', 'Photo & Document', 'per job', 0),
    ('Photo Printing', 'Photo & Document', 'per page', 15),
    ('Lamination', 'Photo & Document', 'per piece', 25),
    ('Ref Magnet', 'Photo & Document', 'per piece', 120),
    ('Book Binding', 'Photo & Document', 'per job', 80),
    ('Mugs Printing', 'Personalized printing', 'per piece', 250),
    ('PVC ID Making', 'Identification', 'per piece', 140),
    ('Custom ID Lace Making', 'Identification', 'per piece', 45),
    ('Custom Umbrella Printing', 'Personalized printing', 'per piece', 450),
    ('Personalized Cap Printing', 'Personalized printing', 'per piece', 180),
    ('Personalized Tote & Ballpen Printing', 'Personalized printing', 'per set', 220),
    ('Temporary Place Printing Services', 'Personalized printing', 'per job', 0),
    ('Full Sublimation', 'Large format & print', 'per piece', 350),
    ('DTF Printing', 'Large format & print', 'per piece', 280),
    ('Sticker Print', 'Large format & print', 'per sheet', 45),
    ('Tarpaulin', 'Large format & print', 'per sqft', 35),
    ('Panaflex Making & Installation', 'Large format & print', 'per job', 0)
) as v(name, category_name, price_method, base_price)
join public.service_categories c on c.name = v.category_name
where not exists (select 1 from public.services s where lower(trim(s.name)) = lower(trim(v.name)));

create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  is_active boolean not null default true
);

insert into public.expense_categories (name, sort_order)
values
  ('Utilities', 1),
  ('Supplies', 2),
  ('Rent', 3),
  ('Salaries', 4),
  ('Marketing', 5),
  ('Repairs & maintenance', 6),
  ('Transportation', 7),
  ('Miscellaneous', 8)
on conflict (name) do nothing;

alter table public.expense_categories enable row level security;
create policy expense_categories_select on public.expense_categories for select to authenticated using (is_active = true);
grant select on table public.expense_categories to authenticated;

create or replace function public.can_write_catalog()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_app_owner() or public.can_manage_catalog();
$$;

revoke all on function public.can_write_catalog() from public;
grant execute on function public.can_write_catalog() to authenticated;

create or replace function public.upsert_catalog_service(
  p_name text,
  p_category_name text default 'Photo & Document',
  p_price_method text default 'flat',
  p_base_price numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  cat_id uuid;
  svc_id uuid;
  clean_name text;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage services';
  end if;
  clean_name := trim(p_name);
  if clean_name = '' then
    raise exception 'service name required';
  end if;

  select id into cat_id
  from public.service_categories
  where name = coalesce(nullif(trim(p_category_name), ''), 'Photo & Document')
  limit 1;

  if cat_id is null then
    insert into public.service_categories (name, sort_order)
    values (trim(p_category_name), 99)
  on conflict (name) do nothing
    returning id into cat_id;
    if cat_id is null then
      select id into cat_id from public.service_categories where name = trim(p_category_name);
    end if;
  end if;

  select id into svc_id from public.services where lower(trim(name)) = lower(clean_name) limit 1;

  if svc_id is null then
    insert into public.services (name, category_id, price_method, base_price)
    values (clean_name, cat_id, coalesce(nullif(trim(p_price_method), ''), 'flat'), coalesce(p_base_price, 0))
    returning id into svc_id;
  else
    update public.services
    set category_id = cat_id,
        price_method = coalesce(nullif(trim(p_price_method), ''), price_method),
        base_price = coalesce(p_base_price, base_price),
        is_active = true
    where id = svc_id;
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'upsert_catalog_service',
    'service',
    svc_id,
    jsonb_build_object('name', clean_name, 'category', p_category_name)
  );

  return svc_id;
end;
$$;

revoke all on function public.upsert_catalog_service(text, text, text, numeric) from public;
grant execute on function public.upsert_catalog_service(text, text, text, numeric) to authenticated;

create or replace function public.create_inventory_item(
  p_sku text,
  p_name text,
  p_category text default 'Supplies',
  p_unit text default 'pc',
  p_reorder_level numeric default 5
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

  insert into public.inventory_items (sku, name, category, unit, reorder_level)
  values (clean_sku, trim(p_name), coalesce(nullif(trim(p_category), ''), 'Supplies'), coalesce(nullif(trim(p_unit), ''), 'pc'), greatest(coalesce(p_reorder_level, 5), 0))
  on conflict (sku) do update
  set name = excluded.name,
      category = excluded.category,
      unit = excluded.unit,
      reorder_level = excluded.reorder_level,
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

revoke all on function public.create_inventory_item(text, text, text, text, numeric) from public;
grant execute on function public.create_inventory_item(text, text, text, text, numeric) to authenticated;

commit;