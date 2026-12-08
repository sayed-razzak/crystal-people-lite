"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dimensions, monthLabel } from "@/lib/domain";

export type ChartProps = {
  data: { month: string; date: string; overall: number | null; output_quality?: number | null; attendance?: number | null; teamwork?: number | null }[];
  single?: boolean;
};
const overallLine = { key: "overall", label: "Overall Score", color: "#2563eb" } as const;

export default function PerformancePlot({ data, single }: ChartProps) {
  const series = single ? [overallLine] : dimensions;
  const values = data.flatMap((row) => series.flatMap(({ key }) => row[key] == null ? [] : [row[key]]));
  const lower = values.length && Math.min(...values) >= 3 ? 3 : 1;
  const ticks = lower === 3 ? [3, 3.5, 4, 4.5, 5] : [1, 2, 3, 4, 5];
  if (!values.length) return <div className="chart-empty">No recorded scores for this period.</div>;
  return <figure className="chart-figure">
    <div className="chart-legend">{series.map(({ key, label, color }) => <span key={key}><i style={{ background: color }} />{label}</span>)}</div>
    <div className="chart-plot">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ left: -16, right: 12, top: 10, bottom: 0 }} accessibilityLayer>
          <CartesianGrid stroke="#e7edf5" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} tickMargin={12} />
          <YAxis domain={[lower, 5]} ticks={ticks} tickFormatter={(value: number) => value.toFixed(1)} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} tickMargin={7} />
          <Tooltip formatter={(value, name) => [Number(value).toFixed(2), name]} labelFormatter={(_, items) => items[0]?.payload?.date ? monthLabel(items[0].payload.date) : ""} contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }} />
          {series.map(({ key, label, color }) => <Line key={key} dataKey={key} name={label} type="monotone" stroke={color} strokeWidth={2.4} dot={{ r: 3, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 5 }} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
    <details className="chart-data"><summary>View chart data</summary><div className="table-scroll"><table><caption className="sr-only">Monthly average ratings</caption><thead><tr><th>Month</th>{series.map(({ key, label }) => <th key={key}>{label}</th>)}</tr></thead><tbody>
      {data.map((row) => <tr key={row.date}><td>{monthLabel(row.date)}</td>{series.map(({ key }) => <td key={key}>{row[key]?.toFixed(2) ?? "—"}</td>)}</tr>)}
    </tbody></table></div></details>
  </figure>;
}
