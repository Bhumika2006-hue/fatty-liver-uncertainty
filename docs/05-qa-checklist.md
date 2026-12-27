# QA checklist (27 December 2026)

Most checks ran on Windows against the built site. The site and demo are now online.

## Checked online, 27 December 2026

- GitHub Actions deploy succeeded; all eight pages, the CSV and JSON downloads and the fonts load.
- The Space runs on free CPU hardware. A drawn test picture gave a set, probabilities and a defer flag.
- The demo loads inside the Demo page.
- Lighthouse on the live site: Home 100, Survey 98, Demo 100 for performance; 100 for the other categories.

## Passed

| Check | How | Result |
|---|---|---|
| Data rules and set logic | `npm test` | 36 of 36 |
| Type check and build | `npm run build` | 0 errors, 9 pages |
| Clean install | `npm ci`, test, build and site check in a fresh copy | Passed |
| Internal links and anchors | `npm run check:site`, at the root and under a sub-path | 239 links, none broken |
| Outside links | `npm run check:site -- --external` | All answered (73 links); DOI links redirect as expected |
| Disclaimer | Same script | On every page; prominent notice on Home and Demo |
| Headings, titles, descriptions, alt text, repeated ids | Same script | No problems |
| Test data and placeholder text left behind | Same script | None |
| Colour contrast | `npm run check:contrast` | 60 pairs, both themes |
| Layout at 375, 768 and 1280 px | Each page loaded at each width | No sideways scrolling |
| Keyboard | Skip link, menu button, chart arrow keys | Reachable, focus visible |
| Demo app logic and privacy | `python -m unittest` in `space/` (Python 3.11) | 7 of 7 |
| Demo app in a browser | Uploaded a drawn test picture, moved the slider | Stub warning shown, set and defer flag update, no upload left on disk |

## Lighthouse 13.9 (mobile settings, local server)

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Home | 99 | 100 | 100 | 100 |
| Background | 100 | 100 | 100 | 100 |
| Method | 100 | 100 | 100 | 100 |
| Demo | 100 | 100 | 100 | 100 |
| Experiment plan (`/results/`) | 99 | 100 | 100 | 100 |
| Survey (19 papers) | 90 | 100 | 100 | 100 |
| Reproducibility | 99 | 100 | 100 | 100 |
| About | 100 | 100 | 100 | 100 |

Re-run after deploying. Survey is at the limit of 90 because the browser is busy while the table starts up; adding many
more papers will need pagination or later loading. Charts will add weight once there are results.
Background, Method and Reproducibility were not re-measured after their wording changes.

## Not tested

- [ ] Vercel.
- [ ] The Space on ZeroGPU (it runs on CPU Basic), and its upload clean-up on the server.
- [ ] A screen reader.
- [ ] Safari, Firefox, and a real phone.
- [ ] Sending the contact form (it opens your email program).

## Needs a person before publishing

- [ ] A clinician or pathologist reads the Background page.
- [ ] You and your supervisor confirm the ethics statement and limitations.
- [ ] Check the method choices against your paper: how sets are built, and deferring whenever a set holds more than one type.
- [ ] Choose licences.
- [ ] Check the survey starter list against the papers, and mark each entry `verified` once you have.
