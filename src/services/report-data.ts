import { departmentStats, monthStats } from "@/lib/analytics";
import { dateTimeLabel, overall, type Employee, type Review } from "@/lib/domain";

export type Cell = string | number;
export const reviewHeader = ["Employee ID", "Employee Name", "Department", "Review Month", "Output Quality", "Attendance", "Teamwork", "Overall Score", "Manager Feedback", "Review Date"];
export const monthlyReviewsTitle = "Monthly Reviews";
export const reviewProgressTitle = "Review Progress";
type ReviewRow = [string, string, string, string, number, number, number, number, string, string];

export function reviewRows(employees: Employee[], reviews: Review[], timestamp: "created_at" | "updated_at" = "created_at"): ReviewRow[] {
  const roster = new Map(employees.map((employee) => [employee.id, employee]));
  return [...reviews].sort((a, b) => (roster.get(a.employee_id)?.employee_code ?? "").localeCompare(roster.get(b.employee_id)?.employee_code ?? "")).flatMap((review): ReviewRow[] => {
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

export type SheetReport = { title: string; rows: Cell[][]; widths: number[]; detailHeader?: number };

export function sheetSnapshot(employees: Employee[], reviews: Review[], month: string, syncedAt: string): { count: number; tabs: SheetReport[] } {
  const selectedReviews = reviews.filter((review) => review.review_month === month);
  const stats = monthStats(employees, selectedReviews, month);
  const period = month.slice(0, 7);
  const round = (value: number | null) => value === null ? "" : +value.toFixed(2);
  const fraction = (completed: number, total: number) => total ? completed / total : 0;
  const indiaTime = (stamp: string) => dateTimeLabel(stamp).replace(" · ", ", ");
  const designations = new Map(employees.map((employee) => [employee.employee_code, employee.designation]));
  const rows = reviewRows(employees, selectedReviews, "updated_at").map(([code, name, department, period, quality, attendance, teamwork, score, feedback, updated]): Cell[] =>
    [code, name, department, designations.get(code) ?? "", period, quality, attendance, teamwork, score, feedback, indiaTime(updated)]);
  const completed = new Set(stats.completed.map((review) => review.employee_id));
  const active = employees.filter((employee) => employee.is_active).sort((a, b) => a.employee_code.localeCompare(b.employee_code));
  return {
    count: rows.length,
    tabs: [
      { title: monthlyReviewsTitle, rows: [
        [...reviewHeader.slice(0, 3), "Designation", ...reviewHeader.slice(3, -1), "Last Updated"], ...rows,
      ], widths: [110, 165, 210, 215, 115, 112, 100, 100, 112, 440, 208] },
      { title: "Department Summary", rows: [
        ["Department", "Review Month", "Total Employees", "Reviews Completed", "Reviews Pending", "Completion Percentage", "Average Output Quality", "Average Attendance", "Average Teamwork", "Overall Average"],
        ...departmentStats(employees, selectedReviews, month).map((row) => [
          row.department, period, row.total, row.completed.length, row.pending.length, fraction(row.completed.length, row.total),
          round(row.output_quality), round(row.attendance), round(row.teamwork), round(row.average),
        ]),
      ], widths: [200, 110, 125, 145, 135, 165, 175, 145, 145, 140] },
      { title: reviewProgressTitle, detailHeader: 3, rows: [
        ["Review Month", "Total Employees", "Completed Reviews", "Pending Reviews", "Completion Percentage", "Last Synced At"],
        [period, stats.total, stats.completed.length, stats.pending.length, fraction(stats.completed.length, stats.total), indiaTime(syncedAt)],
        [],
        ["Employee ID", "Employee Name", "Department", "Designation", "Review Status", "Review Month"],
        ...active.map((employee) => [employee.employee_code, employee.full_name, employee.department, employee.designation,
          completed.has(employee.id) ? "Completed" : "Pending", period]),
      ], widths: [115, 165, 215, 228, 166, 208] },
    ],
  };
}

export function rawCell(value: Cell) {
  return value === "" ? {} : { userEnteredValue: typeof value === "number" ? { numberValue: value } : { stringValue: value } };
}
