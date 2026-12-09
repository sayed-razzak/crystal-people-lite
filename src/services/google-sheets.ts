import "server-only";
import { JWT } from "google-auth-library";
import { z } from "zod";
import { monthlyReviewsTitle, sheetSnapshot, type Cell, type SheetReport } from "./report-data";
import { scoreRuleChanges, styledRows } from "./sheet-formatting";
import type { Employee, Review } from "@/lib/domain";

export function sheetsConfig(managerId: string) {
  const id = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const email = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  const key = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replaceAll("\\n", "\n");
  if (!id || !/^[\w-]+$/.test(id) || !email || !key || process.env.GOOGLE_SHEETS_MANAGER_ID !== managerId) return null;
  return { id, email, key };
}

type Config = NonNullable<ReturnType<typeof sheetsConfig>>;

const sheetProperties = z.object({
  sheetId: z.number().int().nonnegative(), title: z.string(),
  gridProperties: z.object({ rowCount: z.number(), columnCount: z.number(), frozenRowCount: z.number().optional() }).optional(),
});
const metadata = z.object({ sheets: z.array(z.object({
  properties: sheetProperties,
  conditionalFormats: z.array(z.object({ booleanRule: z.object({ condition: z.object({
    values: z.array(z.object({ userEnteredValue: z.string().optional() })).optional(),
  }).optional() }).optional() })).default([]),
})) });

const cellData = z.object({
  userEnteredValue: z.object({ stringValue: z.string().optional(), formulaValue: z.string().optional() }).passthrough().optional(),
  note: z.string().optional(),
  dataValidation: z.unknown().optional(),
});
const gridData = z.object({ sheets: z.array(z.object({
  properties: z.object({ sheetId: z.number() }),
  data: z.array(z.object({ rowData: z.array(z.object({ values: z.array(cellData).default([]) })).default([]) })).default([]),
})) });
type ExistingCell = z.infer<typeof cellData>;
type ExistingSheet = z.infer<typeof metadata>["sheets"][number];

export class ReportRangeConflict extends Error {}

async function connect(config: Config) {
  const auth = new JWT({
    email: config.email, key: config.key, scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    transporterOptions: { timeout: 7500, retry: false },
  });
  const token = await auth.getAccessToken();
  if (!token.token) throw new Error("Google access is unavailable");
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${config.id}`;
  const headers = { Authorization: `Bearer ${token.token}`, "Content-Type": "application/json" };
  const signal = AbortSignal.timeout(30000);
  return (path: string, init?: RequestInit) => fetch(url + path, { ...init, headers, signal, cache: "no-store" });
}

async function workbook(request: Awaited<ReturnType<typeof connect>>) {
  const response = await request("?fields=sheets(properties(sheetId,title,gridProperties),conditionalFormats)");
  if (!response.ok) throw new Error("Google spreadsheet is unavailable");
  return metadata.parse(await response.json());
}

export async function monthlyReviewsUrl(config: Config) {
  const { sheets } = await workbook(await connect(config));
  const monthly = sheets.find(({ properties }) => properties.title === monthlyReviewsTitle);
  return monthly ? `https://docs.google.com/spreadsheets/d/${config.id}/edit#gid=${monthly.properties.sheetId}` : null;
}

async function reportGrids(request: Awaited<ReturnType<typeof connect>>, tabs: SheetReport[], existing: Map<string, ExistingSheet>) {
  const params = new URLSearchParams({ fields: "sheets(properties(sheetId),data(rowData(values(userEnteredValue,note,dataValidation))))" });
  for (const tab of tabs) {
    const sheet = existing.get(tab.title);
    if (!sheet) continue;
    const columns = Math.min(tab.widths.length, sheet.properties.gridProperties?.columnCount ?? tab.widths.length);
    params.append("ranges", `'${tab.title}'!A1:${String.fromCharCode(64 + columns)}`);
  }
  if (!params.has("ranges")) return new Map<number, ExistingCell[][]>();
  const response = await request(`?${params}`);
  if (!response.ok) throw new Error("Google spreadsheet ranges are unavailable");
  const { sheets } = gridData.parse(await response.json());
  return new Map(sheets.map((sheet) => [sheet.properties.sheetId, sheet.data[0]?.rowData.map(({ values }) => values) ?? []]));
}

function matchesHeader(row: ExistingCell[] | undefined, header: Cell[]) {
  return header.every((value, column) => value === row?.[column]?.userEnteredValue?.stringValue);
}

