-- Delete posted expenses (branch-scoped; owner any branch).

begin;

create or replace function public.delete_expense(p_expense_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  exp_branch uuid;
begin
  if p_expense_id is null then
    raise exception 'expense id required';
  end if;

  select branch_id into exp_branch
  from public.expenses
  where id = p_expense_id;

  if exp_branch is null then
    raise exception 'expense not found';
  end if;

  if not public.is_app_owner()
    and not (exp_branch in (select public.allowed_branch_ids())) then
    raise exception 'branch not allowed';
  end if;

  delete from public.expenses where id = p_expense_id;

  insert into public.audit_log (actor_id, branch_id, action, entity_type, entity_id)
  values (auth.uid(), exp_branch, 'delete_expense', 'expense', p_expense_id);
end;
$$;

revoke all on function public.delete_expense(uuid) from public;
grant execute on function public.delete_expense(uuid) to authenticated;

commit;