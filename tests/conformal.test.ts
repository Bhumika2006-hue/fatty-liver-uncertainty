import cases from "./conformal-cases.json";
import { describe, expect, it } from "vitest";
import { growthOrder, minCalibrationSize, predictionSet, scores, threshold } from "../src/lib/conformal";

// Small seeded generator so the tests give the same result every run.
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const randomProbs = (next: () => number) => {
  const raw = [0, 1, 2, 3].map(() => next() ** 3 + 1e-6);
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / total);
};

describe("conformal prediction sets", () => {
  const example = [0.05, 0.4, 0.45, 0.1];

  it("grows outward from the top class", () => {
    expect(growthOrder(example)).toEqual([2, 1, 3, 0]);
    scores(example).forEach((s, k) => expect(s).toBeCloseTo([1, 0.85, 0.45, 0.95][k]!));
    expect(predictionSet(example, 0.88)).toEqual([1, 2]);
  });

  it("never returns an empty set", () => {
    expect(predictionSet(example, 0)).toEqual([2]);
    expect(predictionSet(example, Infinity)).toEqual([0, 1, 2, 3]);
  });

  it("always returns neighbouring classes", () => {
    const next = random(1);
    for (let i = 0; i < 2000; i++) {
      const set = predictionSet(randomProbs(next), next());
      expect(set.at(-1)! - set[0]!).toBe(set.length - 1);
    }
  });

  it("takes the right order statistic as the threshold", () => {
    const nine = [0.9, 0.1, 0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6];
    expect(threshold(nine, 0.1)).toBe(0.9);
    expect(threshold(nine, 0.5)).toBe(0.5);
    expect(threshold(nine.slice(1), 0.1)).toBe(Infinity);
    expect([0.2, 0.1, 0.05, 0.01].map(minCalibrationSize)).toEqual([4, 9, 19, 99]);
  });

  it("rejects bad input", () => {
    expect(() => scores([0.5, 0.2])).toThrow();
    expect(() => threshold([0.5], 0)).toThrow();
  });

  it("covers the true class about as often as promised, even with a poor model", () => {
    const next = random(7);
    // The true label ignores the model's probabilities half the time.
    const draw = () => {
      const probs = randomProbs(next);
      let u = next();
      const label = next() < 0.5 ? Math.floor(next() * 4) : probs.findIndex((p) => (u -= p) <= 0);
      return { probs, label: label < 0 ? 3 : label };
    };
    for (const alpha of [0.2, 0.1, 0.05]) {
      let covered = 0;
      const trials = 1500;
      for (let t = 0; t < trials; t++) {
        const calibration = Array.from({ length: 99 }, draw).map((c) => scores(c.probs)[c.label]!);
        const test = draw();
        if (predictionSet(test.probs, threshold(calibration, alpha)).includes(test.label)) covered++;
      }
      expect(covered / trials).toBeGreaterThan(1 - alpha - 0.02);
    }
  });
});

describe("shared cases (the Gradio app's Python copy is checked against the same file)", () => {
  it("matches every set and threshold", () => {
    for (const c of cases.sets) expect(predictionSet(c.probs, c.qhat)).toEqual(c.set);
    for (const c of cases.thresholds) expect(threshold(c.scores, c.alpha)).toBe(c.qhat ?? Infinity);
  });
});
