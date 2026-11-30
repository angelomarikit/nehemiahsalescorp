-- Apply after 20251128160000_identity_foundation.sql
-- Fixes "permission denied for table branches" for authenticated sessions.

begin;

grant usage on schema public to postgres, anon, authenticated, service_role;

grant select on table public.branches to authenticated;
grant select, update on table public.profiles to authenticated;
grant select on table public.branch_memberships to authenticated;

commit;

-- Verify (SQL editor, as any role with access):
-- select grantee, privilege_type from information_schema.role_table_grants
-- where table_schema = 'public' and table_name = 'branches';