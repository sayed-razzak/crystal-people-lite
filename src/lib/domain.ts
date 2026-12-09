import type { z } from "zod";
import type { scoresSchema } from "./review-validation";

export const dimensions = [
  { key: "output_quality", label: "Output Quality", description: "Accuracy, reliability, and care in day-to-day work.", color: "#2563eb" },
  { key: "attendance", label: "Attendance", description: "Punctuality, reliability, and adherence to scheduled shifts.", color: "#0d9488" },
  { key: "teamwork", label: "Teamwork", description: "Communication, collaboration, and support for colleagues.", color: "#8b5cf6" },
] as const;

export const ratingLabels = [
  "Needs Significant Improvement", "Needs Improvement", "Meets Expectations", "Exceeds Expectations", "Outstanding",
];

export type Scores = z.infer<typeof scoresSchema>;
export type Role = "manager" | "employee";
export type Profile = {
  id: string; full_name: string; role: Role;
  designation?: string | null; department?: string | null; avatar_key?: string | null;
};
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

const businessTimeZone = "Asia/Kolkata";
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: businessTimeZone });
const longDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: businessTimeZone });
const shortTime = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: businessTimeZone });
const businessHour = new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: businessTimeZone });
const businessMonth = new Intl.DateTimeFormat("en-IN", { year: "numeric", month: "2-digit", timeZone: businessTimeZone });
const shortMonth = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });
const longMonth = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export function currentMonth(date = new Date()) {
  const parts = businessMonth.formatToParts(date);
  const year = parts.find(({ type }) => type === "year")!.value;
  const month = parts.find(({ type }) => type === "month")!.value;
  return `${year}-${month}-01`;
}

export function shiftMonth(month: string, offset: number) {
  const date = new Date(month + "T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 10);
}

export function monthLabel(month: string, short = false) {
  return (short ? shortMonth : longMonth).format(new Date(month + "T00:00:00Z"));
}

export function dateLabel(value: string) {
  return shortDate.format(new Date(value));
}

export function dateTimeLabel(value: string) {
  return `${dateLabel(value)} · ${shortTime.format(new Date(value)).toUpperCase()} IST`;
}

export function dashboardWelcome(fullName: string, date: Date) {
  const hour = Number(businessHour.format(date));
  const partOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return { greeting: `Good ${partOfDay}, ${fullName.trim().split(/\s+/)[0]}!`, date: longDate.format(date) };
}

export function overall(scores: Scores) {
  return (scores.output_quality + scores.attendance + scores.teamwork) / 3;
}
