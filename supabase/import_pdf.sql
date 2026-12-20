-- Run after schema.sql. One atomic reservation per valid upload before AI work.
begin;
create table if not exists public.pdf_usage (
  manager uuid primary key references auth.users on delete cascade,
  used_on date not null,
  attempts integer not null
);
alter table public.pdf_usage enable row level security;
revoke all on public.pdf_usage from public, anon, authenticated;

create or replace function public.reserve_pdf_import() returns boolean
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'UTC')::date;
begin
  if not public.is_manager() then raise insufficient_privilege; end if;
  insert into public.pdf_usage as u values (auth.uid(), today, 1)
  on conflict (manager) do update set used_on = today,
    attempts = case when u.used_on = today then u.attempts + 1 else 1 end
    where u.used_on < today or (u.used_on = today and u.attempts < 5);
  return found;
end $$;

-- Compare the exact reviewed source, including inherited plans. Serialize
-- creation of missing rows with ordinary editor writes as well as imports.
create or replace function public.append_pdf_days(
  position_key text, expected jsonb, inherited jsonb, builtin jsonb, additions jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare current_plan jsonb; result jsonb;
begin
  if not public.is_manager() then raise insufficient_privilege; end if;
  if position_key is null or position_key = 'default' or position_key !~ '^[a-z]+(-[a-z]+)*$'
    or additions is null or jsonb_typeof(additions) <> 'array'
    or jsonb_array_length(additions) not between 1 and 10 then
    raise exception 'Invalid import';
  end if;
  lock table public.plans in share row exclusive mode;
  select plan into current_plan from public.plans where key = position_key;
  if current_plan is distinct from expected then return null; end if;
  if current_plan is null then
    select plan into current_plan from public.plans where key = 'default';
    if current_plan is distinct from inherited then return null; end if;
    current_plan := coalesce(current_plan, builtin);
  end if;
  if jsonb_typeof(current_plan->'days') is distinct from 'array' then raise exception 'Invalid plan'; end if;
  result := jsonb_set(current_plan, '{days}', (current_plan->'days') || additions);
  insert into public.plans(key, plan) values(position_key, result)
    on conflict (key) do update set plan = excluded.plan, updated_at = now();
  return result;
end $$;
revoke execute on function public.reserve_pdf_import(), public.append_pdf_days(text,jsonb,jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.reserve_pdf_import(), public.append_pdf_days(text,jsonb,jsonb,jsonb,jsonb) to authenticated;
commit;
