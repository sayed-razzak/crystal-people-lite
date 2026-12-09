alter table public.profiles
  add column designation text,
  add column department text references public.departments(name) on update cascade,
  add column avatar_key text check (avatar_key ~ '^[a-z]+(-[a-z]+)*$');

alter table public.review_audit_logs
  add column source text not null default 'workspace' check (source in ('workspace', 'demo_personalization'));

create or replace function private.audit_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  fields text[] := array['output_quality','attendance','teamwork','comment'];
  changed text[];
  origin text := 'workspace';
begin
  if tg_op = 'UPDATE' then
    select array_agg(field) into changed from unnest(fields) field
    where to_jsonb(new)->field is distinct from to_jsonb(old)->field;
    if changed is null then return new; end if;
  else
    changed := fields;
  end if;
  if auth.uid() is null and current_setting('crystal.audit_origin', true) = 'demo_personalization' then
    origin := 'demo_personalization';
  end if;
  insert into public.review_audit_logs (review_id, actor_id, action, changed_fields, created_at, source)
  values (new.id, coalesce(auth.uid(), new.manager_id),
    case when tg_op = 'INSERT' then 'created' else 'updated' end, changed, new.updated_at, origin);
  return new;
end
$$;

create function public.personalize_demo_workspace(
  demo_manager uuid,
  manager_profile jsonb,
  roster jsonb,
  feedback jsonb,
  apply_changes boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  eligible_count integer;
  changed_count integer;
begin
  -- Recognise the entire demo workspace by Auth identity, current ownership and staff code.
  if jsonb_array_length(roster) <> 20
    or not exists (
      select 1 from auth.users u join public.profiles p on p.id = u.id
      where u.id = demo_manager and u.email = 'manager@crystalpeople.example' and p.role = 'manager'
    )
    or 20 <> (
      select count(distinct desired.employee_code)
      from jsonb_to_recordset(roster) as desired(employee_code text)
      join public.employees e on e.employee_code = desired.employee_code
      join public.profiles p on p.id = e.profile_id and p.role = 'employee'
      join auth.users u on u.id = p.id and u.email = lower(e.employee_code) || '@crystalpeople.example'
      where e.manager_id = demo_manager and e.employee_code ~ '^CP-(00[1-9]|01[0-9]|020)$'
    )
  then raise exception 'Expected exactly the twenty existing demo employees and their manager'; end if;

  if apply_changes then
    insert into public.departments(name)
    select distinct department from jsonb_to_recordset(roster) as desired(department text)
    on conflict (name) do nothing;

    update public.profiles p
    set full_name = manager_profile->>'full_name', designation = manager_profile->>'designation',
      department = manager_profile->>'department', avatar_key = manager_profile->>'avatar_key', updated_at = clock_timestamp()
    where p.id = demo_manager
      and (p.full_name, p.designation, p.department, p.avatar_key) is distinct from
        (manager_profile->>'full_name', manager_profile->>'designation', manager_profile->>'department', manager_profile->>'avatar_key');

    update public.profiles p
    set full_name = desired.full_name, avatar_key = desired.avatar_key, updated_at = clock_timestamp()
    from jsonb_to_recordset(roster) as desired(employee_code text, full_name text, avatar_key text)
    join public.employees e on e.employee_code = desired.employee_code and e.manager_id = demo_manager
    where p.id = e.profile_id and (p.full_name, p.avatar_key) is distinct from (desired.full_name, desired.avatar_key);

    update public.employees e
    set department_id = d.id, designation = desired.designation, updated_at = clock_timestamp()
    from jsonb_to_recordset(roster) as desired(employee_code text, department text, designation text)
    join public.departments d on d.name = desired.department
    where e.employee_code = desired.employee_code and e.manager_id = demo_manager
      and (e.department_id, e.designation) is distinct from (d.id, desired.designation);

    update auth.users u
    set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', p.full_name)
    from public.profiles p
    where u.id = p.id and (u.id = demo_manager or exists (
      select 1 from public.employees e
      join jsonb_to_recordset(roster) as desired(employee_code text) on e.employee_code = desired.employee_code
      where e.profile_id = u.id and e.manager_id = demo_manager
    )) and (u.raw_user_meta_data->>'full_name') is distinct from p.full_name;
  end if;

  -- Distinguish this maintenance event from manager activity in the review audit.
  if apply_changes then
    perform set_config('crystal.audit_origin', 'demo_personalization', true);
  end if;

  -- Require both the exact old seed fingerprint and an untouched review version.
  with eligible as materialized (
    select r.id, r.updated_at, r.comment as old_comment, desired.comment
    from jsonb_to_recordset(feedback) as desired(
      employee_code text, review_month date, seeded_at timestamptz, old_comments text[],
      output_quality smallint, attendance smallint, teamwork smallint, comment text
    )
    join public.employees e on e.employee_code = desired.employee_code and e.manager_id = demo_manager
    join public.monthly_reviews r on r.employee_id = e.id and r.review_month = desired.review_month
    where r.manager_id = demo_manager and e.employee_code ~ '^CP-(00[1-9]|01[0-9]|020)$'
      and r.created_at = desired.seeded_at and r.updated_at = desired.seeded_at
      and (r.output_quality, r.attendance, r.teamwork) = (desired.output_quality, desired.attendance, desired.teamwork)
      and r.comment = any(desired.old_comments)
      and not exists (
        select 1 from public.review_audit_logs a where a.review_id = r.id and a.action = 'updated'
      )
  ), refreshed as (
    update public.monthly_reviews r
    set comment = eligible.comment, updated_at = greatest(clock_timestamp(), r.updated_at + interval '1 microsecond')
    from eligible
    where apply_changes and r.id = eligible.id and r.updated_at = eligible.updated_at and r.comment = eligible.old_comment
    returning r.id
  )
  select (select count(*) from eligible), (select count(*) from refreshed) into eligible_count, changed_count;

  if apply_changes then
    perform set_config('crystal.audit_origin', 'workspace', true);
  end if;

  return jsonb_build_object('matched_profiles', 21, 'eligible_reviews', eligible_count, 'updated_reviews', changed_count);
end
$$;

revoke all on function public.personalize_demo_workspace(uuid, jsonb, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.personalize_demo_workspace(uuid, jsonb, jsonb, jsonb, boolean) to service_role;
