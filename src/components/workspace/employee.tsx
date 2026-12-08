import Link from "next/link";
import { ArrowLeft, ClipboardCheck, Target, TrendingUp } from "lucide-react";
import { dimensions, dateLabel, monthLabel, overall, shiftMonth, type Employee, type Review } from "@/lib/domain";
import { Avatar, Badge, Empty, Metric, PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { PerformanceChart } from "@/components/ui/performance-chart";
import { Insights } from "./insights";
import { reviewUrl } from "./dashboard";

export function EmployeePerformance({ employee, reviews, manager, sample, month, base }: {
  employee: Employee; reviews: Review[]; manager: boolean; sample: boolean; month: string; base: string;
}) {
  const latest = reviews[0];
  const prior = latest && reviews.find((review) => review.review_month === shiftMonth(latest.review_month, -1));
  const change = latest && prior ? +(overall(latest) - overall(prior)).toFixed(2) : null;
  const current = reviews.find((review) => review.review_month === month);
  const trend = latest ? Array.from({ length: 6 }, (_, index) => {
    const date = shiftMonth(latest.review_month, index - 5);
    const review = reviews.find(({ review_month }) => review_month === date);
    return { date, month: monthLabel(date, true), overall: review ? overall(review) : null };
  }) : [];
  return <>
    {manager && <Link href={`${base}/employees?month=${month.slice(0, 7)}`} className="back-link"><ArrowLeft size={16} /> Back to employees</Link>}
    <PageHeading title={manager ? employee.full_name : `Your performance, ${employee.full_name.split(" ")[0]}`}
      description={manager ? `${employee.employee_code} · ${employee.designation}` : "See your monthly scores, manager feedback, and progress over time."}>
      {manager && (employee.is_active || current) && <Button asChild><Link href={reviewUrl(base, employee.id, month)}>{current ? "View review" : "Start review"}</Link></Button>}
    </PageHeading>
    <section className="card employee-banner">
      <Avatar name={employee.full_name} tone={2} /><div><h2>{employee.full_name}</h2><p>{employee.department} · {employee.designation}</p></div>
      {manager ? <Badge tone={current ? "green" : "amber"}>{monthLabel(month)} · {current ? "Completed" : employee.is_active ? "Pending" : "Inactive"}</Badge>
        : latest && <Badge tone="blue">Latest review · {monthLabel(latest.review_month)}</Badge>}
    </section>
    <div className="metrics-grid three">
      <Metric icon={Target} tone="blue" label="Latest overall score" value={latest ? <>{overall(latest).toFixed(2)} <small>/ 5</small></> : "—"}>{latest ? monthLabel(latest.review_month) : "No reviews recorded yet"}</Metric>
      <Metric icon={ClipboardCheck} tone="green" label="Reviews received" value={reviews.length}>Recorded monthly reviews</Metric>
      <Metric icon={TrendingUp} tone="purple" label="Monthly change" value={change == null ? "—" : `${change > 0 ? "+" : ""}${change.toFixed(2)}`}>{change === null ? "Prior-month comparison unavailable" : "Compared with the previous month"}</Metric>
    </div>
    {latest && <div className="dashboard-grid employee-grid">
      <section className="card chart-card"><div className="section-header"><div><h2>Performance trend</h2><p>Recorded overall scores by month</p></div></div><PerformanceChart data={trend} single /></section>
      <section className="card form-card"><div className="section-header"><div><h2>Latest breakdown</h2><p>{monthLabel(latest.review_month)}</p></div></div>
        <ul className="breakdown">{dimensions.map(({ key, label, color }) => <li key={key}><div><span>{label}</span><strong>{latest[key]} / 5</strong></div><progress aria-label={label} value={latest[key]} max={5} style={{ accentColor: color }} /></li>)}</ul>
      </section>
    </div>}
    {!sample && reviews.length >= 2 && <Insights key={employee.id + month + reviews.slice(0, 3).map((review) => review.updated_at).join()} employeeId={manager ? employee.id : undefined} month={month} />}
    <section className="card history-card" id="history">
      <div className="section-header"><div><h2>Performance history</h2><p>Monthly reviews, most recent first</p></div></div>
      {reviews.length ? <ol className="timeline">{reviews.map((review) => <li key={review.id}>
        <div className="timeline-heading"><div><h3>{monthLabel(review.review_month)}</h3><time dateTime={review.created_at}>Reviewed {dateLabel(review.created_at)}</time></div><Badge tone="blue">{overall(review).toFixed(2)} / 5 overall</Badge></div>
        <dl className="score-chips">{dimensions.map(({ key, label }) => <div key={key}><dt>{label}</dt><dd>{review[key]} / 5</dd></div>)}</dl>
        <p className="feedback">{review.comment}</p>
      </li>)}</ol> : <Empty title="No previous reviews">Submitted reviews will appear here when they are available.</Empty>}
    </section>
  </>;
}
