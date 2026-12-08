import { dimensions, monthLabel, overall, shiftMonth, type Employee, type ReviewScore, type Scores } from "./domain";

export function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function percentage(completed: number, total: number) {
  return total ? Math.round(completed * 100 / total) : 0;
}

export function monthStats(employees: Employee[], reviews: ReviewScore[], month: string) {
  const active = employees.filter((employee) => employee.is_active);
  const ids = new Set(active.map((employee) => employee.id));
  const completed = reviews.filter((review) => review.review_month === month && ids.has(review.employee_id));
  const reviewed = new Set(completed.map((review) => review.employee_id));
  return {
    total: active.length, completed, pending: active.filter((employee) => !reviewed.has(employee.id)),
    percent: percentage(completed.length, active.length),
    average: average(completed.map(overall)),
    output_quality: average(completed.map((review) => review.output_quality)),
    attendance: average(completed.map((review) => review.attendance)),
    teamwork: average(completed.map((review) => review.teamwork)),
  };
}

export function teamTrend(employees: Employee[], reviews: ReviewScore[], month: string, count = 6) {
  return Array.from({ length: count }, (_, index) => {
    const date = shiftMonth(month, index - count + 1);
    const stats = monthStats(employees, reviews, date);
    return {
      month: monthLabel(date, true), date, overall: stats.average,
      output_quality: stats.output_quality, attendance: stats.attendance, teamwork: stats.teamwork,
    };
  });
}

export function departmentStats(employees: Employee[], reviews: ReviewScore[], month: string) {
  return [...new Set(employees.map((employee) => employee.department))].sort().map((department) => ({
    department, ...monthStats(employees.filter((employee) => employee.department === department), reviews, month),
  }));
}

export function ratingDistribution(reviews: Scores[]) {
  return Array.from({ length: 5 }, (_, index) => ({
    rating: index + 1,
    count: reviews.reduce((total, review) => total + dimensions.filter(({ key }) => review[key] === index + 1).length, 0),
  }));
}
