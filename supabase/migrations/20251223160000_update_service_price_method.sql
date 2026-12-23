-- Change how a service price is labeled at POS (per piece, flat, per job, etc.)

begin;

create or replace function public.update_service_price_method(
  p_service_id uuid,
  p_price_method text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_method text;
begin
  if not public.can_edit_service_price() then
    raise exception 'not authorized to change service price';
  end if;
  if p_service_id is null then
    raise exception 'service required';
  end if;
  clean_method := trim(p_price_method);
  if clean_method = '' then
    raise exception 'price method required';
  end if;
  if length(clean_method) > 64 then
    raise exception 'price method too long';
  end if;

  update public.services
  set price_method = clean_method
  where id = p_service_id and is_active;

  if not found then
    raise exception 'service not found';
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'update_service_price_method',
    'service',
    p_service_id,
    jsonb_build_object('price_method', clean_method)
  );
end;
$$;

revoke all on function public.update_service_price_method(uuid, text) from public;
grant execute on function public.update_service_price_method(uuid, text) to authenticated;

commit;