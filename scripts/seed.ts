import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { currentMonth } from "../src/lib/domain";
import { monthSchema } from "../src/lib/review-validation";
import { demoEmployeeEmail, demoManagerEmail, demoManager, getEmployeeAvatar } from "../src/lib/demo-roster";
import { makeSampleData } from "../src/lib/sample";
import { personalizationInput } from "./demo-personalization";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

async function main() {
  const reset = process.argv.includes("--reset");
  const personalize = process.argv.includes("--personalize");
  const applyChanges = process.argv.includes("--apply");
  if ((personalize && reset) || (applyChanges && !personalize)) {
    throw new Error("Use --personalize on its own, or add --apply to confirm the in-place update.");
  }
  if (reset && process.env.DEMO_RESET_CONFIRM !== "crystal-people-demo") {
    throw new Error("Set DEMO_RESET_CONFIRM=crystal-people-demo explicitly before running the demo reset.");
  }
  const url = required("NEXT_PUBLIC_SUPABASE_URL");
  const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!adminKey) throw new Error("Set SUPABASE_SECRET_KEY in the local environment before seeding.");
  const db = createClient(url, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const month = monthSchema.parse(process.env.DEMO_REVIEW_MONTH || currentMonth());
  if (month > currentMonth() || month < "2000-07-01") throw new Error("Choose a demo month between July 2000 and the current review month.");
  const fixture = makeSampleData(month);
  const existing = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error("Unable to list Auth demo accounts.");
    for (const user of data.users) if (user.email) existing.set(user.email.toLowerCase(), user.id);
    if (data.users.length < 100) break;
  }

  if (personalize) {
    const manager = existing.get(demoManagerEmail);
    if (!manager) throw new Error("The existing demo manager is missing. Check the project or run a fresh seed.");
    const { data, error } = await db.rpc("personalize_demo_workspace", {
      demo_manager: manager, ...personalizationInput(month), apply_changes: applyChanges,
    });
    if (error) throw new Error(`Demo personalization failed (${error.code}). Confirm the project, migration and demo roster.`);
    console.log(`${applyChanges ? "Updated" : "Previewed"} ${data.matched_profiles} demo profiles through ${month.slice(0, 7)}. ${data.eligible_reviews} untouched reviews matched, ${data.updated_reviews} refreshed.`);
    return;
  }

  const managerPassword = required("DEMO_MANAGER_PASSWORD");
  const employeePassword = required("DEMO_EMPLOYEE_PASSWORD");
  if (managerPassword.length < 16 || employeePassword.length < 16 || managerPassword === employeePassword) {
    throw new Error("Configure two distinct demo passwords of at least 16 characters.");
  }
  async function userId(email: string, fullName: string, password?: string) {
    const id = existing.get(email);
    if (id) {
      if (password) {
        const { error } = await db.auth.admin.updateUserById(id, { password, email_confirm: true });
        if (error) throw new Error(`Unable to update demo account ${email}`);
      }
      return id;
    }
    const { data, error } = await db.auth.admin.createUser({
      email, password: password ?? randomBytes(32).toString("base64url"), email_confirm: true, user_metadata: { full_name: fullName },
    });
    if (error || !data.user) throw new Error(`Unable to create demo account ${email}`);
    return data.user.id;
  }
  const manager = await userId(demoManagerEmail, demoManager.full_name, managerPassword);
  const staff = [];
  for (const employee of fixture.employees) {
    const email = employee.employee_code.toLowerCase() + "@crystalpeople.example";
    staff.push({ employee, profileId: await userId(email, employee.full_name, email === demoEmployeeEmail ? employeePassword : undefined) });
  }
  const departments = [...new Set(staff.map(({ employee }) => employee.department))].map((name) => ({ name }));
  const profiles = [
    { id: manager, role: "manager", ...demoManager },
    ...staff.map(({ employee, profileId }) => ({
      id: profileId, full_name: employee.full_name, role: "employee", avatar_key: getEmployeeAvatar(employee.employee_code),
    })),
  ];
  const departmentResult = await db.from("departments").upsert(departments, { onConflict: "name" }).select("id,name");
  if (departmentResult.error) throw new Error("Could not seed departments. Apply the database migrations first.");
  const profileResult = await db.from("profiles").upsert(profiles);
  if (profileResult.error) throw new Error("Could not seed profiles. Apply the database migrations first.");
  const departmentIds = new Map(departmentResult.data.map(({ id, name }) => [name, id]));
  const { data: roster, error: rosterError } = await db.from("employees").upsert(staff.map(({ employee, profileId }) => ({
    employee_code: employee.employee_code, profile_id: profileId, department_id: departmentIds.get(employee.department),
    designation: employee.designation, manager_id: manager, is_active: true,
  })), { onConflict: "employee_code" }).select("id,employee_code");
  if (rosterError) throw new Error("Could not seed the employee roster.");
  const savedIds = new Map(roster.map(({ id, employee_code }) => [employee_code, id]));
  const employeeIds = new Map(fixture.employees.map((employee) => [employee.id, savedIds.get(employee.employee_code)]));
  const reviews = fixture.reviews.map((review) => ({
    employee_id: employeeIds.get(review.employee_id), manager_id: manager, review_month: review.review_month,
    output_quality: review.output_quality, attendance: review.attendance, teamwork: review.teamwork,
    comment: review.comment, created_at: review.created_at, updated_at: review.updated_at,
  }));
  const result = reset
    ? await db.rpc("reset_demo_reviews", { demo_manager: manager, roster: [...savedIds.values()], seeded_reviews: reviews })
    : await db.from("monthly_reviews").upsert(reviews, { onConflict: "employee_id,review_month", ignoreDuplicates: true });
  if (result.error) throw new Error(`Could not ${reset ? "reset" : "seed"} the review dataset (${result.error.code}).`);
  console.log(`Demo workspace ready. Seed scope: 20 employees and 135 review records through ${month.slice(0, 7)}.`);
  console.log(`Manager Auth user ID: ${manager}\nEmployee demo account: ${demoEmployeeEmail} (${fixture.employees[0].full_name})`);
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Demo seed failed."); process.exitCode = 1; });
