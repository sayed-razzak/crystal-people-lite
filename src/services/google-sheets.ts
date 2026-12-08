import "server-only";
import { JWT } from "google-auth-library";
import { z } from "zod";
import { rawCell, sheetSnapshot } from "./report-data";
import type { Employee, Review } from "@/lib/domain";

export function sheetsConfig(managerId: string) {
  const id = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const email = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  const key = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replaceAll("\\n", "\n");
  if (!id || !/^[\w-]+$/.test(id) || !email || !key || process.env.GOOGLE_SHEETS_MANAGER_ID !== managerId) return null;
  return { id, email, key, href: `https://docs.google.com/spreadsheets/d/${id}/edit` };
}

const metadata = z.object({ sheets: z.array(z.object({ properties: z.object({
  sheetId: z.number().int(), title: z.string(),
  gridProperties: z.object({ rowCount: z.number(), columnCount: z.number() }).optional(),
}) })) });

export async function syncToGoogleSheets(config: NonNullable<ReturnType<typeof sheetsConfig>>, employees: Employee[], reviews: Review[], month: string) {
  const auth = new JWT({
    email: config.email, key: config.key, scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    transporterOptions: { timeout: 7500, retry: false },
  });
  const token = await auth.getAccessToken();
  if (!token.token) throw new Error("Google access is unavailable");
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${config.id}`;
  const headers = { Authorization: `Bearer ${token.token}`, "Content-Type": "application/json" };
  const response = await fetch(url + "?fields=sheets.properties(sheetId,title,gridProperties)", { headers, signal: AbortSignal.timeout(6500) });
  if (!response.ok) throw new Error("Google spreadsheet is unavailable");
  const { sheets } = metadata.parse(await response.json());
  const usedIds = new Set(sheets.map(({ properties }) => properties.sheetId));
  const syncedAt = new Date().toISOString();
  const { count, tabs } = sheetSnapshot(employees, reviews, month, syncedAt);
  const requests = tabs.flatMap(({ title, rows, widths }, index) => {
    const sheet = sheets.find(({ properties }) => properties.title === title)?.properties;
    let sheetId = sheet?.sheetId ?? 7101 + index;
    if (!sheet) while (usedIds.has(sheetId)) sheetId++;
    usedIds.add(sheetId);
    const properties = { sheetId, title, gridProperties: {
      frozenRowCount: 1, rowCount: Math.max(rows.length + 5, sheet?.gridProperties?.rowCount ?? 100),
      columnCount: Math.max(widths.length, sheet?.gridProperties?.columnCount ?? widths.length),
    } };
    const formats = index === 0
      ? [{ start: 7, end: 8, type: "NUMBER", pattern: "0.00" }]
      : [...(index === 1 ? [{ start: 6, end: 10, type: "NUMBER", pattern: "0.00" }] : []),
        { start: index === 1 ? 5 : 4, end: index === 1 ? 6 : 5, type: "PERCENT", pattern: "0%" }];
    return [
      sheet ? { updateSheetProperties: { properties, fields: "gridProperties" } } : { addSheet: { properties } },
      // A full managed range clears stale values and writes the new snapshot atomically.
      { updateCells: { range: { sheetId, startColumnIndex: 0, endColumnIndex: widths.length },
        rows: rows.map((row) => ({ values: row.map(rawCell) })), fields: "userEnteredValue" } },
      { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: widths.length },
        cell: { userEnteredFormat: { backgroundColor: { red: 0.88, green: 0.93, blue: 0.99 }, textFormat: { bold: true } } },
        fields: "userEnteredFormat(backgroundColor,textFormat)" } },
      ...widths.map((pixelSize, column) => ({ updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: column, endIndex: column + 1 }, properties: { pixelSize }, fields: "pixelSize",
      } })),
      ...formats.map(({ start, end, type, pattern }) => ({ repeatCell: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: start, endColumnIndex: end },
        cell: { userEnteredFormat: { numberFormat: { type, pattern } } }, fields: "userEnteredFormat.numberFormat",
      } })),
    ];
  });
  const updated = await fetch(url + ":batchUpdate", {
    method: "POST", headers, body: JSON.stringify({ requests }), signal: AbortSignal.timeout(10000),
  });
  if (!updated.ok) throw new Error("Google rejected the spreadsheet update");
  return { count, syncedAt };
}
