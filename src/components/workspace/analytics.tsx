import { ClipboardCheck, Download, Target, UsersRound } from "lucide-react";
import { departmentStats, monthStats, ratingDistribution, teamTrend } from "@/lib/analytics";
import type { Employee, ReviewScore } from "@/lib/domain";
import { MonthSelect } from "@/components/layout/filters";
import { PageHeading, Metric, Empty } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { PerformanceChart } from "@/components/ui/performance-chart";
import { DepartmentLabel } from "@/components/ui/department-icon";
import { DepartmentFilter, SheetsPanel, type SyncStatus } from "./report-actions";

export function Analytics({ employees, reviews, month, latest, department, sheetHref, lastSync, sample }: {
  employees: Employee[]; reviews: ReviewScore[]; month: string; latest: string; department: string;
  sheetHref?: string; lastSync?: SyncStatus; sample: boolean;
}) {
  const scoped = department ? employees.filter((employee) => employee.department === department) : employees;
  const stats = monthStats(scoped, reviews, month);
  const distribution = ratingDistribution(stats.completed);
  const max = Math.max(1, ...distribution.map(({ count }) => count));
  const query = new URLSearchParams({ month: month.slice(0, 7), ...(department ? { department } : {}) });
  const csvHref = `${sample ? "/sample/report.csv" : "/api/reports/csv"}?${query}`;
  return <>
    <PageHeading title="Analytics & reports" description="Track completion, compare departments, and export monthly records.">
      <MonthSelect value={month} latest={latest} />
      <DepartmentFilter departments={[...new Set(employees.map((employee) => employee.department))].sort()} value={department} />
      <div className="report-export-actions" role="group" aria-label="Report exports">
        <Button asChild variant="outline"><a href={csvHref} download><Download size={17} /> Download CSV</a></Button>
        <SheetsPanel key={month} month={month} href={sheetHref} last={lastSync} sample={sample} />
      </div>
    </PageHeading>
    <div className="metrics-grid three">
      <Metric icon={ClipboardCheck} tone="green" label="Monthly completion" value={stats.total ? `${stats.percent}%` : "—"}>{stats.completed.length} of {stats.total} active employees reviewed</Metric>
      <Metric icon={Target} tone="purple" label="Avg. performance" value={stats.average == null ? "—" : <>{stats.average.toFixed(2)} <small>/ 5</small></>}>Based on {stats.completed.length} completed {stats.completed.length === 1 ? "review" : "reviews"}</Metric>
      <Metric icon={UsersRound} tone="blue" label="Reviews pending" value={stats.pending.length}>Within the selected scope</Metric>
    </div>
    <div className="dashboard-grid">
      <section className="card chart-card"><div className="section-header"><div><h2>Performance trends</h2><p>Average ratings across the last six months</p></div></div><PerformanceChart data={teamTrend(scoped, reviews, month)} /></section>
      <section className="card form-card"><div className="section-header"><div><h2>Rating distribution</h2><p>Recorded scores across all three dimensions</p></div></div>
        {stats.completed.length ? <ul className="distribution">{distribution.map(({ rating, count }) => <li key={rating}><span>{rating} / 5</span><progress value={count} max={max} aria-label={`Rating ${rating}: ${count} scores`} /><strong>{count}</strong></li>)}</ul>
          : <Empty title="No recorded scores">Ratings will appear after reviews are submitted.</Empty>}
      </section>
    </div>
    <section className="card directory">
      <div className="section-header"><div><h2>Department comparison</h2><p>Completion and average scores for the selected month</p></div></div>
      <div className="table-scroll comparison" tabIndex={0} role="region" aria-label="Department comparison table"><table><thead><tr><th>Department</th><th>Completion</th><th>Output quality</th><th>Attendance</th><th>Teamwork</th><th>Overall</th></tr></thead>
        <tbody>{departmentStats(scoped, reviews, month).map((row) => <tr key={row.department}><th scope="row"><DepartmentLabel department={row.department} /></th>
          <td>{row.completed.length}/{row.total} · {row.percent}%</td><td>{row.output_quality?.toFixed(2) ?? "—"}</td>
          <td>{row.attendance?.toFixed(2) ?? "—"}</td><td>{row.teamwork?.toFixed(2) ?? "—"}</td><td>{row.average?.toFixed(2) ?? "—"}</td></tr>)}</tbody>
      </table></div>
    </section>
  </>;
}
