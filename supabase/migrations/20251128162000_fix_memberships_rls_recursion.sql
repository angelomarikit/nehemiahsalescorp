-- Fixes PostgREST 500 on branch_memberships select (RLS infinite recursion).
-- The prior policy referenced branch_memberships inside its own USING clause.

begin;

drop policy if exists memberships_select_self_or_owner on public.branch_memberships;

create policy memberships_select_self_or_owner
on public.branch_memberships
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_app_owner()
);

commit;

-- Branch-admin “see staff in my branch” rules will use a SECURITY DEFINER helper in a later migration.