-- Phase 2: finance, workforce, audit

begin;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  category text not null,
  amount numeric(14, 2) not null check (amount >= 0),
  status text not null default 'posted',
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.cash_sessions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete restrict,
  session_label text not null,
  expected_cash numeric(14, 2) not null default 0,
  actual_cash numeric(14, 2),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.attendance_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete restrict,
  event_type text not null check (event_type in ('in', 'out')),
  at timestamptz not null default now()
);

create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.branches (id) on delete set null,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft',
  total_amount numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  branch_id uuid references public.branches (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists expenses_branch_date_idx on public.expenses (branch_id, expense_date desc);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);

commit;