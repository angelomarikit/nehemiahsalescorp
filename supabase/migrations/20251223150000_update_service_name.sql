-- Rename a service (catalog managers / owner).

begin;

create or replace function public.update_service_name(
  p_service_id uuid,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_name text;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage services';
  end if;
  if p_service_id is null then
    raise exception 'service required';
  end if;
  clean_name := trim(p_name);
  if clean_name = '' then
    raise exception 'service name required';
  end if;

  if exists (
    select 1
    from public.services s
    where s.is_active
      and s.id <> p_service_id
      and lower(trim(s.name)) = lower(clean_name)
  ) then
    raise exception 'service name already in use';
  end if;

  update public.services
  set name = clean_name
  where id = p_service_id and is_active;

  if not found then
    raise exception 'service not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'update_service_name',
    'service',
    p_service_id,
    jsonb_build_object('name', clean_name)
  );
end;
$$;

revoke all on function public.update_service_name(uuid, text) from public;
grant execute on function public.update_service_name(uuid, text) to authenticated;

commit;