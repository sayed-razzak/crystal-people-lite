import { afterEach, expect, it, vi } from "vitest";
import { monthlyReviewsUrl, ReportRangeConflict, syncToGoogleSheets } from "@/services/google-sheets";
import { rawCell, reviewHeader, reviewRows, sheetSnapshot } from "@/services/report-data";
import { makeSampleData } from "@/lib/sample";

vi.mock("server-only", () => ({}));
vi.mock("google-auth-library", () => ({ JWT: class {
  async getAccessToken() { return { token: "local-test-token" }; }
} }));
afterEach(() => vi.unstubAllGlobals());

const config = { id: "fixture", email: "fixture@example.invalid", key: "fixture" };
const month = "2026-12-01";
const { employees, reviews } = makeSampleData(month);
const monthly = reviews.filter((r) => r.review_month === month);
const snapshot = sheetSnapshot(employees, monthly, month, "2026-12-10T12:00:00Z");
const tabNames = snapshot.tabs.map((tab) => tab.title);
const sheets = tabNames.map((title, i) => ({ properties: { title, sheetId: 7101 + i, gridProperties: { rowCount: 100, columnCount: 26 } } }));

type GridRow = { values: Array<{ userEnteredValue?: unknown; userEnteredFormat?: unknown }> };
type Request = {
  addSheet?: { properties: { title: string } };
  updateSheetProperties?: { properties: { sheetId: number } };
  updateCells?: { range: { sheetId: number; startRowIndex: number; endRowIndex: number; endColumnIndex: number }; rows?: GridRow[] };
  addConditionalFormatRule?: { rule: Record<string, unknown> };
  deleteConditionalFormatRule?: { sheetId: number; index: number };
};

function grid(sheetId: number, rowData: GridRow[]) {
  return { properties: { sheetId }, data: [{ rowData }] };
}

function batch(http: ReturnType<typeof vi.fn<typeof fetch>>) {
  const call = http.mock.calls.at(-1);
  expect(call?.[0]).toBe("https://sheets.googleapis.com/v4/spreadsheets/fixture:batchUpdate");
  return JSON.parse(String(call?.[1]?.body)).requests as Request[];
}

function writtenRows(requests: Request[], sheetId: number) {
  return requests.find((request) => request.updateCells?.range.sheetId === sheetId && request.updateCells.rows)?.updateCells?.rows ?? [];
}

it("opens Monthly Reviews using the workbook's actual sheet ID", async () => {
  const http = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ sheets: [
    { properties: { title: "Sheet1", sheetId: 7101 } }, { properties: { title: "Monthly Reviews", sheetId: 551 } },
  ] })).mockResolvedValueOnce(Response.json({ sheets: [] }));
  vi.stubGlobal("fetch", http);
  await expect(monthlyReviewsUrl(config)).resolves.toBe("https://docs.google.com/spreadsheets/d/fixture/edit#gid=551");
  await expect(monthlyReviewsUrl(config)).resolves.toBeNull();
  expect(http.mock.calls.every(([, init]) => init?.method === undefined)).toBe(true);
});

it("creates three styled tabs, formats IST and percentages, and shows each review status", async () => {
  const http = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ sheets: [] })).mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal("fetch", http);
  const result = await syncToGoogleSheets(config, employees, reviews, month);
  expect(result.count).toBe(15);
  for (const [, options] of http.mock.calls) expect(options?.cache).toBe("no-store");
  const requests = batch(http);
  expect(requests.flatMap((request) => request.addSheet ? [request.addSheet.properties.title] : [])).toEqual(tabNames);
  const report = writtenRows(requests, 7101);
  expect(report).toHaveLength(16);
  expect(report[0].values[3]).toMatchObject({ userEnteredValue: { stringValue: "Designation" }, userEnteredFormat: {
    backgroundColor: { red: 37 / 255, green: 99 / 255, blue: 235 / 255 }, textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
  } });
  expect(report[1].values[8]).toMatchObject({ userEnteredFormat: { numberFormat: { pattern: "0.00" } } });
  expect(report[1].values[9]).toMatchObject({ userEnteredFormat: { wrapStrategy: "WRAP" } });
  expect(JSON.stringify(report[1].values[10])).toMatch(/(AM|PM) IST/);
  expect(writtenRows(requests, 7102)).toHaveLength(8);
  const progress = writtenRows(requests, 7103);
  expect(progress[1].values[4]).toMatchObject({ userEnteredValue: { numberValue: 0.75 }, userEnteredFormat: { numberFormat: { pattern: "0%" } } });
  expect(progress.slice(4)).toHaveLength(20);
  expect(JSON.stringify(progress[4])).toContain("Pending");
  expect(requests.filter((request) => request.addConditionalFormatRule)).toHaveLength(4);
});

