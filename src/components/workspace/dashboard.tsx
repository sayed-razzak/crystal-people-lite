import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronRight, ClipboardCheck, Clock3, Plus, Target, UsersRound } from "lucide-react";
import { monthStats, teamTrend } from "@/lib/analytics";
import { dateLabel, monthLabel, overall, shiftMonth, type Employee, type Profile, type ReviewActivity, type ReviewScore } from "@/lib/domain";
import { MonthSelect } from "@/components/layout/filters";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Empty, Metric, PageHeading } from "@/components/ui/common";
import { OverviewChart } from "@/components/ui/overview-chart";

export function reviewUrl(base: string, employee: string, month: string) {
  return `${base}/reviews?employee=${employee}&month=${month.slice(0, 7)}`;
}

export function Dashboard({ base, profile, employees, reviews, activity, month, latest }: {
  base: string; profile: Profile; employees: Employee[]; reviews: ReviewScore[]; month: string; latest: string;
  activity: (ReviewActivity & { review: ReviewScore })[];
}) {
  const stats = monthStats(employees, reviews, month);
  const previous = monthStats(employees, reviews, shiftMonth(month, -1));
  const change = stats.average == null || previous.average == null ? null : Number((stats.average - previous.average).toFixed(2));
  const monthName = monthLabel(month);
  return <>
    <PageHeading title="Team overview" description={`Welcome back, ${profile.full_name.split(" ")[0]}. Here’s how your team is doing this month.`}>
      <MonthSelect value={month} latest={latest} />
      <Button asChild><Link href={`${base}/reviews?month=${month.slice(0, 7)}`}><Plus size={18} /> New review</Link></Button>
    </PageHeading>
    <section className="cycle-card" aria-labelledby="cycle-heading">
      <div className="cycle-copy">
        <span className="cycle-icon"><CalendarDays size={23} strokeWidth={1.75} /></span>
        <div><p className="cycle-eyebrow">MONTHLY REVIEW CYCLE</p><h2 id="cycle-heading">{monthName}</h2><p>{stats.total ? `${stats.completed.length} of ${stats.total} employees reviewed` : "No active employees assigned"}</p></div>
      </div>
      <div className="cycle-progress">
        <div className="cycle-progress-label"><span>Review progress</span><strong>{stats.percent}%</strong></div>
        <progress max={100} value={stats.percent} aria-label="Monthly review progress" />
        <p>{stats.pending.length ? `${stats.pending.length} ${stats.pending.length === 1 ? "review" : "reviews"} remaining` : stats.total ? "All reviews complete" : "No reviews scheduled"}</p>
      </div>
    </section>
    <div className="metrics-grid">
      <Metric icon={UsersRound} tone="blue" label="Total employees" value={stats.total}>Active team members</Metric>
      <Metric icon={ClipboardCheck} tone="green" label="Reviews completed" value={stats.completed.length}><span className="metric-positive">{stats.percent}%</span> of this month’s reviews</Metric>
      <Metric icon={Clock3} tone="amber" label="Pending reviews" value={stats.pending.length}>Awaiting submission</Metric>
      <Metric icon={Target} tone="purple" label="Avg. performance" value={<>{stats.average?.toFixed(2) ?? "—"}{stats.average != null && <small> / 5</small>}</>}>
        {change === null ? "Based on recorded reviews" : change === 0 ? "Unchanged vs. prior month" : <><span className={change > 0 ? "metric-positive" : "metric-negative"}>{change > 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{change > 0 ? "+" : ""}{change.toFixed(2)}</span> vs. prior month</>}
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
          <ul className="people-list">{stats.pending.slice(0, 4).map((employee, index) => <li key={employee.id}>
            <Avatar name={employee.full_name} tone={index + 1} /><div className="person-name"><strong>{employee.full_name}</strong><span>{employee.department}</span></div>
            <Link prefetch={false} className="row-action" href={reviewUrl(base, employee.id, month)} aria-label={`Start review for ${employee.full_name}`}>Start review <ChevronRight size={14} /></Link>
          </li>)}</ul>
          <Link className="panel-link" href={`${base}/employees?status=pending&month=${month.slice(0, 7)}`}>View all pending reviews <ArrowRight size={15} /></Link>
        </> : <Empty title="You’re all caught up">There are no pending reviews for {monthName}.</Empty>}
      </section>
    </div>
    <section className="card activity-card">
      <div className="section-header"><div><h2>Recent activity</h2><p>Latest review submissions and updates across your team</p></div></div>
      {activity.length ? <ul className="activity-list">{activity.map((event) => {
        const employee = employees.find(({ id }) => id === event.review.employee_id);
        return <li key={event.review_id + event.action + event.created_at}><span className="activity-icon"><Check size={16} /></span>
          <div><Link prefetch={false} href={reviewUrl(base, event.review.employee_id, event.review.review_month)}>{employee?.full_name ?? "Employee"}</Link><span> · {monthLabel(event.review.review_month)} review {event.action === "created" ? "submitted" : "updated"}</span></div>
          <span className="activity-score">{overall(event.review).toFixed(2)} / 5</span><time dateTime={event.created_at}>{dateLabel(event.created_at)}</time>
        </li>;
      })}</ul> : <Empty title="No review activity yet">Submitted reviews will appear here.</Empty>}
    </section>
  </>;
}
