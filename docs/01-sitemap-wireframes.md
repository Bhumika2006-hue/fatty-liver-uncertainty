# Deliverable 1: Site map and wireframes

Text in `[square brackets]` is a placeholder. Nothing in these wireframes is a result.

## 1. Site map

```
/                    Home
├── /background      Fatty liver types 1-4, diagram, glossary, references
├── /method          Pipeline, stage notes, math
├── /demo            Live demo (calls the Hugging Face Space)
├── /results         Charts read from /data/results.json
├── /survey          Survey explorer, PRISMA, taxonomy, gap heatmap
├── /reproducibility Data, environment, model card, limitations, ethics
├── /about           Authors, supervisor, acknowledgements, contact
└── /404             Not found
```

Header (all pages): `Home · Background · Method · Demo · Results · Survey · Reproduce · About · [theme toggle]`
On mobile the links collapse into a menu button. A "Skip to content" link comes first for keyboard users.

Reading paths the layout is built around:

| Visitor | Path |
|---|---|
| Professor or reviewer | Home → Method → Results → Reproducibility |
| Recruiter | Home → Demo → About |
| Researcher reading the survey | Home → Survey |

## 2. Shared footer

```
+------------------------------------------------------------------+
| [Project short name]          Cite · GitHub · HF Space · Contact |
| Code: [licence]   Text and figures: [licence]                    |
| Research prototype. Not a medical device. Not for diagnosis.     |
| Last updated: [build date, set automatically]                    |
+------------------------------------------------------------------+
```

## 3. Wireframes

Desktop layout shown. On mobile every multi-column row stacks in reading order.

### 3.1 Home `/`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
|  Knowing When Not to Call It                          (serif H1) |
|  One sentence: instead of forcing one type, the model returns a  |
|  calibrated set of types and defers to a clinician when unsure.  |
|                                                                  |
|  [Authors] · [Affiliation] · Supervisor: [name]                  |
|  Status: [in preparation / submitted / published]                |
|  [Paper PDF] [arXiv] [GitHub] [HF Space] [Dataset]               |
|                                                                  |
|  ! Research prototype. Not a medical device. Not for diagnosis.  |
+------------------------------------------------------------------+
|  THE PROBLEM                  |  [Figure: type 2 vs type 3,      |
|  Types 2 and 3 differ by      |   ballooning highlighted,        |
|  ballooning, on which         |   original schematic]            |
|  pathologists often disagree  |                                  |
|  [reference required]         |                                  |
+------------------------------------------------------------------+
|  THE IDEA                                                        |
|  (1) Single label      (2) Prediction set      (3) Defer         |
|      "Type 3"              "{2, 3}"                "Ask a        |
|                                                    clinician"    |
+------------------------------------------------------------------+
|  TWO PAPERS                                                      |
|  [Research paper card -> Method]   [Survey card -> Survey]       |
+------------------------------------------------------------------+
|  CITE THIS      [Research] [Survey]                              |
|  @unpublished{ ... }                                      [Copy] |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

A link with no URL yet shows as a disabled button labelled "coming soon".

### 3.2 Background `/background`

```
+------------------------------------------------------------------+
| NAV                                                              |
+--------------+---------------------------------------------------+
| On this page |  What is fatty liver disease?                     |
|  Overview    |  Plain-language explainer                    [n]  |
|  Types 1-4   |                                                   |
|  Diagram     |  [SVG: four panels, one per type]                 |
|  Naming      |  Type 1        Type 2        Type 3       Type 4  |
|  Glossary    |  fat           + lobular     + balloon-   + Mallory-Denk
|  References  |                inflammation  ing            bodies and/
|              |                                             or fibrosis
|              |                                                   |
|              |  Naming: NAFLD and the newer MASLD terminology    |
|              |  Glossary (searchable definition list)            |
|              |  References with DOI and PMID                     |
+--------------+---------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

Source for the classification: Matteoni et al., *Gastroenterology* 1999;116:1413-9, PMID 10348825, [doi:10.1016/S0016-5085(99)70506-8](https://doi.org/10.1016/S0016-5085(99)70506-8). The abstract confirms the features assessed and that type 1 is fatty liver alone. The definitions of types 1-4 match Table 1 of Pagadala and McCullough, *Clin Liver Dis* 2012;16:487-504 (full text read), [doi:10.1016/j.cld.2012.05.006](https://doi.org/10.1016/j.cld.2012.05.006). This is a review quoting Matteoni, not the 1999 full text.

On mobile the four diagram panels form a 2×2 grid and "On this page" becomes a dropdown.

### 3.3 Method `/method`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
|  Method                                                          |
|  [Data] -> [Model] -> [Calibration] -> [Conformal set] -> [Defer]|
|                       (animated; pause button; click to jump)    |
+------------------------------------------------------------------+
|  1 Data           | what goes in, splits, leakage controls       |
|  2 Model          | architecture, ordinal output head            |
|  3 Calibration    | e.g. temperature scaling        [KaTeX]      |
|  4 Conformal set  | score, quantile, set rule       [KaTeX]      |
|  5 Abstain/defer  | the rule that triggers deferral [KaTeX]      |
+------------------------------------------------------------------+
|  What the guarantee means, and what it does not                  |
|  - Coverage is an average over patients, not per patient         |
|  - It assumes new cases resemble the calibration cases           |
|  - It can fail at a new hospital or scanner                      |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

With reduced motion turned on, the pipeline renders as a still diagram. On mobile it runs top to bottom.

### 3.4 Live demo `/demo`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
| !! Research prototype. Not a medical device. Not for diagnosis.  |
|    Do not upload images that identify a patient.                 |
|    This project does not store or log your image. It is sent to  |
|    Hugging Face for processing.                                  |
| [STUB MODEL: outputs are not real]      (until the model is in)  |
+-------------------------------+----------------------------------+
| INPUT                         | PREDICTION SET                   |
| +---------------------------+ |   { Type 2 , Type 3 }            |
| | Drop an image or browse   | |   ! Defer to a clinician         |
| +---------------------------+ |                                  |
| Accepted: [image type, size]  | PROBABILITY PER TYPE             |
| [Sample images]*              |   T1 [bar]                       |
|                               |   T2 [bar]  in set               |
| COVERAGE TARGET               |   T3 [bar]  in set               |
| 80% ----o------------ 99%     |   T4 [bar]                       |
| [Run]  [Clear]                |                                  |
+-------------------------------+----------------------------------+
| RELIABILITY DIAGRAM (from the held-out set, not from your image) |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
* shown only if a licence allows redistribution
```

