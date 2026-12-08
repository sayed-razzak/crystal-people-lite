import { departmentStats, monthStats } from "@/lib/analytics";
import { overall, type Employee, type Review } from "@/lib/domain";

export type Cell = string | number;
export const reviewHeader = ["Employee ID", "Employee Name", "Department", "Review Month", "Output Quality", "Attendance", "Teamwork", "Overall Score", "Manager Feedback", "Review Date"];

export function reviewRows(employees: Employee[], reviews: Review[], timestamp: "created_at" | "updated_at" = "created_at"): Cell[][] {
  const roster = new Map(employees.map((employee) => [employee.id, employee]));
  return [...reviews].sort((a, b) => (roster.get(a.employee_id)?.employee_code ?? "").localeCompare(roster.get(b.employee_id)?.employee_code ?? "")).flatMap((review) => {
    const employee = roster.get(review.employee_id);
    if (!employee) return [];
    return [[employee.employee_code, employee.full_name, employee.department, review.review_month.slice(0, 7),
      review.output_quality, review.attendance, review.teamwork, +overall(review).toFixed(2), review.comment, review[timestamp]]];
  });
}

export function escapeCsv(value: Cell) {
  const text = String(value);
  const safe = typeof value === "string" && /^(?:[\s\p{Cf}]*[=+@\-]|[\t\r\n])/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function toCsv(rows: Cell[][]) {
  return "\ufeff" + rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n") + "\r\n";
}

export function sheetSnapshot(employees: Employee[], reviews: Review[], month: string, syncedAt: string) {
  const stats = monthStats(employees, reviews, month);
  const period = month.slice(0, 7);
  const round = (value: number | null) => value === null ? "" : +value.toFixed(2);
  const rows = reviewRows(employees, reviews, "updated_at");
  return {
    count: rows.length,
    tabs: [
      { title: "Monthly Reviews", rows: [[...reviewHeader.slice(0, -1), "Last Updated"], ...rows], widths: [105, 155, 185, 110, 100, 100, 100, 100, 440, 185] },
      { title: "Department Summary", rows: [
        ["Department", "Review Month", "Total Employees", "Reviews Completed", "Reviews Pending", "Completion Percentage", "Average Output Quality", "Average Attendance", "Average Teamwork", "Overall Average"],
        ...departmentStats(employees, reviews, month).map((row) => [
          row.department, period, row.total, row.completed.length, row.pending.length, row.percent / 100,
          round(row.output_quality), round(row.attendance), round(row.teamwork), round(row.average),
        ]),
      ], widths: [200, 110, 125, 145, 135, 165, 175, 145, 145, 140] },
      { title: "Review Progress", rows: [
        ["Review Month", "Total Employees", "Completed Reviews", "Pending Reviews", "Completion Percentage", "Last Synced At"],
        [period, stats.total, stats.completed.length, stats.pending.length, stats.percent / 100, syncedAt],
      ], widths: [115, 130, 145, 140, 165, 185] },
    ],
  };
}

export function rawCell(value: Cell) {
  return value === "" ? {} : { userEnteredValue: typeof value === "number" ? { numberValue: value } : { stringValue: value } };
}
