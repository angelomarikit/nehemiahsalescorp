-- Allow service_role (provision scripts) to read/write identity tables.

begin;

grant select, insert, update on table public.branches to service_role;
grant select, insert, update on table public.profiles to service_role;
grant select, insert, update on table public.branch_memberships to service_role;

commit;