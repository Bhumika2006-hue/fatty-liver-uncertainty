// The shape of every data file. A file that breaks these rules fails the build.
import { z } from "zod";

const text = z.string().trim().min(1);
const url = z.url({ protocol: /^https?$/ });
const date = z.iso.date();
const fraction = z.number().min(0).max(1); // 0.9 means 90%
const count = z.number().int().nonnegative();
const doi = z.string().regex(/^10\.\d{4,9}\/\S+$/, "DOI starts with 10. (leave out https://doi.org/)");
const pmid = z.string().regex(/^\d{1,9}$/);

const unique = <T>(items: T[], key: (item: T) => unknown) => {
  const keys = items.map(key).filter((k) => k != null);
  return new Set(keys).size === keys.length;
};

/* ---------- site.json ---------- */

const person = z.strictObject({
  name: text,
  affiliation: text.nullable(),
  orcid: z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/).nullable(),
  url: url.nullable(),
});

const paperInfo = z
  .strictObject({
    title: text,
    status: z.enum(["in-preparation", "submitted", "preprint", "published"]).nullable(),
    year: z.number().int().nullable(),
    venue: text.nullable(),
    doi: doi.nullable(),
    arxiv: url.nullable(),
    pdf: text.nullable(),
  })
  .refine((p) => p.status !== "published" || (p.venue && p.year && p.doi), {
    message: "A published paper needs venue, year and doi",
  });

export const siteSchema = z.strictObject({
  title: text,
  shortName: text,
  tagline: text,
  authors: z.array(person),
  supervisor: person.nullable(),
  contactEmail: z.email().nullable(),
  licence: z.strictObject({ code: text.nullable(), content: text.nullable() }),
  // shown on the Demo page: keep modelIsStub true until a trained model is in the Space
  demo: z.strictObject({ modelIsStub: z.boolean() }),
  acknowledgements: z.array(text),
  links: z.strictObject({ github: url.nullable(), space: url.nullable(), dataset: url.nullable() }),
  papers: z.strictObject({ research: paperInfo, survey: paperInfo }),
});

/* ---------- results.json ---------- */

// An experiment is either pending with no numbers, or reported with a record of
// where the numbers came from.
const provenance = z.strictObject({
  script: text,
  commit: z.string().regex(/^[0-9a-f]{7,40}$/, "git commit hash"),
  date,
  split: text,
});

const experiment = <T extends z.ZodType>(row: T) =>
  z.discriminatedUnion("status", [
    z.strictObject({ status: z.literal("pending"), data: z.array(z.never()) }),
    z.strictObject({ status: z.literal("reported"), provenance, data: z.array(row).min(1) }),
  ]);

const interval = { coverage: fraction, ciLow: fraction, ciHigh: fraction, n: count.positive() };
const insideInterval = (r: { coverage: number; ciLow: number; ciHigh: number }) =>
  r.ciLow <= r.coverage && r.coverage <= r.ciHigh;
const intervalMessage = { message: "coverage must lie between ciLow and ciHigh" };

const coverageRow = z
  .strictObject({ method: text, target: fraction, ...interval })
  .refine(insideInterval, intervalMessage);

const setSizeRow = z.strictObject({
  method: text,
  target: fraction,
  meanSize: z.number().min(0).max(4),
  // share of cases whose set holds 0, 1, 2, 3 and 4 types
  sizeShare: z
    .tuple([fraction, fraction, fraction, fraction, fraction])
    .refine((s) => Math.abs(s.reduce((a, b) => a + b, 0) - 1) < 0.005, { message: "sizeShare must add up to 1" }),
});

// accuracy = share correct among the cases the model did not defer
const abstentionRow = z.strictObject({ method: text, abstentionRate: fraction, accuracy: fraction, n: count.positive() });

// one row per confidence bin; the site computes ECE from these
const calibrationRow = z
  .strictObject({ method: text, binLow: fraction, binHigh: fraction, confidence: fraction, accuracy: fraction, n: count })
  .refine((r) => r.binLow < r.binHigh, { message: "binLow must be below binHigh" });

const subgroupRow = z
  .strictObject({ method: text, grouping: z.enum(["site", "subgroup"]), group: text, target: fraction, ...interval })
  .refine(insideInterval, intervalMessage);

export const resultsSchema = z
  .strictObject({
    // ciLevel is the confidence level of every ciLow-ciHigh interval, e.g. 0.95
    meta: z.strictObject({ dataset: text.nullable(), modelVersion: text.nullable(), ciLevel: fraction.nullable().default(null) }),
    // "series" fixes each method's chart colour for the whole site
    methods: z
      .array(z.strictObject({ id: text, label: text, series: z.number().int().min(1).max(4) }))
      .refine((m) => unique(m, (x) => x.id) && unique(m, (x) => x.series), { message: "method ids and series numbers must be unique" }),
    experiments: z.strictObject({
      coverage: experiment(coverageRow),
      setSize: experiment(setSizeRow),
      abstention: experiment(abstentionRow),
      calibration: experiment(calibrationRow),
      subgroups: experiment(subgroupRow),
    }),
  })
  .superRefine((r, ctx) => {
    const known = new Set(r.methods.map((m) => m.id));
    for (const [name, exp] of Object.entries(r.experiments)) {
      if (exp.status === "reported" && !r.meta.dataset) {
        ctx.addIssue({ code: "custom", path: ["meta", "dataset"], message: `${name} is reported, so name the dataset` });
      }
      if (exp.status === "reported" && (name === "coverage" || name === "subgroups") && !r.meta.ciLevel) {
        ctx.addIssue({ code: "custom", path: ["meta", "ciLevel"], message: `${name} has intervals, so give their confidence level` });
      }
      exp.data.forEach((row, i) => {
        const { method } = row as { method: string };
        if (!known.has(method)) {
          ctx.addIssue({ code: "custom", path: ["experiments", name, "data", i, "method"], message: `"${method}" is not listed in methods` });
        }
      });
    }
  });

