-- Super Admin — all branches (via profiles.is_owner; no branch_memberships required).
-- User UUID from Supabase Authentication.

insert into public.profiles (id, full_name, is_owner)
values ('f683c83f-b954-4fdc-947a-6e9aabc0a6a5', 'Super Admin', true)
on conflict (id) do update
  set is_owner = excluded.is_owner,
      full_name = excluded.full_name;