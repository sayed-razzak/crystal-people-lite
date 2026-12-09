import { demoDepartments } from "@/lib/demo-roster";
import { rawCell, type SheetReport } from "./report-data";

const departmentColors = new Map<string, number>([
  [demoDepartments.operations, 0xdbeafe], [demoDepartments.engineering, 0xccfbf1],
  [demoDepartments.finance, 0xdcfce7], [demoDepartments.technology, 0xede9fe],
  [demoDepartments.administration, 0xe2e8f0], [demoDepartments.sales, 0xfef3c7],
  [demoDepartments.procurement, 0xe0f2fe],
]);

function color(hex: number) {
  return { red: (hex >> 16) / 255, green: ((hex >> 8) & 255) / 255, blue: (hex & 255) / 255 };
}

const headerFormat = {
  backgroundColor: color(0x2563eb),
  textFormat: { foregroundColor: color(0xffffff), bold: true },
  verticalAlignment: "MIDDLE",
  wrapStrategy: "WRAP",
};

export function styledRows(tab: SheetReport) {
  return tab.rows.map((row, rowIndex) => {
    const headerRow = tab.detailHeader !== undefined && rowIndex >= tab.detailHeader ? tab.detailHeader : 0;
    const headers = tab.rows[headerRow];
    const isHeader = rowIndex === headerRow;
    return { values: row.map((value, column) => {
      if (isHeader) return { ...rawCell(value), userEnteredFormat: headerFormat };
      const header = headers[column];
      const status = header === "Review Status";
      const department = header === "Department" ? departmentColors.get(String(value)) : undefined;
      const stripes = rowIndex % 2 ? 0xf4f8ff : 0xffffff;
      const background = status ? value === "Completed" ? 0xdcfce7 : 0xfef3c7 : department ?? stripes;
      const numberFormat = header === "Completion Percentage"
        ? { type: "PERCENT", pattern: "0%" }
        : String(header).includes("Average") || header === "Overall Score" ? { type: "NUMBER", pattern: "0.00" } : undefined;
      return {
        ...rawCell(value), userEnteredFormat: {
          backgroundColor: color(background),
          textFormat: { foregroundColor: color(0x1e293b), bold: status },
          horizontalAlignment: typeof value === "number" || status || header === "Review Month" ? "CENTER" : "LEFT",
          verticalAlignment: "MIDDLE",
          wrapStrategy: header === "Manager Feedback" || header === "Designation" || header === "Department" ? "WRAP" : "CLIP",
          numberFormat,
        },
      };
    }) };
  });
}

type SheetRule = { booleanRule?: { condition?: { values?: Array<{ userEnteredValue?: string }> } } };
const scoreMarker = "Crystal People score:";

export function scoreRuleChanges(tab: SheetReport, sheetId: number, existing: SheetRule[]) {
  const remove = existing.flatMap((rule, index) => rule.booleanRule?.condition?.values?.some((value) =>
    value.userEnteredValue?.includes(`N("${scoreMarker}`)) ? [{ deleteConditionalFormatRule: { sheetId, index } }] : []).reverse();
  const startColumnIndex = tab.rows[0].findIndex((name) => name === "Output Quality" || name === "Average Output Quality");
  if (startColumnIndex < 0 || tab.rows.length < 2) return remove;
  const endColumnIndex = startColumnIndex + 4;
  const cell = `${String.fromCharCode(65 + startColumnIndex)}2`;
  const ranges = [{ sheetId, startRowIndex: 1, endRowIndex: tab.rows.length, startColumnIndex, endColumnIndex }];
  return [...remove, ...[
    { name: "high", comparison: ">=4", background: 0xdcfce7 },
    { name: "low", comparison: "<3", background: 0xfee2e2 },
  ].map(({ name, comparison, background }, index) => ({
    addConditionalFormatRule: {
      index,
      rule: { ranges, booleanRule: {
        condition: { type: "CUSTOM_FORMULA", values: [{ userEnteredValue: `=AND(ISNUMBER(${cell}),${cell}${comparison},N("${scoreMarker} ${name}")=0)` }] },
        format: { backgroundColor: color(background) },
      } },
    },
  }))];
}
