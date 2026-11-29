-- Fit Team Onboarding: database + security rules (Supabase / Postgres)
-- Run this whole file once in Supabase: SQL Editor -> New query -> paste -> Run.

-- ── Tables ──────────────────────────────────────────────────────────────────
create table public.members (            -- set by managers only
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'employee' check (role in ('employee','manager')),
  position text,
  hire_date date,
  created_at timestamptz not null default now()
);
create table public.profiles (           -- edited by the person themself
  id uuid primary key references auth.users(id) on delete cascade,
  name text, email text, phone text
);
create table public.plans (              -- onboarding content, one row per position + "default"
  key text primary key,
  plan jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  done jsonb not null default '{}', quiz jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table public.notes (              -- private to the author
  user_id uuid primary key references auth.users(id) on delete cascade,
  notes jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- ── Helper: is the signed-in user a manager? ────────────────────────────────
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid() and role = 'manager');
$$;

-- ── When a user is created, give them an employee record and a profile ──────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (id) values (new.id);
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Row Level Security: the actual security. Everything is locked by default ─
alter table public.members  enable row level security;
alter table public.profiles enable row level security;
alter table public.plans    enable row level security;
alter table public.progress enable row level security;
alter table public.notes    enable row level security;

-- members: you can see your own row; managers see all; ONLY managers can change them
create policy members_read   on public.members for select to authenticated using (id = auth.uid() or public.is_manager());
create policy members_update on public.members for update to authenticated using (public.is_manager()) with check (public.is_manager());

-- profiles: edit your own; managers can read everyone's
create policy profiles_read   on public.profiles for select to authenticated using (id = auth.uid() or public.is_manager());
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- plans: any signed-in user can read; only managers can create, edit or delete
create policy plans_read   on public.plans for select to authenticated using (true);
create policy plans_write  on public.plans for insert to authenticated with check (public.is_manager());
create policy plans_update on public.plans for update to authenticated using (public.is_manager()) with check (public.is_manager());
create policy plans_delete on public.plans for delete to authenticated using (public.is_manager());

-- progress: write your own; managers can read everyone's
create policy progress_read   on public.progress for select to authenticated using (user_id = auth.uid() or public.is_manager());
create policy progress_insert on public.progress for insert to authenticated with check (user_id = auth.uid());
create policy progress_update on public.progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- notes: only the author can read or write (managers cannot see them)
create policy notes_read   on public.notes for select to authenticated using (user_id = auth.uid());
create policy notes_insert on public.notes for insert to authenticated with check (user_id = auth.uid());
create policy notes_update on public.notes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── OPTIONAL: only allow company email addresses (edit the domain, then run) ─
-- create or replace function public.restrict_signup_domain() returns trigger
-- language plpgsql as $$ begin
--   if new.email not ilike '%@yourcompany.com' then raise exception 'Email domain not allowed'; end if;
--   return new; end $$;
-- create trigger restrict_domain before insert on auth.users
--   for each row execute function public.restrict_signup_domain();

-- ── After creating your own account, make yourself the first manager ────────
-- update public.members set role = 'manager'
--   where id = (select id from auth.users where email = 'you@yourcompany.com');
