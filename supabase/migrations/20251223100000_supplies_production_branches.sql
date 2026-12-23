-- Supplies Main and Production Main operational branches.

begin;

insert into public.branches (code, name)
values
  ('NEHEMIAH-SUPPLIES-MAIN', 'Supplies Main'),
  ('NEHEMIAH-PRODUCTION-MAIN', 'Production Main')
on conflict (code) do nothing;

commit;