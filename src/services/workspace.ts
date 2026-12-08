import "server-only";
import { currentMonth, type Employee, type Review, type ReviewActivity, type ReviewScore } from "@/lib/domain";
import { AppError } from "@/lib/http";
import type { Database } from "@/lib/supabase";

const scoreColumns = "id,employee_id,review_month,output_quality,attendance,teamwork,updated_at";
const fullColumns = scoreColumns + ",comment,created_at";
const employeeColumns = "id,profile_id,employee_code,designation,is_active, profiles!employees_profile_id_fkey(full_name),departments(name)";

export async function listEmployees(db: Database) {
  const { data, error } = await db.from("employees").select(employeeColumns).order("employee_code");
  if (error) throw new AppError(503, "EMPLOYEES_UNAVAILABLE", "Could not load employee records.");
  return (data as unknown as Array<Omit<Employee, "full_name" | "department"> & {
    profiles: { full_name: string } | null; departments: { name: string } | null;
  }>).map(({ profiles, departments, ...employee }) => ({
    ...employee, full_name: profiles?.full_name ?? employee.employee_code, department: departments?.name ?? "Unassigned",
  })).sort((first, second) => first.full_name.localeCompare(second.full_name));
}

export async function reviewScores(db: Database, start?: string, end?: string): Promise<ReviewScore[]> {
  let query = db.from("monthly_reviews").select(scoreColumns).order("review_month", { ascending: false }).order("id").limit(1000);
  if (start) query = query.gte("review_month", start);
  if (end) query = query.lte("review_month", end);
  const { data, error } = await query;
  if (error) throw new AppError(503, "REVIEWS_UNAVAILABLE", "Could not load review scores.");
  return data as unknown as ReviewScore[];
}

export async function employeeHistory(db: Database, employeeId: string, limit = 120, throughMonth?: string) {
  let query = db.from("monthly_reviews").select(fullColumns).eq("employee_id", employeeId);
  if (throughMonth) query = query.lte("review_month", throughMonth);
  const { data, error } = await query.order("review_month", { ascending: false }).limit(limit);
  if (error) throw new AppError(503, "REVIEWS_UNAVAILABLE", "Could not load review history.");
  return data as unknown as Review[];
}

export async function reportReviews(db: Database, month: string) {
  const { data, error } = await db.from("monthly_reviews").select(fullColumns)
    .eq("review_month", month).order("employee_id");
  if (error) throw new AppError(503, "REVIEWS_UNAVAILABLE", "Could not load the report.");
  return data as unknown as Review[];
}

export async function recentActivity(db: Database) {
  const { data, error } = await db.from("review_audit_logs").select("review_id,action,created_at").order("created_at", { ascending: false }).limit(6);
  if (error) throw new AppError(503, "ACTIVITY_UNAVAILABLE", "Could not load review activity.");
  const activity = data as unknown as ReviewActivity[];
  if (activity.length === 0) return [];
  const { data: reviews, error: reviewsError } = await db.from("monthly_reviews").select(scoreColumns).in("id", activity.map((item) => item.review_id));
  if (reviewsError) throw new AppError(503, "ACTIVITY_UNAVAILABLE", "Could not load review activity.");
  return activity.flatMap((event) => {
    const review = (reviews as unknown as ReviewScore[]).find((item) => item.id === event.review_id);
    return review ? [{ ...event, review }] : [];
  });
}

export function assertReviewMonth(month: string) {
  if (month > currentMonth()) throw new AppError(400, "FUTURE_MONTH", "Choose this month or an earlier month.");
}

export function reviewWriteError(error: { code: string }): never {
  if (error.code === "23505") throw new AppError(409, "REVIEW_ALREADY_EXISTS", "A review already exists for this employee and month. Open the saved review to edit it.");
  if (error.code === "42501") throw new AppError(403, "FORBIDDEN", "You cannot change this employee’s review.");
  if (error.code === "23514") throw new AppError(400, "INVALID_REVIEW", "Check the month, ratings, and feedback.");
  throw new AppError(503, "SAVE_FAILED", "Could not save the review. Try again shortly.");
}
