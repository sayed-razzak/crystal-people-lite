import { readFile, readdir } from "node:fs/promises";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { personalizationInput } from "../../scripts/demo-personalization";
import { currentMonth, shiftMonth } from "@/lib/domain";
import { makeSampleData, sampleManager } from "@/lib/sample";

const db = new PGlite();
const month = shiftMonth(currentMonth(), -1);
const fixture = makeSampleData(month);
const payload = personalizationInput(month);
const ourManager = sampleManager.id;
const firstEmployee = fixture.employees[0];
const migrations = new URL("../../supabase/migrations/", import.meta.url);
const editedReview = fixture.reviews[0];
const matchingEdit = fixture.reviews[1];
const unrelatedEmployee = "30000000-0000-4000-8000-000000000099";

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);
  for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  }
  await db.query("insert into auth.users values ($1,'manager@crystalpeople.example','{\"locale\":\"en-IN\"}'), ($2,'unrelated@example.invalid','{}')", [ourManager, unrelatedEmployee]);
  await db.query("insert into public.profiles(id,full_name,role) values ($1,'Previous Manager','manager'), ($2,'Outside Profile','employee')", [ourManager, unrelatedEmployee]);
  const tempDepartment = await db.query<{ id: string }>("insert into public.departments(name) values ('Old Department') returning id");
  const previousDept = tempDepartment.rows[0].id;
  await db.query(`
    insert into auth.users(id,email,raw_user_meta_data)
    select profile_id, lower(employee_code) || '@crystalpeople.example', '{}'::jsonb
    from jsonb_to_recordset($1) as seed(profile_id uuid, employee_code text)
  `, [JSON.stringify(fixture.employees)]);
  await db.query(`
    insert into public.profiles(id,full_name,role)
    select profile_id,'Seed ' || employee_code,'employee'
    from jsonb_to_recordset($1) as seed(profile_id uuid, employee_code text)
  `, [JSON.stringify(fixture.employees)]);
  await db.query(`
    insert into public.employees(id,profile_id,employee_code,department_id,designation,manager_id,is_active)
    select id,profile_id,employee_code,$2,'Previous Designation',$3,employee_code <> 'CP-020'
    from jsonb_to_recordset($1) as seed(id uuid, profile_id uuid, employee_code text)
  `, [JSON.stringify(fixture.employees), previousDept, ourManager]);
  const oldReviews = fixture.reviews.map((review, index) => ({ ...review, comment: payload.feedback[index].old_comments[index % 2] }));
  await db.query(`
    insert into public.monthly_reviews(id,employee_id,manager_id,review_month,output_quality,attendance,teamwork,comment,created_at,updated_at)
    select id,employee_id,$2,review_month,output_quality,attendance,teamwork,comment,created_at,updated_at
    from jsonb_to_recordset($1) as seed(id uuid,employee_id uuid,review_month date,output_quality smallint,
      attendance smallint,teamwork smallint,comment text,created_at timestamptz,updated_at timestamptz)
  `, [JSON.stringify(oldReviews), ourManager]);
  await db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [ourManager]);
    await tx.query("update public.monthly_reviews set comment = 'Manager feedback preserved verbatim.' where id = $1", [editedReview.id]);
    await tx.query("update public.monthly_reviews set comment = comment where id = $1", [matchingEdit.id]);
    await tx.query(`
      insert into public.monthly_reviews(employee_id,manager_id,review_month,output_quality,attendance,teamwork,comment)
      values ($1,$2,$3,4,4,3,'An additional review created by the manager.')
    `, [firstEmployee.id, ourManager, month]);
  });
});

afterAll(async () => { await db.close(); });

async function personalize(tx: PGlite | Transaction, apply: boolean, roster = payload.roster) {
  const { rows } = await tx.query<{ result: { matched_profiles: number; eligible_reviews: number; updated_reviews: number } }>(
    "select public.personalize_demo_workspace($1,$2,$3,$4,$5) as result",
    [ourManager, JSON.stringify(payload.manager_profile), JSON.stringify(roster), JSON.stringify(payload.feedback), apply],
  );
  return rows[0].result;
}

it("previews and applies the new roster repeatedly without touching ownership or manager reviews", async () => {
  const identity = "select id,employee_id,manager_id,review_month,output_quality,attendance,teamwork,created_at from monthly_reviews order by id";
  const before = (await db.query(identity)).rows;
  expect(before).toHaveLength(136);
  expect(await personalize(db, false)).toEqual({ matched_profiles: 21, eligible_reviews: 133, updated_reviews: 0 });
  expect((await db.query("select full_name from public.profiles where id=$1", [ourManager])).rows).toEqual([{ full_name: "Previous Manager" }]);

  expect(await personalize(db, true)).toEqual({ matched_profiles: 21, eligible_reviews: 133, updated_reviews: 133 });
  expect(await personalize(db, true)).toEqual({ matched_profiles: 21, eligible_reviews: 0, updated_reviews: 0 });
  expect((await db.query(identity)).rows).toEqual(before);
  expect((await db.query("select count(*)::integer as count from review_audit_logs where source='demo_personalization'")).rows)
    .toEqual([{ count: 133 }]);
  const roster = (await db.query(`
    select e.id,e.profile_id,e.employee_code,p.full_name,d.name as department,e.designation,e.is_active,e.manager_id
    from employees e join profiles p on p.id=e.profile_id join departments d on d.id=e.department_id order by e.employee_code
  `)).rows;
  expect(roster).toEqual(fixture.employees.map((employee) => ({
    ...employee, is_active: employee.employee_code !== "CP-020", manager_id: ourManager,
  })));
  expect((await db.query("select full_name, designation, department, avatar_key from public.profiles where id=$1", [ourManager])).rows)
    .toEqual([payload.manager_profile]);
  expect((await db.query("select raw_user_meta_data from auth.users where id=$1", [ourManager])).rows).toEqual([
    { raw_user_meta_data: { locale: "en-IN", full_name: "Rajesh Malhotra" } },
  ]);
  expect((await db.query("select comment from monthly_reviews where id=$1", [editedReview.id])).rows).toEqual([{ comment: "Manager feedback preserved verbatim." }]);
  expect((await db.query("select comment from monthly_reviews where id=$1", [matchingEdit.id])).rows).toEqual([{ comment: payload.feedback[1].old_comments[1] }]);
  expect((await db.query("select comment from monthly_reviews where id=$1", [fixture.reviews[2].id])).rows).toEqual([{ comment: fixture.reviews[2].comment }]);
  expect((await db.query("select full_name from public.profiles where id=$1", [unrelatedEmployee])).rows).toEqual([{ full_name: "Outside Profile" }]);
});

it("refuses incomplete rosters and limits the maintenance operation to the service role", async () => {
  await expect(personalize(db, true, payload.roster.slice(1))).rejects.toThrow("Expected exactly the twenty existing demo employees");
  await expect(db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [ourManager]);
    return personalize(tx, false);
  })).rejects.toThrow("permission denied");
});
