import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { reviewEditSchema } from "@/lib/review-validation";
import { AppError, failResponse, jsonBody, ok } from "@/lib/http";
import { reviewWriteError } from "@/services/workspace";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { db } = await apiSession("manager");
    const id = z.uuid().parse((await params).id);
    const { version, ...changes } = reviewEditSchema.parse(await jsonBody(request));
    const { data, error } = await db.from("monthly_reviews").update(changes).eq("id", id).eq("updated_at", version).select("id").maybeSingle();
    if (error) reviewWriteError(error);
    if (!data) throw new AppError(409, "REVIEW_CHANGED", "This review changed or is unavailable. Reload it before editing.");
    return ok(data);
  } catch (error) { return failResponse(error); }
}
