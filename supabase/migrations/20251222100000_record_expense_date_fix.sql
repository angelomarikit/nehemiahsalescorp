-- Fix record_expense when client sends null expense date (branch admin POST).

begin;

create or replace function public.record_expense(
  p_branch_id uuid,
  p_category text,
  p_amount numeric,
  p_expense_date date default current_date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  clean_category text;
begin
  clean_category := nullif(trim(p_category), '');
  if clean_category is null then
    raise exception 'category required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid amount';
  end if;
  if p_branch_id is null then
    raise exception 'branch required';
  end if;
  if not public.is_app_owner()
    and not (p_branch_id in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  insert into public.expenses (branch_id, category, amount, status, expense_date)
  values (
    p_branch_id,
    clean_category,
    p_amount,
    'posted',
    coalesce(p_expense_date, current_date)
  )
  returning id into new_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id)
  values (auth.uid(), p_branch_id, 'record_expense', 'expense', new_id);

  return new_id;
end;
$$;

commit;