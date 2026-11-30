-- Phase 2: orders, payments, job orders

begin;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  order_number text not null,
  status text not null default 'completed',
  customer_name text,
  subtotal numeric(14, 2) not null default 0,
  discount numeric(14, 2) not null default 0,
  total numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique (branch_id, order_number)
);

create table if not exists public.order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  line_type text not null check (line_type in ('product', 'service')),
  product_id uuid references public.products (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  description text not null,
  quantity numeric(14, 3) not null default 1,
  unit_price numeric(14, 2) not null,
  line_total numeric(14, 2) not null
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  order_id uuid references public.orders (id) on delete set null,
  channel text not null,
  amount numeric(14, 2) not null check (amount >= 0),
  reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.job_orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  job_number text not null,
  customer_name text,
  production_status text not null default 'pending',
  payment_status text not null default 'unpaid',
  due_date date,
  created_at timestamptz not null default now(),
  unique (branch_id, job_number)
);

create index if not exists orders_branch_created_idx on public.orders (branch_id, created_at desc);
create index if not exists payments_branch_created_idx on public.payments (branch_id, created_at desc);
create index if not exists job_orders_branch_idx on public.job_orders (branch_id, due_date);

commit;