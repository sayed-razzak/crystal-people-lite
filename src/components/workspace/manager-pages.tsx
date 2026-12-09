import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Analytics } from "./analytics";
import { Dashboard } from "./dashboard";
import { Directory } from "./directory";
import { ReviewWorkspace } from "./review-loader";
import { EmployeePerformance } from "./employee";
import { Copilot } from "./copilot";
import { currentMonth, shiftMonth, type Profile, type Query } from "@/lib/domain";
import { selectedMonth } from "@/lib/review-validation";
import { makeSampleData } from "@/lib/sample";
import type { Database } from "@/lib/supabase";
import { employeeHistory, listEmployees, recentActivity, reviewScores } from "@/services/workspace";
import { sheetsConfig } from "@/services/google-sheets";

export async function ManagerPages({ segments, search, profile, db }: {
  segments: string[]; search: Query; profile: Profile; db?: Database;
}) {
  const [section, slug] = segments;
  if (segments.length > 2 || (slug && section !== "employees") || !["dashboard", "employees", "reviews", "analytics", "copilot"].includes(section)) notFound();
  const sample = !db;
  const base = sample ? "/sample" : "/manager";
  const latest = currentMonth();
  const configuredDemoMonth = selectedMonth(process.env.DEMO_REVIEW_MONTH, latest);
  const demoMonth = configuredDemoMonth <= latest ? configuredDemoMonth : latest;
  const requested = selectedMonth(search.month, sample ? demoMonth : latest);
  const month = requested <= latest ? requested : latest;
  if (section === "copilot") return <Suspense><Copilot key={month} month={month} latest={latest} sample={sample} /></Suspense>;

  const fixture = sample ? makeSampleData(demoMonth) : null;
  const roster = fixture?.employees.toSorted((a, b) => a.full_name.localeCompare(b.full_name)) ?? listEmployees(db!);
  const history = async (id: string) => fixture
    ? fixture.reviews.filter((review) => review.employee_id === id && review.review_month <= month).sort((a, b) => b.review_month.localeCompare(a.review_month))
    : employeeHistory(db!, id, 120, month);

  if (section === "employees" && slug) {
    const employees = await roster;
    const employee = employees.find(({ employee_code }) => employee_code === slug.toUpperCase());
    if (!employee) notFound();
    return <EmployeePerformance {...{ employee, month, sample, base }} reviews={await history(employee.id)} manager />;
  }
  if (section === "reviews") {
    const employees = await roster;
    const employee = employees.find(({ id }) => id === search.employee);
    if (search.employee && !employee) notFound();
    const reviews = employee ? await history(employee.id) : [];
    return <ReviewWorkspace key={`${employee?.id ?? "new"}-${month}`} {...{ base, employees, employee, month, latest, sample }}
      existing={reviews.find((review) => review.review_month === month)}
      previous={reviews.find((review) => review.review_month === shiftMonth(month, -1))} />;
  }

  const scoreQuery = fixture?.reviews ?? reviewScores(db!, section !== "employees" ? shiftMonth(month, -5) : undefined, month);
  if (section === "dashboard") {
    const [employees, reviews, activity] = await Promise.all([roster, scoreQuery, fixture
      ? fixture.reviews.toSorted((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5)
        .map((review) => ({ review_id: review.id, action: "created" as const, created_at: review.created_at, review }))
      : recentActivity(db!)]);
    return <Suspense><Dashboard {...{ base, profile, employees, reviews, activity, month, latest, sample }} /></Suspense>;
  }
  if (section === "employees") {
    const initialStatus = search.status === "active" || search.status === "pending" || search.status === "completed" ? search.status : "";
    const [employees, reviews] = await Promise.all([roster, scoreQuery]);
    return <Suspense><Directory key={initialStatus} {...{ base, employees, reviews, month, latest, initialStatus }} /></Suspense>;
  }
  const config = db && sheetsConfig(profile.id);
  const [employees, reviews, log] = await Promise.all([roster, scoreQuery, config && db
    ? db.from("report_sync_logs").select("created_at,report_month,records_synced").eq("status", "success").order("created_at", { ascending: false }).limit(1).maybeSingle()
    : null]);
  const inputDepartment = typeof search.department === "string" ? search.department : "";
  const department = employees.some((employee) => employee.department === inputDepartment) ? inputDepartment : "";
  return <Suspense><Analytics {...{ employees, reviews, month, latest, department, sample }} sheetHref={config ? "/api/reports/sheets" : undefined} lastSync={log?.data ?? undefined} /></Suspense>;
}
