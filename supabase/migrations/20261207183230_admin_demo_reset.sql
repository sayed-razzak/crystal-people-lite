grant all on public.profiles, public.departments, public.employees, public.monthly_reviews,
  public.review_audit_logs, public.report_sync_logs to service_role;
grant usage, select on sequence public.review_audit_logs_id_seq, public.report_sync_logs_id_seq to service_role;

create function public.reset_demo_reviews(demo_manager uuid, roster uuid[], seeded_reviews jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if cardinality(roster) <> 20 or jsonb_array_length(seeded_reviews) <> 135
    or not exists (select 1 from auth.users where id = demo_manager and email = 'manager@crystalpeople.example')
    or 20 <> (
      select count(*) from public.employees e join auth.users u on u.id = e.profile_id
      where e.id = any(roster) and e.manager_id = demo_manager
        and lower(e.employee_code) || '@crystalpeople.example' = u.email
    )
    or exists (
      select 1 from jsonb_to_recordset(seeded_reviews) as review(employee_id uuid)
      where not coalesce(review.employee_id = any(roster), false)
    )
  then raise exception 'Invalid demo reset target'; end if;

  delete from public.monthly_reviews where employee_id = any(roster);
  insert into public.monthly_reviews (
    employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at
  )
  select employee_id, demo_manager, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at
  from jsonb_to_recordset(seeded_reviews) as review(
    employee_id uuid, review_month date, output_quality smallint, attendance smallint,
    teamwork smallint, comment text, created_at timestamptz, updated_at timestamptz
  );
end
$$;
revoke all on function public.reset_demo_reviews(uuid, uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.reset_demo_reviews(uuid, uuid[], jsonb) to service_role;
