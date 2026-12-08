import { dimensions, monthLabel } from "@/lib/domain";
import type { ChartProps } from "./performance-plot";

const width = 550;
const height = 156;
const inset = 5;

export function OverviewChart({ data }: Pick<ChartProps, "data">) {
  const values = data.flatMap((row) => dimensions.flatMap(({ key }) => row[key] == null ? [] : [row[key]]));
  if (!values.length) return <div className="chart-empty">No recorded scores for this period.</div>;

  const min = Math.min(...values) >= 3 ? 3 : 1;
  const ticks = Array.from({ length: 5 }, (_, index) => 5 - index * (5 - min) / 4);
  const x = (index: number) => inset + index * (width - 2 * inset) / Math.max(1, data.length - 1);
  const y = (value: number) => inset + (5 - value) * (height - 2 * inset) / (5 - min);

  return <figure className="chart-figure">
    <div className="chart-legend">{dimensions.map(({ key, label, color }) => <span key={key}><i style={{ background: color }} />{label}</span>)}</div>
    <div className="overview-plot" role="img" aria-label="Six months of average Output Quality, Attendance, and Teamwork ratings. Exact values are in the chart data table.">
      <div className="plot-values" aria-hidden="true">{ticks.map((tick) => <span key={tick}>{tick.toFixed(1)}</span>)}</div>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="presentation">
        {ticks.map((tick) => <line key={tick} x1={inset} x2={width - inset} y1={y(tick)} y2={y(tick)} stroke="#e7edf5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />)}
        {dimensions.map(({ key, color, label }) => {
          const segments = data.map((row, index) => {
            const score = row[key];
            if (score == null) return "";
            const prior = index > 0 ? data[index - 1][key] : null;
            if (prior == null) return `M ${x(index)} ${y(score)}`;
            const middle = (x(index - 1) + x(index)) / 2;
            return `C ${middle} ${y(prior)} ${middle} ${y(score)} ${x(index)} ${y(score)}`;
          });
          return <g key={key}>
            <path d={segments.join(" ")} fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
            {data.map((row, index) => {
              const score = row[key];
              return score == null ? null : <circle key={row.date} cx={x(index)} cy={y(score)} r="3.5" fill="#fff" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke">
                <title>{`${monthLabel(row.date)} · ${label} ${score.toFixed(2)} / 5`}</title>
              </circle>;
            })}
          </g>;
        })}
      </svg>
      <div className="plot-months" aria-hidden="true">{data.map(({ date, month }) => <span key={date}>{month}</span>)}</div>
    </div>
    <details className="chart-data"><summary>View chart data</summary><div className="table-scroll"><table>
      <caption className="sr-only">Monthly average ratings</caption><thead><tr><th>Month</th>{dimensions.map(({ key, label }) => <th key={key}>{label}</th>)}</tr></thead>
      <tbody>{data.map((row) => <tr key={row.date}><th scope="row">{monthLabel(row.date)}</th>{dimensions.map(({ key }) => <td key={key}>{row[key]?.toFixed(2) ?? "—"}</td>)}</tr>)}</tbody>
    </table></div></details>
  </figure>;
}
