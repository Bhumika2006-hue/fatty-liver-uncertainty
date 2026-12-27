# Deliverable 3: Scaffold and data schema

You update the site by editing the files in `data/`. The build checks them against [`src/lib/schema.ts`](../src/lib/schema.ts) and stops with the field name if something is wrong. Misspelt or extra fields are errors.

Use `null` for "not known yet". Write proportions as fractions (`0.9`, not `90`).

**The examples below show the shape only. Their values are placeholders, not results or real papers. Do not copy them into `data/`.**

## data/site.json

Title, tagline, authors, supervisor, contact email, licences, links, acknowledgements (a list of sentences) and the status of both papers. A `null` link shows as "coming soon". `demo.modelIsStub` keeps the "outputs are not real" warning on the Demo page; set it to `false` only when a trained model is in the Space.

```json
{ "name": "<name>", "affiliation": "<institution>", "orcid": null, "url": null }
```

Paper `status`: `in-preparation`, `submitted`, `preprint`, `published` or `null`. `published` also needs `venue`, `year` and `doi`.

## data/results.json

`meta.dataset` names the data behind the numbers. `meta.ciLevel` is the confidence level of the `ciLow`-`ciHigh` intervals (for example 0.95) and is required once coverage or subgroup results are reported. `methods` lists what is compared; each has a fixed `series` number (1-4) that sets its colour on every chart.

Each of the five experiments is either pending:

```json
{ "status": "pending", "data": [] }
```

or reported, with a record of where the numbers came from:

```json
{
  "status": "reported",
  "provenance": { "script": "<path>", "commit": "<git hash>", "date": "YYYY-MM-DD", "split": "<which data split>" },
  "data": [{ "method": "ordinal-conformal", "target": "<fraction>", "coverage": "<fraction>", "ciLow": "<fraction>", "ciHigh": "<fraction>", "n": "<cases>" }]
}
```

| Experiment | One row holds |
|---|---|
| `coverage` | method, target, coverage, ciLow, ciHigh, n |
| `setSize` | method, target, meanSize, sizeShare (share of sets with 0, 1, 2, 3, 4 types; adds to 1) |
| `abstention` | method, abstentionRate, accuracy (on cases **not** deferred), n |
| `calibration` | method, binLow, binHigh, confidence, accuracy, n. The site computes ECE |
| `subgroups` | method, grouping (`site` or `subgroup`), group, target, coverage, ciLow, ciHigh, n |

Best practice: have your evaluation script write this file, so no number is typed by hand.

## data/survey_papers.json

```json
{
  "id": "surname-year-keyword",
  "title": "<title>",
  "authors": ["<author>"],
  "year": "<year>",
  "venue": null,
  "doi": null,
  "pmid": null,
  "url": null,
  "conditions": ["MASLD"],
  "matteoniTypes": [],
  "modalities": ["ultrasound"],
  "task": "<what the model does>",
  "dataset": { "name": null, "availability": "not-reported", "patients": null },
  "validation": ["not-reported"],
  "calibrationReported": null,
  "verified": false,
  "notes": ""
}
```

| Field | Allowed values |
|---|---|
| `conditions` | NAFLD, NASH, MAFLD, MASLD, MASH, MetALD, ALD, other |
| `matteoniTypes` | any of 1, 2, 3, 4; empty if the paper does not use them |
| `modalities` | ultrasound, ct, mri-pdff, elastography, histopathology, ehr-labs |
| `validation` | internal-holdout, cross-validation, external, prospective, not-reported |
| `dataset.availability` | public, on-request, private, not-reported |
| `calibrationReported` | true, false, or null (not checked yet) |
| `verified` | true only after you have checked the entry; needs a doi or pmid. Otherwise the site shows "Unverified" |

`prisma` stays `{ "status": "pending" }` until the search is complete. Once `reported` it needs searchDate, databases (name, records), otherSources, duplicatesRemoved, removedOtherReasons, screened, excludedAtScreening, soughtForRetrieval, notRetrieved, assessed, excludedWithReasons (reason, count) and included. The counts must add up, and `included` must equal the number of papers in the list.

The gap map rows are disease categories (`conditions`), with Matteoni types as a separate filter. Older and newer names are counted in one row (MASLD with NAFLD and MAFLD, MASH with NASH); the table keeps each paper's own term.

## data/references.json

References used in Background. `checked` records how far the claim has been verified: `full-text`, `abstract` or `unverified`. The one entry now, Matteoni 1999, is checked against the abstract only.

## What the checks cannot do

They confirm shape and consistency, not truth. A wrong number with a provenance record will still build.

## Known issue

`npm audit` reports 6 advisories (2 high, 4 moderate), all in `svgo`'s selector libraries, which Astro uses at build time. The site ships no server, and only your own files are processed. The suggested fix downgrades Astro, so I left it.
