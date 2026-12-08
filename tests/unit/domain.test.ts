import { describe, expect, it } from "vitest";
import { departmentStats, monthStats, ratingDistribution } from "@/lib/analytics";
import { overall, shiftMonth } from "@/lib/domain";
import { monthSchema, reviewInputSchema, scoresSchema } from "@/lib/review-validation";
import { makeSampleData } from "@/lib/sample";
import { escapeCsv, rawCell, reviewRows, sheetSnapshot, toCsv } from "@/services/report-data";
import { auditResult, insightResult, verifyAudit } from "@/lib/ai/schemas";
import { withFallback } from "@/lib/ai/fallback";

const month = "2026-12-01";
const sample = makeSampleData(month);

describe("review and report calculations", () => {
  it("normalizes month values and handles the transition between years", () => {
    expect(monthSchema.parse("2026-12")).toBe(month);
    expect(monthSchema.safeParse("2026-12-14").success).toBe(false);
    expect(monthSchema.safeParse("2026-13").success).toBe(false);
    expect(shiftMonth("2027-01-01", -1)).toBe(month);
  });

  it("validates distinct integer ratings and substantive manager feedback", () => {
    const ratings = { output_quality: 4, attendance: 5, teamwork: 2 };
    expect(overall(ratings).toFixed(2)).toBe("3.67");
    for (const value of [0, 6, 2.5, "4", null]) {
      expect(scoresSchema.safeParse({ ...ratings, teamwork: value }).success).toBe(false);
    }
    const review = { ...ratings, employee_id: sample.employees[0].id, review_month: month };
    expect(reviewInputSchema.safeParse({ ...review, comment: " \t\n " }).success).toBe(false);
    expect(reviewInputSchema.parse({ ...review, comment: " Solid work. " }).comment).toBe("Solid work.");
  });

  it("counts 20 employees and 135 reviews with five pending in the active month", () => {
    const stats = monthStats(sample.employees, sample.reviews, month);
    expect(sample.reviews).toHaveLength(135);
    expect(departmentStats(sample.employees, sample.reviews, month).map(({ total }) => total).sort()).toEqual([2, 2, 3, 3, 5, 5]);
    expect(stats).toMatchObject({ total: 20, percent: 75 });
    expect(stats.pending).toHaveLength(5);
    expect(stats.completed).toHaveLength(15);
    expect(stats.average).toBe(stats.completed.map(overall).reduce((a, b) => a + b, 0) / 15);
    expect(ratingDistribution(stats.completed).reduce((a, b) => a + b.count, 0)).toBe(45);
  });

  it("leaves averages unavailable when data is missing", () => {
    expect(monthStats(sample.employees, [], month)).toMatchObject({ average: null, attendance: null, percent: 0 });
    expect(monthStats([], sample.reviews, month)).toMatchObject({ total: 0, average: null, percent: 0 });
  });
});

describe("exports", () => {
  it("escapes quotes, line endings and spreadsheet formula prefixes in CSV", () => {
    expect(escapeCsv('Good, "accurate"\nwork')).toBe('"Good, ""accurate""\nwork"');
    expect(escapeCsv(" \t=1+2")).toBe('"\' \t=1+2"');
    expect(escapeCsv("\nplain")).toBe('"\'\nplain"');
    expect(escapeCsv(-1)).toBe('"-1"');
    expect(toCsv([["a", "b"]])).toBe('\ufeff"a","b"\r\n');
  });

  it("creates the three Sheets tabs and keeps raw user input typed as text", () => {
    const monthly = sample.reviews.filter((review) => review.review_month === month);
    const snapshot = sheetSnapshot(sample.employees, monthly, month, "2026-12-10T12:00:00Z");
    expect(snapshot.count).toBe(15);
    expect(snapshot.tabs.map((tab) => tab.title)).toEqual(["Monthly Reviews", "Department Summary", "Review Progress"]);
    expect(snapshot.tabs[2].rows[1]).toEqual(["2026-12", 20, 15, 5, 0.75, "2026-12-10T12:00:00Z"]);
    expect(rawCell("=IMPORTDATA(\"example\")")).toEqual({ userEnteredValue: { stringValue: '=IMPORTDATA("example")' } });
    expect(rawCell(4)).toEqual({ userEnteredValue: { numberValue: 4 } });
    expect(reviewRows(sample.employees.filter(({ department }) => department === "Quality Control"), monthly)).toHaveLength(2);
  });
});

describe("AI validation and fallback", () => {
  it("shows evidence only when both the exact text and score are present", () => {
    const issue = { dimension: "attendance" as const, score: 1, evidence: "Excellent attendance", explanation: "This may contradict the rating." };
    const response = auditResult.parse({ status: "potential_inconsistency", issues: [issue, { ...issue, evidence: "Missed shifts" }, { ...issue, score: 2 }] });
    expect(verifyAudit(response, { scores: { output_quality: 4, attendance: 1, teamwork: 3 }, comment: "Excellent attendance this month." }).issues).toEqual([issue]);
    expect(verifyAudit(response, { scores: { output_quality: 4, attendance: 4, teamwork: 3 }, comment: "Completed the assigned checks." }).status).toBe("insufficient_context");
    expect(insightResult.safeParse({ summary: "A trend", strengths: [], improvementAreas: [], suggestedActions: [] }).success).toBe(false);
  });

  it("accepts a verbatim excerpt from formatted evidence and rejects an invented or empty quote", () => {
    const comment = "Excellent attendance. Arrived on time for every scheduled shift.";
    const issue = { dimension: "attendance" as const, score: 1, explanation: "The comment may contradict the low rating." };
    const response = auditResult.parse({ status: "potential_inconsistency", issues: [
      { ...issue, evidence: `Score: 1. Comment: '${comment}'` },
      { ...issue, evidence: "Score: 1. Comment: 'Missed multiple shifts.'" },
      { ...issue, evidence: "“ ”" },
    ] });
    const input = { scores: { output_quality: 4, attendance: 1, teamwork: 3 }, comment };
    expect(verifyAudit(response, input).issues).toEqual([{ ...issue, evidence: comment }]);
  });

  it("falls back on provider failure and stops after the first valid response", async () => {
    const attempted: string[] = [];
    const output = await withFallback(["groq", "gemini", "unused"], async (model) => {
      attempted.push(model);
      if (model === "groq") throw new Error("quota");
      return { model };
    });
    expect(output).toEqual({ model: "gemini" });
    expect(attempted).toEqual(["groq", "gemini"]);
    await expect(withFallback([], async () => "anything")).rejects.toThrow("No configured AI provider");
  });
});
