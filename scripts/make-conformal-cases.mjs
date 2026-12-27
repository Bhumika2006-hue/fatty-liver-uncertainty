// Writes tests/conformal-cases.json from the TypeScript logic. The Python copy must agree with it.
import { writeFileSync } from "node:fs";
import { predictionSet, threshold } from "../src/lib/conformal.ts";

let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const sets = [];
const add = (probs, qhat) => sets.push({ probs, qhat, set: predictionSet(probs, qhat) });
add([0.25, 0.25, 0.25, 0.25], 0.9); // ties
add([0.1, 0.4, 0.4, 0.1], 0.5);
add([1, 0, 0, 0], 0);
add([0, 0, 0, 1], 1);
for (let i = 0; i < 200; i++) {
  const weights = [0, 1, 2, 3].map(() => Math.ceil(random() * 100));
  const total = weights.reduce((a, b) => a + b);
  add(weights.map((w) => w / total), Math.round(random() * 100) / 100);
}

const thresholds = [];
for (const n of [0, 5, 9, 19, 50, 137]) {
  const scores = Array.from({ length: n }, () => Math.round(random() * 1000) / 1000);
  for (const alpha of [0.01, 0.05, 0.1, 0.2]) {
    const qhat = threshold(scores, alpha);
    thresholds.push({ scores, alpha, qhat: Number.isFinite(qhat) ? qhat : null }); // null = infinity
  }
}
writeFileSync(new URL("../tests/conformal-cases.json", import.meta.url), JSON.stringify({ sets, thresholds }) + "\n");
console.log(`${sets.length} set cases, ${thresholds.length} threshold cases`);
