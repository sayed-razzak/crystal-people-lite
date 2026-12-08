import { currentMonth } from "@/lib/domain";
import { selectedMonth } from "@/lib/review-validation";
import { makeSampleData } from "@/lib/sample";
import { reviewHeader, reviewRows, toCsv } from "@/services/report-data";

export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const latest = currentMonth();
  const demoMonth = selectedMonth(process.env.DEMO_REVIEW_MONTH, latest);
  const month = selectedMonth(query.get("month"), demoMonth);
  const department = query.get("department");
  const { employees, reviews } = makeSampleData(demoMonth <= latest ? demoMonth : latest);
  const rows = reviewRows(department ? employees.filter((employee) => employee.department === department) : employees,
    reviews.filter((review) => review.review_month === month));
  return new Response(toCsv([reviewHeader, ...rows]), { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store",
    "Content-Disposition": `attachment; filename="crystal-people-sample-${month.slice(0, 7)}.csv"`,
  } });
}
