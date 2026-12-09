import { Building2, ClipboardList, Handshake, Monitor, Package, Truck, Wallet, Wrench } from "lucide-react";
import { demoDepartments } from "@/lib/demo-roster";

const departments = {
  [demoDepartments.operations]: { icon: Truck, tone: "blue" },
  [demoDepartments.engineering]: { icon: Wrench, tone: "teal" },
  [demoDepartments.finance]: { icon: Wallet, tone: "green" },
  [demoDepartments.technology]: { icon: Monitor, tone: "purple" },
  [demoDepartments.administration]: { icon: ClipboardList, tone: "slate" },
  [demoDepartments.sales]: { icon: Handshake, tone: "amber" },
  [demoDepartments.procurement]: { icon: Package, tone: "sky" },
};

export function DepartmentIcon({ department }: { department: string }) {
  const metadata = Object.hasOwn(departments, department)
    ? departments[department as keyof typeof departments] : { icon: Building2, tone: "slate" };
  const Icon = metadata.icon;
  return <span className={`department-icon tone-${metadata.tone}`} aria-hidden="true"><Icon size={14} strokeWidth={1.8} /></span>;
}

export function DepartmentLabel({ department }: { department: string }) {
  return <span className="department-label"><DepartmentIcon department={department} />{department}</span>;
}
