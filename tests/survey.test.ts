import { describe, expect, it } from "vitest";
import { surveySchema, CONDITIONS, MODALITIES, VALIDATION, AVAILABILITY } from "../src/lib/schema";
import {
  ACCESS_LABELS, CONDITION_TERMS, GROUPS, MODALITY_LABELS, NO_FILTERS, VALIDATION_LABELS,
  filterPapers, filtersFromQuery, filtersToQuery, gapCounts, heatStep, prismaStages, toCsv, wrap, type Paper,
} from "../src/lib/survey";

// Invented test fixtures. They exist only here and are never shown on the site.
const paper = (over: Partial<Paper>): Paper => ({
  id: "fixture", title: "Test fixture", authors: ["Test Author"], year: 2000, venue: null, doi: null, pmid: null,
  url: null, conditions: ["NAFLD"], matteoniTypes: [], modalities: ["ct"], task: "test",
  dataset: { name: null, availability: "not-reported", patients: null }, validation: ["not-reported"],
  calibrationReported: null, verified: false, notes: "", ...over,
});
const a = paper({ id: "a", title: "Alpha, \"quoted\"", conditions: ["NASH"], modalities: ["ultrasound", "ct"], matteoniTypes: [2, 3], calibrationReported: true });
const b = paper({ id: "b", title: "Béta", conditions: ["MASLD"], dataset: { name: "Fixture set", availability: "public", patients: 5 }, validation: ["external"], calibrationReported: false });
const c = paper({ id: "c", title: "=Gamma", conditions: ["ALD"] });
const ids = (filters: Partial<typeof NO_FILTERS>) => filterPapers([a, b, c], { ...NO_FILTERS, ...filters }).map((p) => p.id);

describe("survey explorer", () => {
  it("offers every value the schema allows", () => {
    expect(CONDITION_TERMS).toEqual([...CONDITIONS]);
    expect(Object.keys(MODALITY_LABELS)).toEqual([...MODALITIES]);
    expect(Object.keys(VALIDATION_LABELS)).toEqual([...VALIDATION]);
    expect(Object.keys(ACCESS_LABELS)).toEqual([...AVAILABILITY]);
    expect(GROUPS.flatMap((g) => g.terms).sort()).toEqual([...CONDITIONS].sort());
  });

  it("filters by each field, alone and together", () => {
    expect(ids({})).toEqual(["a", "b", "c"]);
    expect(ids({ q: "beta" })).toEqual(["b"]);
    expect(ids({ condition: "NASH" })).toEqual(["a"]);
    expect(ids({ condition: "group:masld" })).toEqual(["b"]);
    expect(ids({ matteoni: "3" })).toEqual(["a"]);
    expect(ids({ modality: "ct" })).toEqual(["a", "b", "c"]);
    expect(ids({ dataset: "Fixture set" })).toEqual(["b"]);
    expect(ids({ access: "public" })).toEqual(["b"]);
    expect(ids({ validation: "external" })).toEqual(["b"]);
    expect(ids({ calibration: "yes" })).toEqual(["a"]);
    expect(ids({ calibration: "no" })).toEqual(["b"]);
    expect(ids({ calibration: "unchecked" })).toEqual(["c"]);
    expect(ids({ modality: "ct", condition: "ALD" })).toEqual(["c"]);
  });

  it("keeps filters in the address bar", () => {
    const filters = { ...NO_FILTERS, q: "liver fat", condition: "group:mash" };
    expect(filtersFromQuery(filtersToQuery(filters))).toEqual(filters);
    expect(filtersToQuery(NO_FILTERS)).toBe("");
  });

  it("counts the gap map", () => {
    const counts = gapCounts([a, b, c]);
    expect(counts[0]).toEqual([0, 1, 0, 0, 0, 0]); // masld row: b on CT
    expect(counts[1]).toEqual([1, 1, 0, 0, 0, 0]); // mash row: a
    expect([0, 1, 5, 10].map((n) => heatStep(n, 10))).toEqual([0, 1, 3, 5]);
  });

  it("writes safe CSV", () => {
    const lines = toCsv([a, c]).split("\r\n");
    expect(lines[0]).toMatch(/^id,title,authors/);
    expect(lines[1]).toContain('"Alpha, ""quoted"""');
    expect(lines[2]).toContain(",'=Gamma,");
    expect(toCsv([]).split("\r\n")).toHaveLength(2); // header only
  });

  it("shows pending, not zero, before the search is reported", () => {
    const text = prismaStages({ status: "pending" }).flatMap((s) => [...s.main, ...s.side]).join(" ");
    expect(text).toContain("n = pending");
    expect(text).not.toMatch(/\d/);
  });

  it("shows the reported numbers", () => {
    const { prisma } = surveySchema.parse({
      prisma: {
        status: "reported", searchDate: "2000-01-01", databases: [{ name: "Fixture DB", records: 10 }], otherSources: 0,
        duplicatesRemoved: 2, removedOtherReasons: 0, screened: 8, excludedAtScreening: 5, soughtForRetrieval: 3,
        notRetrieved: 0, assessed: 3, excludedWithReasons: [{ reason: "Not imaging", count: 2 }], included: 1,
      },
      papers: [a],
    });
    const stages = prismaStages(prisma);
    expect(stages[0]!.main).toContain("Fixture DB: 10");
    expect(stages[3]!.side).toContain("Not imaging: 2");
    expect(stages[4]!.main).toContain("n = 1");
    expect(wrap("Reports assessed for eligibility", 18)).toEqual(["Reports assessed", "for eligibility"]);
  });
});
