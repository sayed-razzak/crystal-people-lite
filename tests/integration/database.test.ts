import { readFile, readdir } from "node:fs/promises";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { beforeAll, afterAll, expect, it } from "vitest";
import { currentMonth, shiftMonth } from "@/lib/domain";

const db = new PGlite();
const manager = "10000000-0000-4000-8000-000000000001";
const secondManager = "10000000-0000-4000-8000-000000000002";
const first = "20000000-0000-4000-8000-000000000001";
const second = "20000000-0000-4000-8000-000000000002";
const firstEmployee = "30000000-0000-4000-8000-000000000001";
const secondEmployee = "30000000-0000-4000-8000-000000000002";
const month = currentMonth();

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);
  const migrations = new URL("../../supabase/migrations/", import.meta.url);
  for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  }
  await db.exec(`
    insert into auth.users(id,email) values ('${manager}','manager@crystalpeople.example'), ('${secondManager}','other@crystalpeople.example'),
      ('${firstEmployee}','cp-001@crystalpeople.example'), ('${secondEmployee}','cp-002@crystalpeople.example');
    insert into public.profiles (id, full_name, role) values ('${manager}','Manager One','manager'), ('${secondManager}','Manager Two','manager'),
      ('${firstEmployee}','Employee One','employee'), ('${secondEmployee}','Employee Two','employee');
    insert into public.departments (id,name) values ('50000000-0000-4000-8000-000000000001','Warehouse Operations');
    insert into public.employees (id, profile_id, employee_code, department_id, designation, manager_id) values
      ('${first}','${firstEmployee}','CP-001','50000000-0000-4000-8000-000000000001','Associate','${manager}'),
      ('${second}','${secondEmployee}','CP-002','50000000-0000-4000-8000-000000000001','Associate','${secondManager}');
    insert into public.monthly_reviews (employee_id,manager_id,review_month,output_quality,attendance,teamwork,comment) values
      ('${first}','${manager}','${shiftMonth(month, -1)}',4,5,3,'First employee review'),
      ('${second}','${secondManager}','${shiftMonth(month, -1)}',3,3,3,'Second employee review');
  `);
});

afterAll(async () => { await db.close(); });

function asIdentity<T>(id: string | null, operation: (transaction: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.exec(id ? "set local role authenticated" : "set local role anon");
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id ?? ""]);
    return operation(tx);
  });
}

const insertReview = (tx: Transaction, employee: string, actor: string, date = month, rating = 5) => tx.query(
  "insert into monthly_reviews(employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment) values ($1,$2,$3,$4,4,3,'Actionable manager feedback') returning id,updated_at",
  [employee, actor, date, rating],
);

it("requires authentication and limits both roles to authorized rows", async () => {
  await expect(asIdentity(null, (tx) => tx.query("select * from employees"))).rejects.toThrow("permission denied");
  for (const [identity, employee] of [[manager, first], [firstEmployee, first], [secondManager, second], [secondEmployee, second]]) {
    expect((await asIdentity(identity, (tx) => tx.query("select id from employees"))).rows).toEqual([{ id: employee }]);
    const history = await asIdentity(identity, (tx) => tx.query("select employee_id from monthly_reviews where employee_id <> $1", [employee]));
    expect(history.rows).toEqual([]);
  }
  expect((await asIdentity(firstEmployee, (tx) => tx.query("select id from profiles"))).rows).toEqual([{ id: firstEmployee }]);
  await expect(asIdentity(firstEmployee, (tx) => tx.query("update profiles set role = 'manager'"))).rejects.toThrow("permission denied");
});