it("updates a legacy table, keeps its sheet ID and clears only the preceding report when it shrinks", async () => {
  const http = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", http);
  const oldHeader = [...reviewHeader.slice(0, -1), "Last Updated"];
  const oldRows = [oldHeader, ...reviewRows(employees, monthly, "updated_at")].map((row) => ({ values: row.map(rawCell) }));
  const noteRow = { values: [rawCell("Notes below the report")] };
  const withNote = [...oldRows, noteRow];
  http.mockResolvedValueOnce(Response.json({ sheets })).mockResolvedValueOnce(Response.json({ sheets: [
    grid(7101, withNote), grid(7102, []), grid(7103, []),
  ] })).mockResolvedValueOnce(Response.json({}));
  const updated = monthly.map((r, i) => i ? r : { ...r, comment: "The revised handover identified the owner." });
  await syncToGoogleSheets(config, employees, updated, month);
  const first = batch(http);
  expect(first.some((request) => request.addSheet)).toBe(false);
  expect(JSON.stringify(writtenRows(first, 7101))).toContain(updated[0].comment);

  const ownRules = first.flatMap((request) => request.addConditionalFormatRule ? [request.addConditionalFormatRule.rule] : []);
  const externalRule = { booleanRule: { condition: { values: [{ userEnteredValue: "=A1=10" }] } } };
  const existing = [
    { ...sheets[0], conditionalFormats: [externalRule, ...ownRules.slice(0, 2)] },
    { ...sheets[1], conditionalFormats: ownRules.slice(2) }, sheets[2],
  ];
  const updatedGrids = [grid(7101, [...writtenRows(first, 7101), noteRow]), grid(7102, writtenRows(first, 7102)), grid(7103, writtenRows(first, 7103))];
  const scenarios: [typeof monthly, string][] = [[updated, month], [[], "2025-01-01"]];
  for (const [values, period] of scenarios) {
    http.mockResolvedValueOnce(Response.json({ sheets: existing })).mockResolvedValueOnce(Response.json({ sheets: updatedGrids })).mockResolvedValueOnce(Response.json({}));
    await syncToGoogleSheets(config, employees, values, period);
    const requests = batch(http);
    expect(requests.some((request) => request.addSheet)).toBe(false);
    const writes = requests.flatMap((request) => request.updateCells?.range.sheetId === 7101 ? [request.updateCells] : []);
    expect(writes.every(({ range }) => range.endRowIndex <= oldRows.length)).toBe(true);
    expect(requests.flatMap((request) => request.deleteConditionalFormatRule?.sheetId === 7101 ? [request.deleteConditionalFormatRule.index] : [])).toEqual([2, 1]);
    if (values.length) expect(writes).toHaveLength(1);
    else expect(writes[1]).toMatchObject({ range: { startRowIndex: 1, endRowIndex: 16, endColumnIndex: 11 } });
  }
});

it("refuses an occupied expansion column before calling batchUpdate", async () => {
  const http = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", http);
  const header = [...reviewHeader.slice(0, -1), "Last Updated", "Unrelated notes"];
  http.mockResolvedValueOnce(Response.json({ sheets })).mockResolvedValueOnce(Response.json({ sheets: [grid(7101, [{ values: header.map(rawCell) }]), grid(7102, []), grid(7103, [])] }));
  await expect(syncToGoogleSheets(config, employees, monthly, month)).rejects.toBeInstanceOf(ReportRangeConflict);
  expect(http).toHaveBeenCalledTimes(2);
});

it("reports a failed spreadsheet write and leaves the review source intact", async () => {
  const before = structuredClone(monthly);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ sheets: [] })).mockResolvedValueOnce(new Response(null, { status: 403 })));
  await expect(syncToGoogleSheets(config, employees, monthly, month)).rejects.toThrow("Google rejected");
  expect(monthly).toEqual(before);
});
