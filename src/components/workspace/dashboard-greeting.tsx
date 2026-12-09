import { CalendarDays } from "lucide-react";
import { dashboardWelcome } from "@/lib/domain";
import type { ReactNode } from "react";

export function DashboardGreeting({ name, children }: { name: string; children: ReactNode }) {
  const now = new Date();
  const { greeting, date } = dashboardWelcome(name, now);
  return <div className="dashboard-greeting">
    <p className="greeting-date"><CalendarDays size={15} aria-hidden="true" /><time dateTime={now.toISOString()}>{date}</time></p>
    <h2>{greeting}</h2>
    <p className="greeting-message">{children}</p>
  </div>;
}
