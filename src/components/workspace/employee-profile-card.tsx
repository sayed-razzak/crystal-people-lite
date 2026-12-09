import type { ReactNode } from "react";
import type { Employee } from "@/lib/domain";
import { DepartmentLabel } from "@/components/ui/department-icon";
import { ProfileAvatar } from "@/components/ui/profile-avatar";

export function EmployeeProfileCard({ employee, children, compact = false }: {
  employee: Employee; children?: ReactNode; compact?: boolean;
}) {
  return <section className={`card employee-banner${compact ? " employee-banner-compact" : ""}`}>
    <ProfileAvatar employeeCode={employee.employee_code} size={compact ? 52 : 76} />
    <div className="profile-details">
      <h2>{employee.full_name}</h2>
      <p>{employee.designation} <span className="profile-code">· {employee.employee_code}</span></p>
      <DepartmentLabel department={employee.department} />
    </div>
    {children && <div className="profile-actions">{children}</div>}
  </section>;
}
