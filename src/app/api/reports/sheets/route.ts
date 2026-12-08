import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { monthSchema } from "@/lib/review-validation";
import { AppError, failResponse, jsonBody, ok } from "@/lib/http";
import { sheetsConfig, syncToGoogleSheets } from "@/services/google-sheets";
import { assertReviewMonth, listEmployees, reportReviews } from "@/services/workspace";

export const maxDuration = 45;

export async function POST(request: Request) {
  try {
    const { db, profile } = await apiSession("manager");
    const { month } = z.object({ month: monthSchema }).parse(await jsonBody(request, 2048));
    assertReviewMonth(month);
    const config = sheetsConfig(profile.id);
    if (!config) throw new AppError(503, "SHEETS_UNCONFIGURED", "Google Sheets is not configured for this workspace. CSV is still available.");
    const { data, error } = await db.rpc("claim_sheets_sync");
    if (error) throw new AppError(503, "SYNC_UNAVAILABLE", "Could not start synchronization. Try again shortly.");
    if (!data) throw new AppError(429, "SYNC_BUSY", "A recent synchronization is still settling. Try again in a minute.");
    let result;
    try {
      const [employees, reviews] = await Promise.all([listEmployees(db), reportReviews(db, month)]);
      result = await syncToGoogleSheets(config, employees, reviews, month);
    } catch {
      await db.from("report_sync_logs").insert({ report_month: month, status: "failed", records_synced: 0 });
      throw new AppError(502, "SYNC_FAILED", "Unable to synchronize this report. Your reviews are safely stored. Try again or download the CSV.");
    }
    const { error: logError } = await db.from("report_sync_logs").insert({
      report_month: month, status: "success", records_synced: result.count,
    });
    return ok({ ...result, logged: !logError });
  } catch (error) { return failResponse(error); }
}
