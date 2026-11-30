-- Link manually created Auth users → profiles + branch_memberships.
-- Safe to re-run (upserts by email).

begin;

-- Bayombong branch admin
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Bayombong Branch Admin', false
from auth.users u
where lower(u.email) = lower('admin.bayombong@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'branch_admin'::public.app_role, '{}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('admin.bayombong@nehemiahsales.com')
  and b.code = 'NVSU-BAYOMBONG'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

-- Bambang branch admin
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Bambang Branch Admin', false
from auth.users u
where lower(u.email) = lower('admin.bambang@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'branch_admin'::public.app_role, '{}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('admin.bambang@nehemiahsales.com')
  and b.code = 'NVSU-BAMBANG'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

-- Bayombong staff
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Bayombong Staff', false
from auth.users u
where lower(u.email) = lower('staff.bayombong@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'staff'::public.app_role,
  '{"pos": true, "jobs": true, "catalog": true}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('staff.bayombong@nehemiahsales.com')
  and b.code = 'NVSU-BAYOMBONG'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

-- Bambang staff
insert into public.profiles (id, full_name, is_owner)
select u.id, 'Bambang Staff', false
from auth.users u
where lower(u.email) = lower('staff.bambang@nehemiahsales.com')
on conflict (id) do update set full_name = excluded.full_name, is_owner = false;

insert into public.branch_memberships (user_id, branch_id, role, permissions, is_active)
select u.id, b.id, 'staff'::public.app_role,
  '{"pos": true, "jobs": true, "catalog": true}'::jsonb, true
from auth.users u
cross join public.branches b
where lower(u.email) = lower('staff.bambang@nehemiahsales.com')
  and b.code = 'NVSU-BAMBANG'
on conflict on constraint branch_memberships_user_branch_unique
do update set role = excluded.role, permissions = excluded.permissions, is_active = true;

commit;

-- Verify:
select u.email, m.role, b.code as branch, m.permissions, m.is_active
from auth.users u
join public.profiles p on p.id = u.id
left join public.branch_memberships m on m.user_id = u.id
left join public.branches b on b.id = m.branch_id
where lower(u.email) like '%@nehemiahsales.com'
order by u.email;