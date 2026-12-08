"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownAZ, ChevronRight, Filter, Search, UsersRound, X } from "lucide-react";
import { type Employee, type ReviewScore, monthLabel, overall } from "@/lib/domain";
import { MonthSelect } from "@/components/layout/filters";
import { Avatar, Badge, Empty, PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";

export function Directory({ base, employees, reviews, month, latest, initialStatus }: {
  base: string; employees: Employee[]; reviews: ReviewScore[]; month: string; latest: string; initialStatus: string;
}) {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [ascending, setAscending] = useState(true);
  const current = new Map(reviews.filter((review) => review.review_month === month).map((review) => [review.employee_id, review]));
  const latestScores = new Map<string, ReviewScore>();
  for (const review of reviews) {
    if (review.review_month > month) continue;
    const prior = latestScores.get(review.employee_id);
    if (!prior || prior.review_month < review.review_month) latestScores.set(review.employee_id, review);
  }
  const departments = [...new Set(employees.map((employee) => employee.department))].sort();
  const visible = employees.filter((employee) => {
    const matchesSearch = `${employee.full_name} ${employee.employee_code}`.toLowerCase().includes(search.trim().toLowerCase());
    const employeeStatus = !employee.is_active ? "inactive" : current.has(employee.id) ? "completed" : "pending";
    const matchesStatus = status === "active" ? employee.is_active : !status || status === employeeStatus;
    return matchesSearch && (!department || employee.department === department) && matchesStatus;
  }).sort((a, b) => a.full_name.localeCompare(b.full_name) * (ascending ? 1 : -1));

  function cells(employee: Employee) {
    const review = current.get(employee.id);
    const score = latestScores.get(employee.id);
    const detail = `${base}/employees/${employee.employee_code}?month=${month.slice(0, 7)}`;
    const action = `${base}/reviews?employee=${employee.id}&month=${month.slice(0, 7)}`;
    const label = !employee.is_active ? "Inactive" : review ? "Completed" : "Pending";
    return { review, detail, action, badge: <Badge tone={!employee.is_active ? "neutral" : review ? "green" : "amber"}>{label}</Badge>, score: score ? <>{overall(score).toFixed(2)} / 5 <small className="score-month">{monthLabel(score.review_month)}</small></> : "—" };
  }

  return <>
    <PageHeading title="Employees" description="Find your team members and see where each monthly review stands.">
      <MonthSelect value={month} latest={latest} />
    </PageHeading>
    <section className="card directory">
      <div className="section-header"><div><h2>Team directory</h2><p>{visible.length} of {employees.length} employees</p></div><span className="metric-icon tone-blue"><UsersRound size={19} /></span></div>
      <div className="filter-bar">
        <label className="search-field"><Search size={17} /><span className="sr-only">Search employees</span><input placeholder="Search by name or employee ID" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className="select-shell filter"><Filter size={15} /><span className="sr-only">Department</span><select value={department} onChange={(event) => setDepartment(event.target.value)}><option value="">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="select-shell filter"><span className="sr-only">Review status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="active">Active employees</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="inactive">Inactive</option></select></label>
        <Button variant="outline" size="icon" aria-label={ascending ? "Sort by name descending" : "Sort by name ascending"} onClick={() => setAscending(!ascending)}><ArrowDownAZ size={17} className={ascending ? "" : "reverse-icon"} /></Button>
        {(search || department || status || !ascending) && <Button variant="ghost" onClick={() => { setSearch(""); setDepartment(""); setStatus(""); setAscending(true); }}><X size={15} /> Clear filters</Button>}
      </div>
      {visible.length ? <>
        <div className="directory-table table-scroll"><table><thead><tr><th>Employee</th><th>Department</th><th>Review status</th><th>Latest score</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {visible.map((employee, index) => {
            const { detail, action, badge, review, score } = cells(employee);
            return <tr key={employee.id}><td><div className="table-person"><Avatar name={employee.full_name} tone={index} /><div><Link href={detail}>{employee.full_name}</Link><small>{employee.employee_code} · {employee.designation}</small></div></div></td>
              <td>{employee.department}</td><td>{badge}</td><td>{score}</td>
              <td>{(employee.is_active || review) && <Link className="row-action" href={action}>{review ? "View review" : "Start review"} <ChevronRight size={14} /></Link>}</td></tr>;
          })}
        </tbody></table></div>
        <ul className="directory-mobile">{visible.map((employee, index) => {
          const { detail, action, badge, review, score } = cells(employee);
          return <li key={employee.id}>
            <div className="table-person"><Avatar name={employee.full_name} tone={index} /><div><Link href={detail}>{employee.full_name}</Link><small>{employee.employee_code} · {employee.department}</small></div></div>
            <div className="mobile-row">{badge}<span>Latest score <strong>{score}</strong></span></div>
            {(employee.is_active || review) && <Link className="row-action" href={action}>{review ? "View review" : "Start review"} <ChevronRight size={14} /></Link>}
          </li>;
        })}</ul>
      </> : <Empty title="No employees found">Try a different search or clear your filters.</Empty>}
    </section>
  </>;
}
