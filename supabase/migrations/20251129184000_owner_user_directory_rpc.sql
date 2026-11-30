-- Owner directory: emails from auth.users (not client-readable). Owner-only RPC.

begin;

create or replace function public.owner_list_users()
returns table (
  user_id uuid,
  email text,
  full_name text,
  is_owner boolean,
  branch_labels text,
  role_labels text
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.is_app_owner() then
    raise exception 'not authorized';
  end if;

  return query
  select
    p.id as user_id,
    u.email::text as email,
    p.full_name,
    p.is_owner,
    coalesce(
      string_agg(distinct b.code, ', ' order by b.code)
        filter (where m.id is not null and m.is_active),
      '—'
    ) as branch_labels,
    coalesce(
      string_agg(distinct m.role::text, ', ' order by m.role::text)
        filter (where m.id is not null and m.is_active),
      case when p.is_owner then 'Super Admin' else '—' end
    ) as role_labels
  from public.profiles p
  inner join auth.users u on u.id = p.id
  left join public.branch_memberships m on m.user_id = p.id and m.is_active = true
  left join public.branches b on b.id = m.branch_id
  group by p.id, u.email, p.full_name, p.is_owner
  order by u.email;
end;
$$;

revoke all on function public.owner_list_users() from public;
grant execute on function public.owner_list_users() to authenticated;

commit;

-- Verification (as owner JWT in SQL editor — or call via app):
-- select * from public.owner_list_users();