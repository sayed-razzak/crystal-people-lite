import { z } from "zod";

export const dimensions = [
  { key: "output_quality", label: "Output Quality", description: "Accuracy, reliability, and care in day-to-day work.", color: "#2563eb" },
  { key: "attendance", label: "Attendance", description: "Punctuality, reliability, and adherence to scheduled shifts.", color: "#0d9488" },
  { key: "teamwork", label: "Teamwork", description: "Communication, collaboration, and support for colleagues.", color: "#8b5cf6" },
] as const;

export const ratingLabels = [
  "Needs Significant Improvement", "Needs Improvement", "Meets Expectations", "Exceeds Expectations", "Outstanding",
];

export const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])(?:-01)?$/).transform((month) => month.slice(0, 7) + "-01");
export const scoresSchema = z.object({
  output_quality: z.number().int().min(1).max(5),
  attendance: z.number().int().min(1).max(5),
  teamwork: z.number().int().min(1).max(5),
});
export const reviewInputSchema = scoresSchema.extend({
  employee_id: z.uuid(),
  review_month: monthSchema,
  comment: z.string().trim().min(1, "Enter written feedback.").max(2000),
});
export const reviewEditSchema = scoresSchema.extend({
  comment: reviewInputSchema.shape.comment,
  version: z.iso.datetime({ offset: true }),
});

export type Scores = z.infer<typeof scoresSchema>;
export type Role = "manager" | "employee";
export type Profile = { id: string; full_name: string; role: Role };
export type Employee = {
  id: string; profile_id: string; employee_code: string; full_name: string;
  department: string; designation: string; is_active: boolean;
};
export type Review = Scores & {
  id: string; employee_id: string; review_month: string; comment: string; created_at: string; updated_at: string;
};
export type ReviewScore = Scores & Pick<Review, "id" | "employee_id" | "review_month" | "updated_at">;
export type ReviewActivity = { review_id: string; action: "created" | "updated"; created_at: string };
export type Query = Record<string, string | string[] | undefined>;

export function currentMonth() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit",
  }).format(new Date()) + "-01";
}

export function selectedMonth(value: unknown, fallback = currentMonth()) {
  const month = monthSchema.safeParse(value);
  return month.success ? month.data : fallback;
}

export function shiftMonth(month: string, offset: number) {
  const date = new Date(month + "T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 10);
}

export function monthLabel(month: string, short = false) {
  return new Intl.DateTimeFormat("en", { month: short ? "short" : "long", year: short ? undefined : "numeric", timeZone: "UTC" }).format(new Date(month + "T00:00:00Z"));
}

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

export function overall(scores: Scores) {
  return (scores.output_quality + scores.attendance + scores.teamwork) / 3;
}

export function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
}
