import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/layout/shell";
import { EmployeePerformance } from "@/components/workspace/employee";
import { Empty } from "@/components/ui/common";
import { pageSession } from "@/lib/auth";
import { currentMonth, type Employee } from "@/lib/domain";
import { employeeHistory, listEmployees } from "@/services/workspace";
import { WorkspaceSkeleton } from "@/components/ui/workspace-skeleton";
import type { Database } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Performance" };

export default async function EmployeePage() {
  const { profile, db } = await pageSession("employee");
  const employee = (await listEmployees(db)).find(({ profile_id }) => profile_id === profile.id);
  return <Shell profile={profile} employeeCode={employee?.employee_code}>{employee
    ? <Suspense fallback={<WorkspaceSkeleton section="profile" />}><EmployeeHistory db={db} employee={employee} /></Suspense>
    : <section className="card"><Empty title="Your profile is being set up">Ask your workspace manager to connect your account to your employee record.</Empty></section>}
  </Shell>;
}

async function EmployeeHistory({ db, employee }: { db: Database; employee: Employee }) {
  const reviews = await employeeHistory(db, employee.id);
  return <EmployeePerformance {...{ employee, reviews }} month={currentMonth()} base="/employee" manager={false} sample={false} />;
}
