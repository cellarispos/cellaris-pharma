import { formatMoneyShort, type Paisa } from "@shared/core/money";

export interface ChartBox { readonly width: number; readonly height: number; readonly left: number; readonly right: number; readonly top: number; readonly bottom: number; }
export interface PlotPoint { readonly x: number; readonly y: number; }

export const TREND_BOX: ChartBox = { width: 1000, height: 250, left: 64, right: 16, top: 16, bottom: 34 };
const GRID_STEPS = 3;

/** A round axis top: 55,000 rupees → 60k. */
export function niceMax(values: readonly Paisa[]): Paisa {
  const max = Math.max(...values, 1);
  const step = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / step) * step;
}

export function plotPoints(values: readonly Paisa[], box: ChartBox, max: Paisa): PlotPoint[] {
  const innerW = box.width - box.left - box.right;
  const innerH = box.height - box.top - box.bottom;
  const step = values.length > 1 ? innerW / (values.length - 1) : 0;
  return values.map((v, i) => ({ x: box.left + i * step, y: box.top + innerH - (v / max) * innerH }));
}

export function linePath(points: readonly PlotPoint[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

export function areaPath(points: readonly PlotPoint[], box: ChartBox): string {
  if (points.length === 0) return "";
  const base = box.height - box.bottom;
  return `${linePath(points)} L${points[points.length - 1].x.toFixed(1)} ${base} L${points[0].x.toFixed(1)} ${base} Z`;
}

export function gridLines(box: ChartBox, max: Paisa): Array<{ y: number; label: string }> {
  const innerH = box.height - box.top - box.bottom;
  return Array.from({ length: GRID_STEPS + 1 }, (_, i) => ({ y: box.top + innerH - (i / GRID_STEPS) * innerH, label: formatMoneyShort((max * i) / GRID_STEPS) }));
}

/** Index of the point nearest an x position in chart units. */
export function nearestIndex(points: readonly PlotPoint[], x: number): number {
  let best = 0;
  points.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) best = i; });
  return best;
}
