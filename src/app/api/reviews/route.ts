import { apiSession } from "@/lib/auth";
import { reviewInputSchema } from "@/lib/review-validation";
import { failResponse, jsonBody } from "@/lib/http";
import { assertReviewMonth, reviewWriteError } from "@/services/workspace";

export async function POST(request: Request) {
  try {
    const { db, profile } = await apiSession("manager");
    const review = reviewInputSchema.parse(await jsonBody(request));
    assertReviewMonth(review.review_month);
    const { data, error } = await db.from("monthly_reviews").insert({ ...review, manager_id: profile.id }).select("id").single();
    if (error) reviewWriteError(error);
    return Response.json({ success: true, data }, { status: 201 });
  } catch (error) { return failResponse(error); }
}
