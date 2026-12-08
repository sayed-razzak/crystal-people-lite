import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { monthSchema } from "@/lib/review-validation";
import { failResponse } from "@/lib/http";
import { listEmployees, reportReviews } from "@/services/workspace";
import { reviewHeader, reviewRows, toCsv } from "@/services/report-data";

export async function GET(request: Request) {
  try {
    const { db } = await apiSession("manager");
    const params = new URL(request.url).searchParams;
    const month = monthSchema.parse(params.get("month"));
    const department = z.string().max(120).parse(params.get("department") ?? "");
    const [employees, reviews] = await Promise.all([listEmployees(db), reportReviews(db, month)]);
    const scoped = department ? employees.filter((employee) => employee.department === department) : employees;
    return new Response(toCsv([reviewHeader, ...reviewRows(scoped, reviews)]), { headers: {
      "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="crystal-people-reviews-${month.slice(0, 7)}.csv"`,
    } });
  } catch (error) { return failResponse(error); }
}