/* ---------- survey_papers.json ---------- */

export const CONDITIONS = ["NAFLD", "NASH", "MAFLD", "MASLD", "MASH", "MetALD", "ALD", "other"] as const;
export const MODALITIES = ["ultrasound", "ct", "mri-pdff", "elastography", "histopathology", "ehr-labs"] as const;
export const VALIDATION = ["internal-holdout", "cross-validation", "external", "prospective", "not-reported"] as const;
export const AVAILABILITY = ["public", "on-request", "private", "not-reported"] as const;

const surveyPaper = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/, "lower case letters, digits and hyphens"),
    title: text,
    authors: z.array(text).min(1),
    year: z.number().int().min(1980).max(2100),
    venue: text.nullable(),
    doi: doi.nullable(),
    pmid: pmid.nullable(),
    url: url.nullable(),
    conditions: z.array(z.enum(CONDITIONS)).min(1),
    matteoniTypes: z.array(z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])),
    modalities: z.array(z.enum(MODALITIES)).min(1),
    task: text,
    dataset: z.strictObject({ name: text.nullable(), availability: z.enum(AVAILABILITY), patients: count.nullable() }),
    validation: z.array(z.enum(VALIDATION)).min(1),
    calibrationReported: z.boolean().nullable(), // null = not checked yet
    verified: z.boolean(),
    notes: z.string(),
  })
  .refine((p) => !p.verified || ((p.doi || p.pmid) && p.calibrationReported !== null), {
    message: "A verified paper needs a doi or pmid, and calibrationReported set to true or false",
  });

const prisma = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("pending") }),
  z.strictObject({
    status: z.literal("reported"),
    searchDate: date,
    databases: z.array(z.strictObject({ name: text, records: count })).min(1),
    otherSources: count,
    duplicatesRemoved: count,
    removedOtherReasons: count,
    screened: count,
    excludedAtScreening: count,
    soughtForRetrieval: count,
    notRetrieved: count,
    assessed: count,
    excludedWithReasons: z.array(z.strictObject({ reason: text, count })),
    included: count,
  }),
]);

export const surveySchema = z
  .strictObject({
    prisma,
    papers: z
      .array(surveyPaper)
      .refine((p) => unique(p, (x) => x.id) && unique(p, (x) => x.doi?.toLowerCase()) && unique(p, (x) => x.pmid), {
        message: "duplicate id, doi or pmid",
      }),
  })
  .superRefine(({ prisma: p, papers }, ctx) => {
    if (p.status !== "reported") return;
    const identified = p.databases.reduce((sum, d) => sum + d.records, 0) + p.otherSources;
    const excluded = p.excludedWithReasons.reduce((sum, e) => sum + e.count, 0);
    const checks: [string, number, number][] = [
      ["screened", p.screened, identified - p.duplicatesRemoved - p.removedOtherReasons],
      ["soughtForRetrieval", p.soughtForRetrieval, p.screened - p.excludedAtScreening],
      ["assessed", p.assessed, p.soughtForRetrieval - p.notRetrieved],
      ["included", p.included, p.assessed - excluded],
      ["included", p.included, papers.length],
    ];
    for (const [field, value, expected] of checks) {
      if (value !== expected) {
        ctx.addIssue({ code: "custom", path: ["prisma", field], message: `${field} is ${value}; the other numbers give ${expected}` });
      }
    }
  });

/* ---------- references.json ---------- */

export const referencesSchema = z
  .array(
    z
      .strictObject({
        id: z.string().regex(/^[a-z0-9-]+$/),
        authors: text,
        title: text,
        journal: text,
        year: z.number().int(),
        volume: text.nullable(),
        pages: text.nullable(),
        doi: doi.nullable(),
        pmid: pmid.nullable(),
        // how far the claim we cite it for has been checked
        checked: z.enum(["full-text", "abstract", "unverified"]),
      })
      .refine((r) => r.checked === "unverified" || r.doi || r.pmid, { message: "A checked reference needs a doi or pmid" }),
  )
  .refine((r) => unique(r, (x) => x.id), { message: "duplicate reference id" });

export type Site = z.infer<typeof siteSchema>;
export type Results = z.infer<typeof resultsSchema>;
export type Survey = z.infer<typeof surveySchema>;
export type References = z.infer<typeof referencesSchema>;
