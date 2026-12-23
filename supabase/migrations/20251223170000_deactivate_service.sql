-- Remove a service from the live catalog (soft delete).

begin;

create or replace function public.deactivate_service(p_service_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  svc_name text;
begin
  if not public.can_write_catalog() then
    raise exception 'not authorized to manage services';
  end if;
  if p_service_id is null then
    raise exception 'service required';
  end if;

  update public.services
  set is_active = false
  where id = p_service_id and is_active
  returning name into svc_name;

  if svc_name is null then
    raise exception 'service not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'deactivate_service',
    'service',
    p_service_id,
    jsonb_build_object('name', svc_name)
  );
end;
$$;

revoke all on function public.deactivate_service(uuid) from public;
grant execute on function public.deactivate_service(uuid) to authenticated;

commit;