function reportEnd(rows: ExistingCell[][], start: number, monthColumn: number) {
  const period = rows[start]?.[monthColumn]?.userEnteredValue?.stringValue;
  if (!period || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return start;
  let end = start;
  while (rows[end]?.[0]?.userEnteredValue?.stringValue && rows[end]?.[monthColumn]?.userEnteredValue?.stringValue === period) end++;
  return end;
}

function hasContent(cell: ExistingCell) {
  return !!(cell.userEnteredValue || cell.note || cell.dataValidation);
}

function previousReport(tab: SheetReport, rows: ExistingCell[][]) {
  const header = tab.rows[0];
  const legacy = header.filter((value) => value !== "Designation");
  const recognized = [header, legacy].find((candidate) => matchesHeader(rows[0], candidate));
  if (!recognized) return { height: 0, width: 0 };
  const width = recognized.length;
  const detail = tab.detailHeader;
  if (detail === undefined) return { width, height: reportEnd(rows, 1, recognized.indexOf("Review Month")) };
  if (matchesHeader(rows[detail], tab.rows[detail]) && !rows[detail - 1]?.some(hasContent)) {
    return { width, height: reportEnd(rows, detail + 1, tab.rows[detail].indexOf("Review Month")) };
  }
  return { width, height: Math.min(2, reportEnd(rows, 1, 0)) };
}

function verifyReportRange(tab: SheetReport, grid: ExistingCell[][], previous: ReturnType<typeof previousReport>) {
  const height = Math.max(previous.height, tab.rows.length);
  for (const [rowIndex, row] of grid.slice(0, height).entries()) {
    for (const [column, cell] of row.entries()) {
      const owned = rowIndex < previous.height && column < previous.width;
      const target = rowIndex < tab.rows.length && column < tab.widths.length;
      const structured = cell.userEnteredValue?.formulaValue || cell.dataValidation;
      if ((target && !owned && hasContent(cell)) || ((target || owned) && structured)) {
        throw new ReportRangeConflict(`Unrelated cells overlap the ${tab.title} report. Move them outside the report table and try again.`);
      }
    }
  }
}

export async function syncToGoogleSheets(config: Config, employees: Employee[], reviews: Review[], month: string) {
  const request = await connect(config);
  const { sheets } = await workbook(request);
  const existing = new Map(sheets.map((sheet) => [sheet.properties.title, sheet]));
  const usedIds = new Set(sheets.map(({ properties }) => properties.sheetId));
  const syncedAt = new Date().toISOString();
  const { count, tabs } = sheetSnapshot(employees, reviews, month, syncedAt);
  const grids = await reportGrids(request, tabs, existing);
  const fields = "userEnteredValue,userEnteredFormat";
  const requests = tabs.flatMap((tab, index) => {
    const { title, rows, widths } = tab;
    const current = existing.get(title);
    const sheet = current?.properties;
    let sheetId = sheet?.sheetId ?? 7101 + index;
    if (!sheet) while (usedIds.has(sheetId)) sheetId++;
    usedIds.add(sheetId);
    const grid = grids.get(sheetId);
    if (sheet && !grid) throw new Error("Google did not return a report grid");
    const previous = previousReport(tab, grid ?? []);
    verifyReportRange(tab, grid ?? [], previous);
    const properties = { sheetId, title, gridProperties: {
      frozenRowCount: Math.max(1, sheet?.gridProperties?.frozenRowCount ?? 0),
      rowCount: Math.max(rows.length + 5, sheet?.gridProperties?.rowCount ?? 100),
      columnCount: Math.max(widths.length, sheet?.gridProperties?.columnCount ?? widths.length),
    } };
    const range = { sheetId, startRowIndex: 0, endRowIndex: rows.length, startColumnIndex: 0, endColumnIndex: widths.length };
    const stale = { ...range, startRowIndex: rows.length, endRowIndex: previous.height, endColumnIndex: previous.width };
    return [
      sheet ? { updateSheetProperties: { properties, fields: "gridProperties.rowCount,gridProperties.columnCount,gridProperties.frozenRowCount" } } : { addSheet: { properties } },
      { updateCells: { range, rows: styledRows(tab), fields } },
      ...(previous.height > rows.length ? [{ updateCells: { range: stale, fields } }] : []),
      ...widths.map((pixelSize, column) => ({ updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: column, endIndex: column + 1 }, properties: { pixelSize }, fields: "pixelSize",
      } })),
      ...scoreRuleChanges(tab, sheetId, current?.conditionalFormats ?? []),
    ];
  });
  const updated = await request(":batchUpdate", { method: "POST", body: JSON.stringify({ requests }) });
  if (!updated.ok) throw new Error("Google rejected the spreadsheet update");
  return { count, syncedAt };
}
