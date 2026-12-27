# Deliverable 2: Design system

See it: open [`design/preview.html`](../design/preview.html) in a browser.
Source of truth: [`tokens.css`](../src/styles/tokens.css) (colours, sizes) and [`components.css`](../src/styles/components.css).

## Colour

One accent, deep teal. Neutrals are slightly warm in light mode and blue-grey in dark mode.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page | `--bg` | `#fbfaf8` | `#0f1416` |
| Card, chart surface | `--surface` | `#ffffff` | `#161d1f` |
| Text | `--text` | `#1a1f24` | `#e8ecee` |
| Secondary text | `--muted` | `#52606b` | `#a3b1b8` |
| Accent | `--accent` | `#0f6e68` | `#5ccfc3` |
| Caution | `--warn-line` | `#b45309` | `#d99a3d` |

### Chart colour rules (apply on every page)

| Data | Colour | Note |
|---|---|---|
| Fatty liver types 1-4 | `--type-1` to `--type-4` | One hue, stepped, because the types are ordered |
| Methods or other categories | `--series-1` to `--series-4` in order | Our method is always series 1. A fifth series goes in small multiples |
| Target or reference line | `--muted`, dashed | Never a series colour |
| Counts (gap heatmap) | `--heat-0` to `--heat-5` | Count printed in each cell |
| "In the prediction set" | series 1 vs grey | Always also labelled "in set" |

Colour never carries meaning alone. Charts with two or more series get a legend, and every chart gets a table view.

### What was checked

- `node scripts/check-contrast.mjs`: 60 foreground/background pairs across both themes meet WCAG AA (4.5:1 text, 3:1 borders, focus ring and chart series).
- A colour-vision validator passed the four series colours in both themes (worst neighbouring pair ΔE 12.7 light, 13.4 dark; target 8 or more), and the type ramp as an ordered scale in both themes.
- Limit: the lightest type step is below 3:1 against the card (2.36 light, 2.87 dark), so type marks must always carry a text label.
- The first three series colours are safe in any combination. With four, use them only in bars and lines, where the order is fixed, and label directly.

## Type

Headings: Source Serif 4, weight 600. Body: Inter, 400/500/600. Both are open-licence fonts that the site will self-host.

| Token | Size | Use |
|---|---|---|
| `--text-3xl` | 32-48 px, scales with width | Page title |
| `--text-2xl` | 26-31 px | Section |
| `--text-xl` | 22-25 px | Subsection |
| `--text-lg` | 20 px | Lead paragraph |
| `--text-base` | 17 px | Body |
| `--text-sm` | 14 px | Controls, tables, captions |
| `--text-xs` | 13 px | Badges, ramp labels |

Line height 1.65 (body), 1.2 (headings). Line length at most 68 characters.

## Space and layout

4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96. Content width 72 rem. Corner radius 6 px (controls), 10 px (cards). Grids collapse to one column on narrow screens without fixed breakpoints.

## Components

| Component | Class | Rule |
|---|---|---|
| Header and nav | `.site-header` | Current page marked with `aria-current` and an underline. Below 768 px the links sit behind a Menu button (Escape closes it) |
| Button | `.btn`, `.btn-primary` | 44 px minimum height; one primary per view |
| Unavailable link | `.btn[aria-disabled]` | Dashed border and "coming soon" |
| Disclaimer | `.notice` | On Home and Demo; icon plus words; cannot be dismissed |
| Stub / unverified | `.badge` | Visible wherever the content appears |
| Pending result | `.pending` | Title, axes and units, no data points |
| Prediction set | `.set`, `.chip` | Types always in order, 1 to 4 |
| Probability row | `.prob` | Bar, value and "in set" text |
| Table | `.table-wrap` | Scrolls sideways inside its own box |
| Citation block | `pre` plus button | Copy result announced to screen readers |

## Accessibility and motion

Visible 3 px focus ring, skip link, native form controls, and all animation off when the visitor asks for reduced motion.

## Theme

The page sets `data-theme` on `<html>` from the saved choice, else the system setting. In the site this script goes in `<head>` so the wrong theme never flashes. Without JavaScript the site shows light mode.
