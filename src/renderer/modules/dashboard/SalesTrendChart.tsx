import React, { useMemo, useRef, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { formatDayMonth, formatWeekdayDayMonth } from "@shared/core/time";
import type { DailySales } from "@shared/contracts/dashboard";
import { Card } from "../../components/ui/Card";
import { Segmented } from "../../components/ui/Segmented";
import { areaPath, gridLines, linePath, nearestIndex, niceMax, plotPoints, TREND_BOX as BOX } from "./trend-geometry";

type View = "chart" | "table";
const WEEK = 7;
const PERCENT = 100;

function weekChange(days: readonly DailySales[]): string {
  if (days.length < WEEK * 2) return "";
  const thisWeek = sumPaisa(days.slice(-WEEK).map((d) => d.total));
  const lastWeek = sumPaisa(days.slice(-WEEK * 2, -WEEK).map((d) => d.total));
  const pct = Math.round(((thisWeek - lastWeek) / lastWeek) * PERCENT);
  return `this week ${formatMoney(thisWeek)}, ${pct >= 0 ? "up" : "down"} ${Math.abs(pct)}% on last week`;
}

export const SalesTrendChart: React.FC<{ readonly days: readonly DailySales[] }> = ({ days }) => {
  const [view, setView] = useState<View>("chart");
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const values = days.map((d) => d.total);
  const max = niceMax(values);
  const points = useMemo(() => plotPoints(values, BOX, max), [values, max]);
  const last = points.length - 1;
  const lowest = values.indexOf(Math.min(...values));
  const highest = values.indexOf(Math.max(...values));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHover(nearestIndex(points, ((e.clientX - rect.left) / rect.width) * BOX.width));
  };

  const active = hover ?? null;
  const tipLeft = active === null ? 0 : (points[active].x / BOX.width) * 100;
  const tipTop = active === null ? 0 : (points[active].y / BOX.height) * 100;

  return (
    <Card
      title={`Sales trend · last ${days.length} days`}
      subtitle={`Daily sales in rupees · ${weekChange(days)}`}
      actions={<Segmented label="Sales trend view" value={view} onChange={setView} options={[{ value: "chart", label: "Chart" }, { value: "table", label: "Table" }]} />}
    >
      {view === "chart" ? (
        <div className="chart">
          <svg ref={svgRef} viewBox={`0 0 ${BOX.width} ${BOX.height}`} role="img" onPointerMove={onMove} onPointerLeave={() => setHover(null)}
            aria-label={`Line chart of daily sales. Lowest ${formatMoney(values[lowest])} on ${formatDayMonth(days[lowest].date)}, highest ${formatMoney(values[highest])} on ${formatDayMonth(days[highest].date)}, today ${formatMoney(values[last])}.`}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0E9A86" stopOpacity="0.16" /><stop offset="1" stopColor="#0E9A86" stopOpacity="0" /></linearGradient>
            </defs>
            {gridLines(BOX, max).map((g) => (
              <g key={g.label}>
                <line x1={BOX.left} x2={BOX.width - BOX.right} y1={g.y} y2={g.y} stroke="#E6EFEC" />
                <text x={BOX.left - 10} y={g.y + 4} textAnchor="end" fontSize="12" fill="#5F7380">{g.label}</text>
              </g>
            ))}
            {points.map((p, i) => (i % 2 === 0 || i === last) && (
              <text key={days[i].date} x={p.x} y={BOX.height - 10} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="12" fill="#5F7380">{formatDayMonth(days[i].date)}</text>
            ))}
            <path d={areaPath(points, BOX)} fill="url(#trendFill)" />
            <path d={linePath(points)} fill="none" stroke="#0E9A86" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <text x={points[last].x} y={11} textAnchor="end" fontSize="13" fontWeight="700" fill="#10283A">Today {formatMoney(values[last])}</text>
            <circle cx={points[last].x} cy={points[last].y} r="5" fill="#0E9A86" stroke="#fff" strokeWidth="2" />
            {active !== null && (
              <g>
                <line x1={points[active].x} x2={points[active].x} y1={BOX.top} y2={BOX.height - BOX.bottom} stroke="#9FB4BD" strokeDasharray="3 3" />
                <circle cx={points[active].x} cy={points[active].y} r="6" fill="#0E9A86" stroke="#fff" strokeWidth="2" />
              </g>
            )}
          </svg>
          {active !== null && (
            <div className="chart-tip" style={{ left: `${tipLeft}%`, top: `${tipTop}%` }}>
              <span>{formatWeekdayDayMonth(days[active].date)}</span>
              <strong className="num">{formatMoney(values[active])}</strong>
              <span>{days[active].bills} bills</span>
            </div>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Day</th><th className="right">Sales</th><th className="right">Bills</th><th className="right">Average bill</th></tr></thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date}><td>{formatWeekdayDayMonth(d.date)}</td><td className="right num strong">{formatMoney(d.total)}</td><td className="right num">{d.bills}</td><td className="right num">{formatMoney(Math.round(d.total / Math.max(d.bills, 1)))}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};
