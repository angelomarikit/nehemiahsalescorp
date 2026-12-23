-- Nehemiah identity foundation (Phase 0.2)
-- Review before applying. Not applied automatically.

begin;

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('owner', 'branch_admin', 'staff');
  end if;
end$$;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  is_owner boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branch_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete restrict,
  role public.app_role not null,
  permissions jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint branch_memberships_user_branch_unique unique (user_id, branch_id),
  constraint branch_memberships_owner_role_check check (
    role <> 'owner' or is_active = false
  )
);

create index if not exists branch_memberships_user_id_idx on public.branch_memberships (user_id);
create index if not exists branch_memberships_branch_id_idx on public.branch_memberships (branch_id);

insert into public.branches (code, name)
values
  ('NVSU-BAYOMBONG', 'NVSU BAYOMBONG'),
  ('NVSU-BAMBANG', 'NVSU BAMBANG')
on conflict (code) do nothing;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists branches_set_updated_at on public.branches;
create trigger branches_set_updated_at
before update on public.branches
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists branch_memberships_set_updated_at on public.branch_memberships;
create trigger branch_memberships_set_updated_at
before update on public.branch_memberships
for each row execute function public.set_updated_at();

create or replace function public.is_app_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_owner from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke all on function public.is_app_owner() from public;
grant execute on function public.is_app_owner() to authenticated;

create or replace function public.allowed_branch_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select b.id
  from public.branches b
  where public.is_app_owner() and b.is_active = true
  union
  select m.branch_id
  from public.branch_memberships m
  where m.user_id = auth.uid() and m.is_active = true;
$$;

revoke all on function public.allowed_branch_ids() from public;
grant execute on function public.allowed_branch_ids() to authenticated;

alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.branch_memberships enable row level security;

drop policy if exists branches_select_authenticated on public.branches;
create policy branches_select_authenticated
on public.branches
for select
to authenticated
using (is_active = true);

drop policy if exists profiles_select_self_or_owner on public.profiles;
create policy profiles_select_self_or_owner
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_app_owner());

drop policy if exists profiles_update_self_non_owner_flag on public.profiles;
create policy profiles_update_self_non_owner_flag
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (
  id = auth.uid()
  and is_owner = (select p.is_owner from public.profiles p where p.id = auth.uid())
);

drop policy if exists memberships_select_self_or_owner on public.branch_memberships;
create policy memberships_select_self_or_owner
on public.branch_memberships
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_app_owner()
);

-- Inserts/updates for profiles and memberships are reserved for trusted bootstrap / future RPCs.
-- No insert/update policies for authenticated clients on memberships in this migration.

commit;

-- Verification (run after apply):
-- select code, name from public.branches order by code;
-- select tablename, rowsecurity from pg_tables where schemaname = 'public';