import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, ChevronRight, CircleCheck, ClipboardCheck, Clock3, Plus, Target, UsersRound } from "lucide-react";
import { monthStats, teamTrend } from "@/lib/analytics";
import { dateLabel, monthLabel, overall, type Employee, type Profile, type ReviewActivity, type ReviewScore } from "@/lib/domain";
import { MonthSelect } from "@/components/layout/filters";
import { Button } from "@/components/ui/button";
import { Badge, Empty, Metric, PageHeading } from "@/components/ui/common";
import { OverviewChart } from "@/components/ui/overview-chart";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { EntranceMotion } from "@/components/ui/entrance-motion";
import { DashboardGreeting } from "./dashboard-greeting";
import { Copilot } from "./copilot";

export function reviewUrl(base: string, employee: string, month: string) {
  return `${base}/reviews?employee=${employee}&month=${month.slice(0, 7)}`;
}

export function Dashboard({ base, profile, employees, reviews, activity, month, latest, sample }: {
  base: string; profile: Profile; employees: Employee[]; reviews: ReviewScore[]; month: string; latest: string; sample: boolean;
  activity: (ReviewActivity & { review: ReviewScore })[];
}) {
  const stats = monthStats(employees, reviews, month);
  const monthName = monthLabel(month);
  const directory = `${base}/employees?month=${month.slice(0, 7)}`;
  const message = !stats.total ? "Review progress will appear when employees are assigned to your team."
    : !stats.pending.length ? "All monthly reviews are complete. Thank you for keeping your team on track."
      : stats.completed.length ? "Your team’s monthly reviews are in progress."
        : "Start the monthly check-ins to give your team timely feedback.";
  const employeesById = new Map(employees.map((employee) => [employee.id, employee]));
  return <>
    <PageHeading title="Team overview">
      <MonthSelect value={month} latest={latest} />
      <Button asChild><Link href={`${base}/reviews?month=${month.slice(0, 7)}`}><Plus size={18} /> New review</Link></Button>
    </PageHeading>
    <section className="cycle-card" aria-label="Monthly review progress">
      <DashboardGreeting name={profile.full_name}>{message}</DashboardGreeting>
      <div className="cycle-progress">
        <div className="cycle-progress-label"><span><CalendarDays size={15} aria-hidden="true" /> {monthName}</span><strong>{stats.percent}%</strong></div>
        <progress className="sr-only" max={100} value={stats.percent} aria-label="Monthly review completion" />
        <div className="cycle-meter" aria-hidden="true"><span style={{ transform: `scaleX(${stats.percent / 100})` }} /></div>
        <div className="cycle-progress-detail"><span>{stats.completed.length} of {stats.total} reviewed</span><span>{stats.pending.length} pending</span></div>
      </div>
    </section>
    <div className="metrics-grid">
      <Metric icon={UsersRound} tone="blue" label="Total employees" value={stats.total} href={directory + "&status=active"}>Active team members</Metric>
      <Metric icon={ClipboardCheck} tone="green" label="Reviews completed" value={stats.completed.length} href={directory + "&status=completed"}><span className="metric-positive">{stats.percent}%</span> of eligible employees</Metric>
      <Metric icon={Clock3} tone="amber" label="Pending reviews" value={stats.pending.length} href={directory + "&status=pending"}>Awaiting submission</Metric>
      <Metric icon={Target} tone="purple" label="Avg. performance" value={<>{stats.average?.toFixed(2) ?? "—"}{stats.average != null && <small> / 5</small>}</>}>
        Based on {stats.completed.length} completed {stats.completed.length === 1 ? "review" : "reviews"}
      </Metric>
    </div>
    <div className="dashboard-grid">
      <section className="card chart-card">
        <div className="section-header"><div><h2>Team performance</h2><p>Average ratings across the last six months</p></div><span className="subtle-pill">6 months</span></div>
        <OverviewChart data={teamTrend(employees, reviews, month)} />
      </section>
      <section className="card pending-card">
        <div className="section-header"><div><h2>Pending reviews</h2><p>Employees awaiting a monthly review</p></div><Badge tone="amber">{stats.pending.length} pending</Badge></div>
        {stats.pending.length ? <>
          <ul className="people-list">{stats.pending.slice(0, 4).map((employee) => <li key={employee.id}>
            <ProfileAvatar employeeCode={employee.employee_code} size={40} /><div className="person-name"><strong>{employee.full_name}</strong><span>{employee.department}</span></div>
            <Link prefetch={false} className="row-action" href={reviewUrl(base, employee.id, month)} aria-label={`Start review for ${employee.full_name}`}>Start review <ChevronRight size={14} /></Link>
          </li>)}</ul>
          <Link className="panel-link" href={directory + "&status=pending"} prefetch={false}>View all pending reviews <ArrowRight size={15} /></Link>
        </> : stats.total ? <Empty icon={CircleCheck} title="You’re all caught up">All employees have been reviewed for {monthName}.</Empty>
          : <Empty icon={UsersRound} title="No active employees">Review progress will appear when an employee is assigned.</Empty>}
      </section>
    </div>
    <section className="card activity-card">
      <div className="section-header"><div><h2>Recent activity</h2><p>Latest review submissions and updates across your team</p></div></div>
      {activity.length ? <ul className="activity-list">{activity.map((event) => {
        const employee = employeesById.get(event.review.employee_id);
        return <li key={event.review_id + event.action + event.created_at}>
          <ProfileAvatar employeeCode={employee?.employee_code} />
          <div className="activity-description"><Link prefetch={false} href={reviewUrl(base, event.review.employee_id, event.review.review_month)}>{employee?.full_name ?? "Employee"}</Link>
            <span>{monthLabel(event.review.review_month)} review {event.action === "created" ? "submitted" : "updated"}</span></div>
          <span className="activity-score">{overall(event.review).toFixed(2)} / 5</span><time dateTime={event.created_at}>{dateLabel(event.created_at)}</time>
        </li>;
      })}</ul> : <Empty title="No review activity yet">Submitted reviews will appear here.</Empty>}
    </section>
    {!sample && <details className="card manager-guide">
      <summary><ClipboardCheck size={17} aria-hidden="true" /> Quick start <ChevronDown size={15} aria-hidden="true" /></summary>
      <ol>
        <li><Link prefetch={false} href={directory + "&status=pending"}>Open the pending list</Link> and select a review for {monthName}.</li>
        <li>Enter three ratings and your feedback. Use the Coach or Consistency Auditor on your draft if available.</li>
        <li><Link prefetch={false} href={directory}>Open an employee profile</Link> to see published reviews in their timeline.</li>
        <li><Link prefetch={false} href={`${base}/analytics?month=${month.slice(0, 7)}`}>Open reporting</Link> to download the CSV or sync to Google Sheets.</li>
      </ol>
    </details>}
    {!sample && <Copilot key={month} {...{ month, latest, sample }} floating />}
    {!sample && <EntranceMotion scope="overview" />}
  </>;
}
