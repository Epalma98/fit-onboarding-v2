-- Run only on an isolated test database after both SQL scripts.
-- Supply one existing employee UUID through the psql variable employee_id.
begin;
select set_config('request.jwt.claim.sub', :'employee_id', true);
set local role authenticated;
do $$
begin
  if public.is_manager() then raise exception 'Expected an employee'; end if;
  begin
    perform public.append_pdf_days('test-position',null,null,'{"days":[]}','[{"id":"b"}]');
    raise exception 'Employee appended';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
update public.members set role = 'manager' where id = auth.uid();
delete from public.plans where key in ('test-position','default');
set local role authenticated;
do $$
declare
  base jsonb := '{"days":[{"id":"a"}]}';
  additions jsonb := '[{"id":"b"}]';
  saved jsonb;
begin
  saved := public.append_pdf_days('test-position',null,null,base,additions);
  if saved is distinct from '{"days":[{"id":"a"},{"id":"b"}]}'::jsonb then raise exception 'Append mismatch'; end if;
  if public.append_pdf_days('test-position',null,null,base,additions) is not null then raise exception 'Duplicate accepted'; end if;
  if public.append_pdf_days('test-position',base,null,base,additions) is not null then raise exception 'Stale write'; end if;
  delete from public.plans where key = 'test-position';
  insert into public.plans(key,plan) values ('default',base);
  if public.append_pdf_days('test-position',null,null,base,additions) is not null then raise exception 'Stale fallback'; end if;
end $$;
rollback;
