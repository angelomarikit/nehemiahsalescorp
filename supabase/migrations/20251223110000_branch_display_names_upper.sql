-- Canonical campus branch display names.

begin;

update public.branches
set name = 'NVSU BAYOMBONG'
where code = 'NVSU-BAYOMBONG';

update public.branches
set name = 'NVSU BAMBANG'
where code = 'NVSU-BAMBANG';

commit;