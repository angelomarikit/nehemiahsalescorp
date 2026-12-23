-- Link Supplies Main + Production Main Auth users (create users in Dashboard first, or use provision script).
-- Replace emails below if you use custom addresses.

begin;

-- Supplies Main branch admin
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Supplies Main Branch Admin', false
from auth.users u
where lower(u.email) = lower('supplies.main@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'branch_admin'::public.app_role, '{"adminNav":"supplies"}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('supplies.main@nehemiahsales.com')
  and b.code = 'NEHEMIAH-SUPPLIES-MAIN'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

-- Production Main branch admin
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Production Main Branch Admin', false
from auth.users u
where lower(u.email) = lower('production.main@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'branch_admin'::public.app_role, '{"adminNav":"production"}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('production.main@nehemiahsales.com')
  and b.code = 'NEHEMIAH-PRODUCTION-MAIN'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

commit;