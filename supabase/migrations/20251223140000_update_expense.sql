-- Edit posted expenses (branch-scoped; owner any branch).

begin;

create or replace function public.update_expense(
  p_expense_id uuid,
  p_category text,
  p_amount numeric,
  p_expense_date date default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  exp_branch uuid;
  clean_category text;
begin
  if p_expense_id is null then
    raise exception 'expense id required';
  end if;
  clean_category := nullif(trim(p_category), '');
  if clean_category is null then
    raise exception 'category required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid amount';
  end if;

  select branch_id into exp_branch from public.expenses where id = p_expense_id;
  if exp_branch is null then
    raise exception 'expense not found';
  end if;
  if not public.is_app_owner()
    and not (exp_branch in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  update public.expenses
  set
    category = clean_category,
    amount = p_amount,
    expense_date = coalesce(p_expense_date, expense_date)
  where id = p_expense_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    exp_branch,
    'update_expense',
    'expense',
    p_expense_id,
    jsonb_build_object('category', clean_category, 'amount', p_amount)
  );
end;
$$;

revoke all on function public.update_expense(uuid, text, numeric, date) from public;
grant execute on function public.update_expense(uuid, text, numeric, date) to authenticated;

commit;