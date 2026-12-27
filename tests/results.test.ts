import { describe, expect, it } from "vitest";
import { domain, ece, percent, pivot, rowsToCsv, ticks } from "../src/lib/results";

// Invented numbers that exist only to test the arithmetic. They are never shown on the site.
describe("results helpers", () => {
  it("lines methods up by x, sorted, with error bar distances", () => {
    const rows = [
      { method: "a", target: 0.9, coverage: 0.91, low: 0.88, high: 0.93 },
      { method: "a", target: 0.8, coverage: 0.82, low: 0.8, high: 0.84 },
      { method: "b", target: 0.9, coverage: 0.87, low: 0.85, high: 0.9 },
    ];
    const out = pivot(rows, (r) => percent(r.target), (r) => percent(r.coverage), (r) => [percent(r.low), percent(r.high)]);
    expect(out).toEqual([
      { x: 80, a: 82, "a:ci": [2, 2] },
      { x: 90, a: 91, "a:ci": [3, 2], b: 87, "b:ci": [2, 3] },
    ]);
  });

  it("computes calibration error weighted by bin size", () => {
    const bin = { method: "a", binLow: 0, binHigh: 1 };
    expect(ece([{ ...bin, confidence: 0.6, accuracy: 0.5, n: 30 }, { ...bin, confidence: 0.9, accuracy: 0.9, n: 70 }])).toBeCloseTo(0.03);
    expect(ece([])).toBeNull();
  });

  it("rounds axis ranges outwards and keeps them within 0-100", () => {
    expect(domain([82, 91])).toEqual([80, 95]);
    expect(domain([0.5, 100])).toEqual([0, 100]);
  });

  it("picks round ticks", () => {
    expect(ticks([75, 100])).toEqual([75, 80, 85, 90, 95, 100]);
    expect(ticks([0, 100])).toHaveLength(11);
    expect(ticks([75, 95])[0]).toBe(75);
  });

  it("writes rows as CSV, including lists", () => {
    expect(rowsToCsv([{ method: "a", sizeShare: [0, 1] }])).toBe("method,sizeShare\r\na,0; 1\r\n");
  });
});
