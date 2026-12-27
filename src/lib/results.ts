/** Reshaping results.json rows for charts and tables. No zod here: this runs in the browser. */
import type { Results } from "./schema";
import { csvText } from "./csv";

export type Method = Results["methods"][number];
export type ExperimentName = keyof Results["experiments"];
export type Row<K extends ExperimentName> = Extract<Results["experiments"][K], { status: "reported" }>["data"][number];

export const percent = (fraction: number) => Math.round(fraction * 1000) / 10;

/** One object per x value with a column per method, which is what a shared tooltip needs. */
export function pivot<T extends { method: string }>(
  rows: T[],
  x: (row: T) => number,
  y: (row: T) => number,
  interval?: (row: T) => [number, number],
) {
  const byX = new Map<number, Record<string, number | [number, number]>>();
  for (const row of rows) {
    const point = byX.get(x(row)) ?? { x: x(row) };
    point[row.method] = y(row);
    if (interval) {
      const [low, high] = interval(row);
      // error bars want distances below and above the point
      point[`${row.method}:ci`] = [Math.round((y(row) - low) * 10) / 10, Math.round((high - y(row)) * 10) / 10];
    }
    byX.set(x(row), point);
  }
  return [...byX.values()].sort((a, b) => (a.x as number) - (b.x as number));
}

/** Axis range in percent, rounded out to multiples of 5. */
export function domain(values: number[]): [number, number] {
  const low = Math.max(0, Math.floor((Math.min(...values) - 1) / 5) * 5);
  const high = Math.min(100, Math.ceil((Math.max(...values) + 1) / 5) * 5);
  return [low, high];
}

/** Round tick values across a domain() range. */
export function ticks([low, high]: [number, number]): number[] {
  const step = high - low > 40 ? 10 : 5;
  const first = Math.ceil(low / step) * step;
  return Array.from({ length: Math.floor((high - first) / step) + 1 }, (_, i) => first + i * step);
}

/** Expected calibration error: gap between confidence and accuracy, weighted by cases per bin. */
export function ece(rows: Row<"calibration">[]): number | null {
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  if (!total) return null;
  return rows.reduce((sum, r) => sum + (r.n / total) * Math.abs(r.accuracy - r.confidence), 0);
}

export function rowsToCsv(rows: object[]) {
  const headers = Object.keys(rows[0] ?? {});
  return csvText([headers, ...rows.map((r) => headers.map((h) => (r as Record<string, unknown>)[h]))]);
}