The slider recomputes the set from the stored probabilities inside the app, so moving it does not rerun the model or use GPU time.

States to design: empty, uploading, Space waking up, result, empty set, daily quota used up, Space unreachable.

### 3.5 Results `/results`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
|  Results      Dataset: [name]  Run: [id]  Updated: [date]        |
+-------------------------------+----------------------------------+
| Coverage vs target            | Average set size vs target       |
| [chart | PENDING EXPERIMENT]  | [chart | PENDING EXPERIMENT]     |
+-------------------------------+----------------------------------+
| Accuracy vs abstention rate   | Calibration (reliability, ECE)   |
| [chart | PENDING EXPERIMENT]  | [chart | PENDING EXPERIMENT]     |
+-------------------------------+----------------------------------+
| Coverage per site / subgroup        (with sample size n)         |
| [chart | PENDING EXPERIMENT]                                     |
+------------------------------------------------------------------+
| Each chart: [View as table] [Download data]                      |
| FOOTER                                                           |
+------------------------------------------------------------------+
```

A pending chart keeps its title, axis labels and units, and shows no data points.

### 3.6 Survey explorer `/survey`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
|  Systematic review (PRISMA 2020)      [N papers, from the data]  |
|  [Explorer] [PRISMA flow] [Taxonomy] [Gap map]    (in-page tabs) |
+--------------+---------------------------------------------------+
| FILTERS      |  [Search title, author, keyword...]  [CSV]        |
|  Type/naming |  Showing x of N          active filters: [chip x] |
|  Modality    |  Title | Year | Type | Modality | Dataset |       |
|  Dataset     |        Validation | Calibration? | DOI/PMID       |
|  Validation  |  row (expands to notes)                           |
|  Calibration |  row                                              |
|  [Reset]     |                                                   |
+--------------+---------------------------------------------------+
|  PRISMA flow (SVG; counts from data, "pending" if missing)       |
|  Taxonomy figure                                                 |
|  Gap heatmap: type (rows) x modality (columns), count per cell;  |
|  click a cell to filter the table                                |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

On mobile the filters open as a drawer and table rows become cards. Filters are kept in the URL, so a filtered view can be shared. Unchecked entries carry an **[UNVERIFIED]** badge.

### 3.7 Reproducibility `/reproducibility`

```
+------------------------------------------------------------------+
| NAV                                                              |
+--------------+---------------------------------------------------+
| On this page |  Datasets: source | licence | access | images ok? |
|  Datasets    |  Environment: [environment file]        [Copy]    |
|  Environment |  Tables and figures: item | command | output      |
|  Reproduce   |  Model card: use, data, metrics, failure modes    |
|  Model card  |  Limitations                                      |
|  Limitations |  Ethics statement                                 |
|  Ethics      |                                                   |
+--------------+---------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

### 3.8 About `/about`

```
+------------------------------------------------------------------+
| NAV                                                              |
+------------------------------------------------------------------+
|  Team                                                            |
|  [photo or initials] Name, role, affiliation, ORCID, links       |
|  [photo or initials] Supervisor                                  |
|  Acknowledgements: [text]                                        |
|  Contact: [email link]   (optional free form service)            |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+
```

## 4. Build choices these wireframes assume

| Choice | Proposal | Reason |
|---|---|---|
| Framework | Astro with React islands, TypeScript, Tailwind | Pages ship as static HTML, which helps Lighthouse and SEO |
| Hosting | GitHub Pages | Free, deploys from the same repo |
| Demo | React UI on the site calling a Gradio ZeroGPU Space | See below |

**Hugging Face free-tier limit** (docs read 27 Dec 2026): a free account can no longer create a Gradio Space on CPU Basic. It can host up to 2 Gradio Spaces on [ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu), if the email is verified and the account is older than 30 days. Daily GPU quota is 5 minutes for a free account and 2 minutes for a visitor who is not logged in. See also the [Spaces overview](https://huggingface.co/docs/hub/spaces-overview).

If that does not suit you, the alternative is to run an exported (ONNX) model inside the visitor's browser. The image then never leaves their device and there is no quota, but there is no Gradio Space and large models load slowly.
