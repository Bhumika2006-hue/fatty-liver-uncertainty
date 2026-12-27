/** Filtering, counting and export for the survey explorer. No zod here: this runs in the browser. */
import { csvText } from "./csv";
import type { Survey } from "./schema";

export type Paper = Survey["papers"][number];
type Condition = Paper["conditions"][number];
type Modality = Paper["modalities"][number];

export const CONDITION_TERMS: Condition[] = ["NAFLD", "NASH", "MAFLD", "MASLD", "MASH", "MetALD", "ALD", "other"];

export const MODALITY_LABELS: Record<Modality, string> = {
  ultrasound: "Ultrasound", ct: "CT", "mri-pdff": "MRI-PDFF", elastography: "Elastography",
  histopathology: "Histopathology", "ehr-labs": "EHR / labs",
};
export const VALIDATION_LABELS: Record<Paper["validation"][number], string> = {
  "internal-holdout": "Internal hold-out", "cross-validation": "Cross-validation", external: "External",
  prospective: "Prospective", "not-reported": "Not reported",
};
export const ACCESS_LABELS: Record<Paper["dataset"]["availability"], string> = {
  public: "Public", "on-request": "On request", private: "Private", "not-reported": "Not reported",
};

/** Rows of the gap map. Older and newer names for a condition are counted together. */
export const GROUPS: { id: string; label: string; terms: Condition[] }[] = [
  { id: "masld", label: "MASLD, NAFLD or MAFLD", terms: ["MASLD", "NAFLD", "MAFLD"] },
  { id: "mash", label: "MASH or NASH", terms: ["MASH", "NASH"] },
  { id: "metald", label: "MetALD", terms: ["MetALD"] },
  { id: "ald", label: "ALD", terms: ["ALD"] },
  { id: "other", label: "Other", terms: ["other"] },
];

export const NO_FILTERS = {
  q: "", condition: "", matteoni: "", modality: "", dataset: "", access: "", validation: "", calibration: "",
};
export type Filters = typeof NO_FILTERS;

const calibration = (p: Paper) => (p.calibrationReported === null ? "unchecked" : p.calibrationReported ? "yes" : "no");
const plain = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

export function filterPapers(papers: Paper[], f: Filters): Paper[] {
  const words = plain(f.q).split(/\s+/).filter(Boolean);
  const group = GROUPS.find((g) => `group:${g.id}` === f.condition);
  const terms: string[] = group ? group.terms : [f.condition];
  return papers.filter((p) => {
    const text = plain([p.title, ...p.authors, p.venue, p.task, p.dataset.name, p.notes, p.doi, p.pmid, p.year].join(" "));
    return (
      words.every((w) => text.includes(w)) &&
      (!f.condition || p.conditions.some((c) => terms.includes(c))) &&
      (!f.matteoni || p.matteoniTypes.some((t) => String(t) === f.matteoni)) &&
      (!f.modality || (p.modalities as string[]).includes(f.modality)) &&
      (!f.dataset || p.dataset.name === f.dataset) &&
      (!f.access || p.dataset.availability === f.access) &&
      (!f.validation || (p.validation as string[]).includes(f.validation)) &&
      (!f.calibration || calibration(p) === f.calibration)
    );
  });
}

/** Filters live in the address bar, so a filtered view can be shared. */
export function filtersFromQuery(query: string): Filters {
  const params = new URLSearchParams(query);
  const filters = { ...NO_FILTERS };
  for (const key of Object.keys(filters) as (keyof Filters)[]) filters[key] = params.get(key) ?? "";
  return filters;
}

export function filtersToQuery(f: Filters): string {
  const query = new URLSearchParams(Object.entries(f).filter(([, value]) => value)).toString();
  return query ? `?${query}` : "";
}

/** counts[row][column]: papers in a condition group that use a modality. A paper can count in several cells. */
export function gapCounts(papers: Paper[]): number[][] {
  return GROUPS.map((g) =>
    (Object.keys(MODALITY_LABELS) as Modality[]).map(
      (m) => papers.filter((p) => p.modalities.includes(m) && p.conditions.some((c) => g.terms.includes(c))).length,
    ),
  );
}

/** Colour step 0-5. Only an empty cell gets step 0. */
export const heatStep = (count: number, max: number) => (count === 0 ? 0 : Math.max(1, Math.ceil((5 * count) / max)));

const CSV_COLUMNS: [string, (p: Paper) => unknown][] = [
  ["id", (p) => p.id], ["title", (p) => p.title], ["authors", (p) => p.authors.join("; ")], ["year", (p) => p.year],
  ["venue", (p) => p.venue], ["doi", (p) => p.doi], ["pmid", (p) => p.pmid], ["url", (p) => p.url],
  ["conditions", (p) => p.conditions.join("; ")], ["matteoni_types", (p) => p.matteoniTypes.join("; ")],
  ["modalities", (p) => p.modalities.join("; ")], ["task", (p) => p.task], ["dataset", (p) => p.dataset.name],
  ["dataset_access", (p) => p.dataset.availability], ["patients", (p) => p.dataset.patients],
  ["validation", (p) => p.validation.join("; ")], ["calibration_reported", calibration],
  ["verified", (p) => (p.verified ? "yes" : "no")], ["notes", (p) => p.notes],
];

export const toCsv = (papers: Paper[]) =>
  csvText([CSV_COLUMNS.map(([name]) => name), ...papers.map((p) => CSV_COLUMNS.map(([, get]) => get(p)))]);

export interface FlowStage { stage: string; main: string[]; side: string[] }

/** Boxes of the flow diagram. Numbers that don't exist yet read "pending". */
export function prismaStages(p: Survey["prisma"]): FlowStage[] {
  const r = p.status === "reported" ? p : null;
  const n = (value: number | undefined) => `n = ${value ?? "pending"}`;
  return [
    {
      stage: "Identification",
      main: ["Records identified", ...(r ? r.databases.map((d) => `${d.name}: ${d.records}`) : ["Databases: n = pending"]), `Other sources: ${n(r?.otherSources)}`],
      side: ["Removed before screening", `Duplicates: ${n(r?.duplicatesRemoved)}`, `Other reasons: ${n(r?.removedOtherReasons)}`],
    },
    { stage: "Screening", main: ["Records screened", n(r?.screened)], side: ["Records excluded", n(r?.excludedAtScreening)] },
    { stage: "Retrieval", main: ["Reports sought for retrieval", n(r?.soughtForRetrieval)], side: ["Reports not retrieved", n(r?.notRetrieved)] },
    {
      stage: "Eligibility",
      main: ["Reports assessed for eligibility", n(r?.assessed)],
      side: ["Reports excluded", ...(r ? r.excludedWithReasons.map((e) => `${e.reason}: ${e.count}`) : [n(undefined)])],
    },
    { stage: "Included", main: ["Studies included in the review", n(r?.included)], side: [] },
  ];
}

/** Word wrap for SVG text, which cannot wrap by itself. */
export function wrap(line: string, width: number): string[] {
  const out: string[] = [];
  for (const word of line.split(/\s+/)) {
    const last = out.at(-1);
    if (last !== undefined && last.length + word.length < width) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}