it("persists a manager's review, prevents a duplicate, and audits the authorized edit", async () => {
  const inserted = await asIdentity(manager, (tx) => insertReview(tx, first, manager));
  const id = (inserted.rows[0] as { id: string }).id;
  await expect(asIdentity(manager, (tx) => insertReview(tx, first, manager))).rejects.toMatchObject({ code: "23505" });
  const edited = await asIdentity(manager, (tx) => tx.query("update monthly_reviews set teamwork = 4 where id = $1 returning teamwork", [id]));
  expect(edited.rows).toEqual([{ teamwork: 4 }]);
  expect((await asIdentity(firstEmployee, (tx) => tx.query("select teamwork from monthly_reviews where id = $1", [id]))).rows).toEqual([{ teamwork: 4 }]);
  const audit = await asIdentity(manager, (tx) => tx.query("select action,actor_id,changed_fields from review_audit_logs where review_id = $1 order by id", [id]));
  expect(audit.rows).toEqual([
    { action: "created", actor_id: manager, changed_fields: ["output_quality", "attendance", "teamwork", "comment"] },
    { action: "updated", actor_id: manager, changed_fields: ["teamwork"] },
  ]);
  expect((await asIdentity(firstEmployee, (tx) => tx.query("select * from review_audit_logs"))).rows).toEqual([]);
  expect((await asIdentity(firstEmployee, (tx) => tx.query("update monthly_reviews set teamwork = 1 where id = $1 returning id", [id]))).rows).toEqual([]);
  expect((await asIdentity(secondManager, (tx) => tx.query("update monthly_reviews set teamwork = 1 where id = $1 returning id", [id]))).rows).toEqual([]);
});

it("rejects unauthorized review writes, forged actors, invalid scores and invalid months", async () => {
  await expect(asIdentity(manager, (tx) => insertReview(tx, second, manager))).rejects.toMatchObject({ code: "42501" });
  await expect(asIdentity(manager, (tx) => insertReview(tx, first, secondManager))).rejects.toMatchObject({ code: "42501" });
  await expect(asIdentity(firstEmployee, (tx) => insertReview(tx, first, firstEmployee))).rejects.toMatchObject({ code: "42501" });
  await expect(asIdentity(manager, (tx) => insertReview(tx, first, manager, shiftMonth(month, -2), 6))).rejects.toMatchObject({ code: "23514" });
  await expect(asIdentity(manager, (tx) => insertReview(tx, first, manager, shiftMonth(month, 1)))).rejects.toMatchObject({ code: "23514" });
  await expect(asIdentity(manager, (tx) => insertReview(tx, first, manager, shiftMonth(month, -2).replace(/01$/, "02")))).rejects.toMatchObject({ code: "23514" });
});

it("limits sync claims and audit reads to the correct manager", async () => {
  const claim = (tx: Transaction) => tx.query<{ allowed: boolean }>("select public.claim_sheets_sync() as allowed");
  expect((await asIdentity(firstEmployee, claim)).rows[0].allowed).toBe(false);
  const concurrent = await Promise.all([asIdentity(manager, claim), asIdentity(manager, claim)]);
  expect(concurrent.filter(({ rows }) => rows[0].allowed)).toHaveLength(1);
  expect((await asIdentity(secondManager, claim)).rows[0].allowed).toBe(false);
  await expect(asIdentity(firstEmployee, (tx) => tx.query("insert into report_sync_logs(report_month,status,records_synced) values ($1,'success',1)", [month]))).rejects.toMatchObject({ code: "42501" });
  await expect(asIdentity(manager, (tx) => tx.query("select public.reset_demo_reviews($1, array[]::uuid[], '[]')", [manager]))).rejects.toMatchObject({ code: "42501" });
});

it("enforces persistent per-account and application-wide AI budgets", async () => {
  const claim = (tx: Transaction) => tx.query<{ allowed: boolean }>("select public.claim_ai_budget() as allowed");
  await expect(asIdentity(null, claim)).rejects.toMatchObject({ code: "42501" });
  let used = 0;
  for (const identity of [manager, secondManager, firstEmployee, secondEmployee]) {
    const limit = Math.min(8, 30 - used);
    const claims = await Promise.all(Array.from({ length: 9 }, () => asIdentity(identity, claim)));
    expect(claims.filter((result) => result.rows[0].allowed)).toHaveLength(limit);
    used += limit;
  }
  expect(used).toBe(30);
});
