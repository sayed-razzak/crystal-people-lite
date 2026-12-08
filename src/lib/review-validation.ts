import { z } from "zod";
import { currentMonth } from "./domain";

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

export function selectedMonth(value: unknown, fallback = currentMonth()) {
  const month = monthSchema.safeParse(value);
  return month.success ? month.data : fallback;
}
