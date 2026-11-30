-- Phase 2: inventory balances + movements + transfers

begin;

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text not null default 'General',
  unit text not null default 'pc',
  reorder_level numeric(14, 3) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.branch_stock (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  inventory_item_id uuid not null references public.inventory_items (id) on delete restrict,
  qty_on_hand numeric(14, 3) not null default 0 check (qty_on_hand >= 0),
  unique (branch_id, inventory_item_id)
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  inventory_item_id uuid not null references public.inventory_items (id) on delete restrict,
  movement_type text not null,
  qty_delta numeric(14, 3) not null,
  reference text,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null
);

create table if not exists public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  ref_code text not null unique,
  from_branch_id uuid not null references public.branches (id) on delete restrict,
  to_branch_id uuid not null references public.branches (id) on delete restrict,
  status text not null default 'in_transit',
  created_at timestamptz not null default now()
);

create index if not exists branch_stock_branch_idx on public.branch_stock (branch_id);
create index if not exists stock_movements_branch_idx on public.stock_movements (branch_id, created_at desc);

commit;