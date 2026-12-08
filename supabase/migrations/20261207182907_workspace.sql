create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.workspace_role as enum ('manager', 'employee');
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  role public.workspace_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id),
  employee_code text not null unique check (employee_code ~ '^CP-[0-9]{3}$'),
  department_id uuid not null references public.departments(id),
  designation text not null,
  manager_id uuid not null references public.profiles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (profile_id <> manager_id)
);
create index employees_manager_idx on public.employees(manager_id);

create table public.monthly_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id),
  manager_id uuid not null references public.profiles(id),
  review_month date not null check (
    extract(day from review_month) = 1 and review_month >= date '2000-01-01' and review_month < date '2100-01-01'
  ),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comment text not null check (comment ~ '[^[:space:]]' and length(comment) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, review_month)
);
create index reviews_month_idx on public.monthly_reviews(review_month);
create index reviews_recent_idx on public.monthly_reviews(updated_at desc);

create table public.review_audit_logs (
  id bigint generated always as identity primary key,
  review_id uuid not null references public.monthly_reviews(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null check (action in ('created','updated')),
  changed_fields text[] not null,
  created_at timestamptz not null default now()
);
create index review_audits_review_idx on public.review_audit_logs(review_id, created_at desc);

create table public.report_sync_logs (
  id bigint generated always as identity primary key,
  manager_id uuid not null references public.profiles(id) default auth.uid(),
  report_month date not null check (extract(day from report_month) = 1),
  status text not null check (status in ('success','failed')),
  records_synced integer not null check (records_synced >= 0),
  created_at timestamptz not null default now()
);
create index report_sync_history_idx on public.report_sync_logs(manager_id, created_at desc);

create table private.request_budgets (
  scope text not null,
  subject text not null,
  window_start timestamptz not null,
  request_count integer not null,
  primary key (scope, subject)
);
alter table private.request_budgets enable row level security;

create function private.manages(target uuid, active_only boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.employees e join public.profiles p on p.id = e.manager_id
    where e.id = target and e.manager_id = (select auth.uid()) and p.role = 'manager'
      and (not active_only or e.is_active)
  )
$$;
create function private.can_read_employee(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.employees e join public.profiles p on p.id = (select auth.uid())
    where e.id = target and ((p.role = 'manager' and e.manager_id = p.id) or (p.role = 'employee' and e.profile_id = p.id))
  )
$$;
create function private.is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'manager')
$$;
create function private.owns_review(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.monthly_reviews where id = target and private.manages(employee_id))
$$;
revoke all on all functions in schema private from public;
grant execute on function private.manages(uuid, boolean), private.can_read_employee(uuid), private.is_manager(), private.owns_review(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.employees enable row level security;
alter table public.monthly_reviews enable row level security;
alter table public.review_audit_logs enable row level security;
alter table public.report_sync_logs enable row level security;

revoke all on public.profiles, public.departments, public.employees, public.monthly_reviews, public.review_audit_logs, public.report_sync_logs from anon, authenticated;
grant select on public.profiles, public.departments, public.employees, public.monthly_reviews, public.review_audit_logs, public.report_sync_logs to authenticated;
grant insert (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment) on public.monthly_reviews to authenticated;
grant update (output_quality, attendance, teamwork, comment) on public.monthly_reviews to authenticated;
grant insert (report_month, status, records_synced) on public.report_sync_logs to authenticated;
grant usage on sequence public.report_sync_logs_id_seq to authenticated;

create policy profiles_read on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (
    select 1 from public.employees e where e.profile_id = profiles.id and private.manages(e.id)
  )
);
create policy employees_read on public.employees for select to authenticated using (private.can_read_employee(id));
create policy departments_read on public.departments for select to authenticated using (
  exists (select 1 from public.employees e where e.department_id = departments.id)
);
create policy reviews_read on public.monthly_reviews for select to authenticated using (private.can_read_employee(employee_id));
create policy reviews_create on public.monthly_reviews for insert to authenticated with check (
  private.manages(employee_id, true) and manager_id = (select auth.uid())
);
create policy reviews_update on public.monthly_reviews for update to authenticated
  using (private.manages(employee_id)) with check (private.manages(employee_id));
create policy audits_read on public.review_audit_logs for select to authenticated using (private.owns_review(review_id));
create policy sync_read on public.report_sync_logs for select to authenticated using (
  (select private.is_manager()) and manager_id = (select auth.uid())
);
create policy sync_create on public.report_sync_logs for insert to authenticated with check (
  (select private.is_manager()) and manager_id = (select auth.uid())
);

create function private.touch_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.review_month > date_trunc('month', clock_timestamp() at time zone 'Asia/Kolkata')::date then
    raise exception 'Review month is in the future' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null then
    new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  end if;
  return new;
end
$$;
create trigger review_timestamp before insert or update on public.monthly_reviews
for each row execute function private.touch_review();

create function private.audit_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  fields text[] := array['output_quality','attendance','teamwork','comment'];
  changed text[];
begin
  if tg_op = 'UPDATE' then
    select array_agg(field) into changed from unnest(fields) field
    where to_jsonb(new)->field is distinct from to_jsonb(old)->field;
    if changed is null then return new; end if;
  else
    changed := fields;
  end if;
  insert into public.review_audit_logs (review_id, actor_id, action, changed_fields, created_at)
  values (new.id, coalesce(auth.uid(), new.manager_id),
    case when tg_op = 'INSERT' then 'created' else 'updated' end, changed, new.updated_at);
  return new;
end
$$;
create trigger audit_review after insert or update on public.monthly_reviews
for each row execute function private.audit_review();

-- Serialize claims within each scope so the per-user and app-wide checks commit together.
create function private.claim_budget(scope_name text, subject_key text, user_limit integer, app_limit integer, period interval)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  claimed_at timestamptz := clock_timestamp();
begin
  perform pg_advisory_xact_lock(hashtextextended(scope_name, 0));
  delete from private.request_budgets where scope = scope_name and window_start <= claimed_at - period;
  if exists (
    select 1 from private.request_budgets
    where scope = scope_name and ((subject = subject_key and request_count >= user_limit)
      or (subject = '*' and request_count >= app_limit))
  ) then return false; end if;
  insert into private.request_budgets values (scope_name, '*', claimed_at, 1), (scope_name, subject_key, claimed_at, 1)
  on conflict (scope, subject) do update set request_count = request_budgets.request_count + 1;
  return true;
end
$$;

create function public.claim_ai_budget() returns boolean
language sql security definer set search_path = '' as $$
  select case when exists (select 1 from public.profiles where id = auth.uid())
    then private.claim_budget('ai', auth.uid()::text, 8, 30, interval '24 hours') else false end
$$;
create function public.claim_demo_login(visitor text) returns boolean
language sql security definer set search_path = '' as $$
  select case when visitor ~ '^[0-9a-f]{64}$'
    then private.claim_budget('demo-login', visitor, 12, 120, interval '15 minutes') else false end
$$;
create function public.claim_sheets_sync() returns boolean
language sql security definer set search_path = '' as $$
  select case when private.is_manager()
    then private.claim_budget('sheets-sync', auth.uid()::text, 1, 1, interval '60 seconds') else false end
$$;
revoke all on all functions in schema private from public;
revoke all on function public.claim_ai_budget(), public.claim_demo_login(text), public.claim_sheets_sync() from public, anon, authenticated;
grant execute on function public.claim_ai_budget(), public.claim_sheets_sync() to authenticated;
grant execute on function public.claim_demo_login(text) to anon, authenticated;
