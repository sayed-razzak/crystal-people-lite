import { Shell } from "@/components/layout/shell";
import { EmployeePerformance } from "@/components/workspace/employee";
import { Empty } from "@/components/ui/common";
import { pageSession } from "@/lib/auth";
import { currentMonth } from "@/lib/domain";
import { employeeHistory, listEmployees } from "@/services/workspace";

export const dynamic = "force-dynamic";

export default async function EmployeePage() {
  const { profile, db } = await pageSession("employee");
  const employee = (await listEmployees(db)).find(({ profile_id }) => profile_id === profile.id);
  return <Shell profile={profile}>{employee
    ? <EmployeePerformance employee={employee} reviews={await employeeHistory(db, employee.id)} month={currentMonth()} base="/employee" manager={false} sample={false} />
    : <section className="card"><Empty title="Your profile is being set up">Ask your workspace manager to connect your account to your employee record.</Empty></section>}
  </Shell>;
}
