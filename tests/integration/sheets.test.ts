import { afterEach, expect, it, vi } from "vitest";
import { syncToGoogleSheets } from "@/services/google-sheets";
import { makeSampleData } from "@/lib/sample";

vi.mock("server-only", () => ({}));
vi.mock("google-auth-library", () => ({ JWT: class {
  async getAccessToken() { return { token: "local-test-token" }; }
} }));
afterEach(() => vi.unstubAllGlobals());
const config = { id: "fixture", email: "fixture@example.invalid", key: "fixture", href: "" };
const month = "2026-12-01";
const { employees, reviews } = makeSampleData(month);
const monthly = reviews.filter((r) => r.review_month === month);

it("creates the report tabs, reuses their IDs and replaces the whole range for an amended or historical snapshot", async () => {
  const http = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", http);
  const tabs = ["Monthly Reviews", "Department Summary", "Review Progress"];
  const sheets = tabs.map((title, i) => ({ properties: { title, sheetId: 7101 + i } }));
  async function sync(existing: typeof sheets, rows: typeof monthly, period: string) {
    http.mockResolvedValueOnce(Response.json({ sheets: existing })).mockResolvedValueOnce(Response.json({}));
    const result = await syncToGoogleSheets(config, employees, rows, period);
    expect(result.count).toBe(rows.length);
    const batch = http.mock.calls.at(-1);
    expect(batch?.[0]).toBe("https://sheets.googleapis.com/v4/spreadsheets/fixture:batchUpdate");
    return JSON.parse(String(batch?.[1]?.body)).requests as Array<{
      addSheet?: { properties: { title: string } }; updateSheetProperties?: { properties: { sheetId: number } };
      updateCells?: { range: { sheetId: number; endRowIndex?: number }; rows: unknown[] };
    }>;
  }
  const first = await sync([], monthly, month);
  expect(first.flatMap((r) => r.addSheet ? [r.addSheet.properties.title] : [])).toEqual(tabs);
  const updated = monthly.map((r, i) => i ? r : { ...r, comment: "The revised handover identified the owner." });
  const repeat = await sync(sheets, updated, month);
  expect(repeat.some((r) => r.addSheet)).toBe(false);
  expect(repeat.flatMap((r) => r.updateSheetProperties ? [r.updateSheetProperties.properties.sheetId] : [])).toEqual([7101, 7102, 7103]);
  const write = repeat.find((r) => r.updateCells?.range.sheetId === 7101)?.updateCells;
  expect(write?.rows).toHaveLength(16);
  expect(JSON.stringify(write?.rows)).toContain(updated[0].comment);
  const historical = await sync(sheets, [], "2025-01-01");
  const empty = historical.find((r) => r.updateCells?.range.sheetId === 7101)?.updateCells;
  expect(empty?.rows).toHaveLength(1);
  expect(empty?.range.endRowIndex).toBeUndefined();
});

it("reports a failed spreadsheet write and leaves the review source intact", async () => {
  const before = structuredClone(monthly);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ sheets: [] })).mockResolvedValueOnce(new Response(null, { status: 403 })));
  await expect(syncToGoogleSheets(config, employees, monthly, month)).rejects.toThrow("Google rejected");
  expect(monthly).toEqual(before);
});
