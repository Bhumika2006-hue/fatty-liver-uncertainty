// Checks WCAG 2.x contrast of the token pairs in both themes.
// Usage: node scripts/check-contrast.mjs
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Missing block: ${selector}`);
  const body = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]),
  );
}

const light = block(":root");
const themes = { light, dark: { ...light, ...block(':root[data-theme="dark"]') } };

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground, background, minimum]  4.5 = body text, 3 = borders, focus ring, chart marks
const pairs = [];
for (const bg of ["bg", "surface", "surface-2"]) {
  for (const fg of ["text", "muted", "accent"]) pairs.push([fg, bg, 4.5]);
  pairs.push(["focus", bg, 3]);
}
pairs.push(["control", "bg", 3], ["control", "surface", 3]);
pairs.push(["on-accent", "accent", 4.5], ["on-accent", "accent-hover", 4.5]);
pairs.push(["text", "accent-soft", 4.5], ["accent", "accent-soft", 4.5]);
pairs.push(["warn-text", "warn-bg", 4.5], ["warn-line", "warn-bg", 3]);
for (const n of [1, 2, 3, 4]) pairs.push([`series-${n}`, "surface", 3]);
for (const n of [0, 1, 2, 3]) pairs.push(["heat-low-ink", `heat-${n}`, 4.5]);
for (const n of [4, 5]) pairs.push(["heat-high-ink", `heat-${n}`, 4.5]);

let failed = 0;
for (const [name, t] of Object.entries(themes)) {
  for (const [fg, bg, min] of pairs) {
    if (!t[fg] || !t[bg]) throw new Error(`Unknown token: ${fg} or ${bg}`);
    const r = ratio(t[fg], t[bg]);
    if (r < min) {
      failed++;
      console.log(`FAIL ${name}: ${fg} on ${bg} = ${r.toFixed(2)} (needs ${min})`);
    }
  }
}
console.log(`${pairs.length * 2} pairs checked, ${failed} failed`);
process.exit(failed ? 1 : 0);
