/**
 * Split conformal prediction with contiguous sets for ordered classes.
 * Classes are array indices 0..K-1; the site shows them as types 1..K.
 */
const TOLERANCE = 1e-9; // guards ceil() against floating-point noise

function checkAlpha(alpha: number) {
  if (!(alpha > 0 && alpha < 1)) throw new Error("alpha must be between 0 and 1");
}

/** Order in which classes join the interval: the top class, then the likelier neighbour each time. */
export function growthOrder(probs: number[]): number[] {
  const total = probs.reduce((sum, p) => sum + p, 0);
  if (probs.some((p) => !(p >= 0)) || Math.abs(total - 1) > 1e-6) throw new Error("probabilities must sum to 1");
  const top = probs.indexOf(Math.max(...probs));
  const order = [top];
  let low = top;
  let high = top;
  while (order.length < probs.length) {
    const takeLow = high === probs.length - 1 || (low > 0 && probs[low - 1]! >= probs[high + 1]!);
    order.push(takeLow ? --low : ++high);
  }
  return order;
}

/** Score of each class: total probability of the interval at the moment that class joins it. */
export function scores(probs: number[]): number[] {
  const result = new Array<number>(probs.length);
  let total = 0;
  for (const k of growthOrder(probs)) {
    total += probs[k]!;
    result[k] = total;
  }
  return result;
}

/** Smallest calibration set that gives a finite threshold at error rate alpha. */
export function minCalibrationSize(alpha: number): number {
  checkAlpha(alpha);
  return Math.ceil((1 - alpha) / alpha - TOLERANCE);
}

/** The ceil((n+1)(1-alpha))-th smallest calibration score, or Infinity if n is too small. */
export function threshold(calibrationScores: number[], alpha: number): number {
  checkAlpha(alpha);
  const rank = Math.ceil((calibrationScores.length + 1) * (1 - alpha) - TOLERANCE);
  if (rank > calibrationScores.length) return Infinity;
  return [...calibrationScores].sort((a, b) => a - b)[rank - 1]!;
}

/** Classes scoring at or below the threshold. The top class is always kept, so the set is never empty. */
export function predictionSet(probs: number[], qhat: number): number[] {
  const s = scores(probs);
  const top = growthOrder(probs)[0]!;
  return probs.map((_, k) => k).filter((k) => k === top || s[k]! <= qhat);
}
