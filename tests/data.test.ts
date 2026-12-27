// The integrity rules, checked. All numbers below are made-up test inputs and
// never appear on the site.
import { describe, expect, it } from "vitest";
import { references, results, site, survey } from "../src/lib/data";
import { resultsSchema, siteSchema, surveySchema } from "../src/lib/schema";

const clone = <T>(value: T): any => structuredClone(value);
const provenance = { script: "test.py", commit: "abc1234", date: "2026-01-01", split: "test" };
const row = { method: "ordinal-conformal", target: 0.9, coverage: 0.5, ciLow: 0.4, ciHigh: 0.6, n: 10 };

const reported = (data: unknown[]) => {
  const r = clone(results);
  r.meta.dataset = "test set";
  r.meta.ciLevel = 0.95;
  r.experiments.coverage = { status: "reported", provenance, data };
  return r;
};

const paper = {
  id: "test-paper", title: "T", authors: ["A"], year: 2024, venue: null, doi: "10.1000/test", pmid: null, url: null,
  conditions: ["MASLD"], matteoniTypes: [], modalities: ["ct"], task: "t",
  dataset: { name: null, availability: "not-reported", patients: null },
  validation: ["external"], calibrationReported: false, verified: true, notes: "",
};

describe("shipped data files", () => {
  it("load", () => {
    expect([site, results, survey, references].every(Boolean)).toBe(true);
  });
});

describe("results rules", () => {
  it("accepts a reported experiment with provenance", () => {
    expect(resultsSchema.safeParse(reported([row])).success).toBe(true);
  });
  it("rejects numbers in a pending experiment", () => {
    const r = clone(results);
    r.experiments.coverage = { status: "pending", data: [row] };
    expect(resultsSchema.safeParse(r).success).toBe(false);
  });
  it("rejects reported numbers with no provenance", () => {
    const r = reported([row]);
    delete r.experiments.coverage.provenance;
    expect(resultsSchema.safeParse(r).success).toBe(false);
  });
  it("rejects intervals with no confidence level", () => {
    const r = reported([row]);
    r.meta.ciLevel = null;
    expect(resultsSchema.safeParse(r).success).toBe(false);
  });
  it("rejects a reported experiment with no dataset name", () => {
    const r = reported([row]);
    r.meta.dataset = null;
    expect(resultsSchema.safeParse(r).success).toBe(false);
  });
  it("rejects an unknown method and a percentage written as 90", () => {
    expect(resultsSchema.safeParse(reported([{ ...row, method: "x" }])).success).toBe(false);
    expect(resultsSchema.safeParse(reported([{ ...row, target: 90 }])).success).toBe(false);
  });
});

describe("survey rules", () => {
  const withPapers = (...papers: unknown[]) => ({ prisma: { status: "pending" }, papers });

  it("accepts a complete paper", () => {
    expect(surveySchema.safeParse(withPapers(paper)).success).toBe(true);
  });
  it("rejects a verified paper with no identifier", () => {
    expect(surveySchema.safeParse(withPapers({ ...paper, doi: null })).success).toBe(false);
  });
  it("rejects a duplicate paper", () => {
    expect(surveySchema.safeParse(withPapers(paper, { ...paper, id: "again" })).success).toBe(false);
  });
  it("rejects PRISMA counts that do not add up", () => {
    const prisma = {
      status: "reported", searchDate: "2026-01-01", databases: [{ name: "PubMed", records: 10 }], otherSources: 0,
      duplicatesRemoved: 2, removedOtherReasons: 0, screened: 8, excludedAtScreening: 6, soughtForRetrieval: 2,
      notRetrieved: 0, assessed: 2, excludedWithReasons: [{ reason: "r", count: 1 }], included: 1,
    };
    expect(surveySchema.safeParse({ prisma, papers: [paper] }).success).toBe(true);
    expect(surveySchema.safeParse({ prisma: { ...prisma, screened: 9 }, papers: [paper] }).success).toBe(false);
  });
});

describe("site rules", () => {
  it("rejects a paper marked published without venue, year and doi", () => {
    const s = clone(site);
    s.papers.research.status = "published";
    expect(siteSchema.safeParse(s).success).toBe(false);
  });
});
