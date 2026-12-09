import { redirect } from "next/navigation";
import { Shell } from "@/components/layout/shell";
import { ManagerPages } from "@/components/workspace/manager-pages";
import { EmployeePerformance } from "@/components/workspace/employee";
import { currentMonth, type Query } from "@/lib/domain";
import { selectedMonth } from "@/lib/review-validation";
import { makeSampleData, sampleManager } from "@/lib/sample";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Read-only Sample" };

export default async function SamplePage({ params, searchParams }: {
  params: Promise<{ segments?: string[] }>; searchParams: Promise<Query>;
}) {
  const { segments } = await params;
  if (!segments?.length) redirect("/sample/dashboard");
  if (segments.length === 1 && segments[0] === "employee") {
    const latest = currentMonth();
    const month = selectedMonth(process.env.DEMO_REVIEW_MONTH, latest);
    const { employees, reviews } = makeSampleData(month <= latest ? month : latest);
    const employee = employees[0];
    const profile = { id: employee.profile_id, full_name: employee.full_name, role: "employee" as const };
    return <Shell profile={profile} employeeCode={employee.employee_code} sample><EmployeePerformance employee={employee} month={month} base="/sample" manager={false} sample
      reviews={reviews.filter(({ employee_id }) => employee_id === employee.id).sort((a, b) => b.review_month.localeCompare(a.review_month))} /></Shell>;
  }
  return <Shell profile={sampleManager} sample><ManagerPages segments={segments} search={await searchParams} profile={sampleManager} /></Shell>;
}
import type { Metadata } from "next";
