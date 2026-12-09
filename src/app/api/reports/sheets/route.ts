import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { monthSchema } from "@/lib/review-validation";
import { AppError, failResponse, jsonBody, ok } from "@/lib/http";
import { monthlyReviewsUrl, ReportRangeConflict, sheetsConfig, syncToGoogleSheets } from "@/services/google-sheets";
import { assertReviewMonth, listEmployees, reportReviews } from "@/services/workspace";

export const maxDuration = 45;

export async function GET() {
  try {
    const { profile } = await apiSession("manager");
    const config = sheetsConfig(profile.id);
    if (!config) throw new AppError(503, "SHEETS_UNCONFIGURED", "Google Sheets is not configured for this workspace.");
    const href = await monthlyReviewsUrl(config).catch(() => {
      throw new AppError(502, "SHEETS_UNAVAILABLE", "Could not open Google Sheets. Try again shortly.");
    });
    if (!href) throw new AppError(404, "REPORT_TAB_MISSING", "Sync a report from Analytics & Reports to create the Monthly Reviews tab.");
    return new Response(null, { status: 302, headers: { Location: href, "Cache-Control": "private, no-store" } });
  } catch (error) { return failResponse(error); }
}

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
    } catch (error) {
      await db.from("report_sync_logs").insert({ report_month: month, status: "failed", records_synced: 0 });
      if (error instanceof ReportRangeConflict) throw new AppError(409, "REPORT_RANGE_OCCUPIED", error.message);
      throw new AppError(502, "SYNC_FAILED", "Unable to synchronize this report. Your reviews are safely stored. Try again or download the CSV.");
    }
    const { error: logError } = await db.from("report_sync_logs").insert({
      report_month: month, status: "success", records_synced: result.count,
    });
    return ok({ ...result, logged: !logError });
  } catch (error) { return failResponse(error); }
}
