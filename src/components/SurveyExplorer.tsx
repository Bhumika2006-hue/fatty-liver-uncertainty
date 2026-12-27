import { useEffect, useState } from "react";
import {
  ACCESS_LABELS, CONDITION_TERMS, GROUPS, MODALITY_LABELS, NO_FILTERS, VALIDATION_LABELS,
  filterPapers, filtersFromQuery, filtersToQuery, gapCounts, heatStep, toCsv, type Filters, type Paper,
} from "../lib/survey";

const CALIBRATION = { yes: "Yes", no: "No", unchecked: "Not checked" };
const modalities = Object.entries(MODALITY_LABELS) as [keyof typeof MODALITY_LABELS, string][];

export default function SurveyExplorer({ papers, searchFinished }: { papers: Paper[]; searchFinished: boolean }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setFilters(filtersFromQuery(location.search));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) history.replaceState(null, "", location.pathname + filtersToQuery(filters) + location.hash);
  }, [filters, ready]);

  const empty = papers.length === 0;
  const disabled = !ready || empty;
  const shown = filterPapers(papers, filters);
  const active = Object.values(filters).filter(Boolean).length;
  const set = (key: keyof Filters) => (event: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [key]: event.target.value }));

  const select = (key: keyof Filters, label: string, options: [string, string][]) => (
    <label>
      {label}
      <select value={filters[key]} onChange={set(key)} disabled={disabled}>
        <option value="">Any</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );

  function download() {
    const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(shown)], { type: "text/csv" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "survey_papers_filtered.csv" });
    link.click();
    URL.revokeObjectURL(url);
  }

  const counts = gapCounts(papers);
  const max = Math.max(0, ...counts.flat());

  return (
    <>
      <section className="section" id="papers" aria-labelledby="papers-h">
        <h2 id="papers-h">{searchFinished ? "Reviewed papers" : "Papers"}</h2>
        <div className="filter-panel" data-open={open}>
          <label className="filter-search">
            Search title, author, task or dataset
            <input type="search" value={filters.q} onChange={set("q")} disabled={disabled} />
          </label>
          <button type="button" className="btn filters-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            Filters{active ? ` (${active} on)` : ""}
          </button>
          <div className="filters">
            {select("condition", "Condition / nomenclature", [
              ...GROUPS.filter((g) => g.terms.length > 1).map((g): [string, string] => [`group:${g.id}`, g.label]),
              ...CONDITION_TERMS.map((t): [string, string] => [t, t === "other" ? "Other" : `${t} (exact term)`]),
            ])}
            {papers.some((p) => p.matteoniTypes.length > 0) &&
              select("matteoni", "Matteoni type", ["1", "2", "3", "4"].map((t) => [t, `Type ${t}`]))}
            {select("modality", "Modality", modalities)}
            {select("dataset", "Dataset",
              [...new Set(papers.flatMap((p) => p.dataset.name ?? []))].sort().map((d) => [d, d]))}
            {select("access", "Data access", Object.entries(ACCESS_LABELS))}
            {select("validation", "Validation", Object.entries(VALIDATION_LABELS))}
            {select("calibration", "Reports calibration", Object.entries(CALIBRATION))}
          </div>
        </div>

        <div className="row my-4">
          <p className="m-0" role="status">
            {empty ? "Paper list pending" : `Showing ${shown.length} of ${papers.length} papers`}
          </p>
          {active > 0 && <button type="button" className="btn" onClick={() => setFilters(NO_FILTERS)}>Reset filters</button>}
          <button type="button" className="btn" onClick={download} disabled={!ready || shown.length === 0}>
            Download these rows (CSV)
          </button>
        </div>

        {shown.length === 0 ? (
          <div className="pending">
            <strong>{empty ? "No papers listed yet" : "No papers match these filters"}</strong>
            <span>{empty ? "The reviewed papers will appear here once the list is added." : "Change or reset the filters."}</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="papers" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  {["Study", "Condition", "Modality", "Dataset", "Validation", "Calibration", "Identifier"].map((h) => (
                    <th key={h} scope="col" role="columnheader">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {shown.map((p) => (
                  <tr key={p.id} role="row">
                    <th scope="row" role="rowheader" className="study">
                      <strong>{p.title}</strong>
                      <div className="small muted">
                        {p.authors[0]}{p.authors.length > 1 && " et al."} · {p.year}{p.venue && ` · ${p.venue}`}
                      </div>
                      {!p.verified && <span className="badge">? Unverified</span>}
                      <details className="small">
                        <summary>Details</summary>
                        <div>Task: {p.task}</div>
                        <div>Authors: {p.authors.join(", ")}</div>
                        {p.notes && <div>Notes: {p.notes}</div>}
                      </details>
                    </th>
                    <td role="cell" data-label="Condition">
                      <span>{p.conditions.map((c) => (c === "other" ? "Other" : c)).join(", ")}{p.matteoniTypes.length > 0 && ` · types ${p.matteoniTypes.join(", ")}`}</span>
                    </td>
                    <td role="cell" data-label="Modality"><span>{p.modalities.map((m) => MODALITY_LABELS[m]).join(", ")}</span></td>
                    <td role="cell" data-label="Dataset">
                      <span>
                        {p.dataset.name ?? "Not named"} · {ACCESS_LABELS[p.dataset.availability]}
                        {p.dataset.patients !== null && ` · ${p.dataset.patients} patients`}
                      </span>
                    </td>
                    <td role="cell" data-label="Validation"><span>{p.validation.map((v) => VALIDATION_LABELS[v]).join(", ")}</span></td>
                    <td role="cell" data-label="Calibration">
                      <span>{p.calibrationReported === null ? "Not checked" : p.calibrationReported ? "Yes" : "No"}</span>
                    </td>
                    <td role="cell" data-label="Identifier">
                      <span>
                        {p.doi && <a href={`https://doi.org/${p.doi}`}>doi:{p.doi}</a>}
                        {p.pmid && <> <a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}>PMID {p.pmid}</a></>}
                        {!p.doi && !p.pmid && (p.url ? <a href={p.url}>Link</a> : "None yet")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section" id="gaps" aria-labelledby="gaps-h">
        <h2 id="gaps-h">Gap map: condition by modality</h2>
        {empty && <p><span className="badge">Pending paper list</span> Dashes are placeholders, not findings.</p>}
        {!empty && !searchFinished && <p><span className="badge">Starter list only</span> These counts are not a finding about the literature.</p>}
        <div className="table-wrap" tabIndex={0} role="group" aria-label="Gap map, scrolls sideways on small screens">
          <table className="heat">
            <caption className="small muted">Number of listed papers. Select a count to see those papers.</caption>
            <thead>
              <tr>
                <th scope="col">Condition</th>
                {modalities.map(([id, label]) => <th key={id} scope="col">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {GROUPS.map((group, row) => (
                <tr key={group.id}>
                  <th scope="row">{group.label}</th>
                  {modalities.map(([id, label], column) => {
                    const count = counts[row]![column]!;
                    const step = heatStep(count, max);
                    const style = { background: `var(--heat-${step})`, color: `var(--heat-${step > 3 ? "high" : "low"}-ink)` };
                    return (
                      <td key={id} style={style}>
                        {empty ? <span aria-label="pending">–</span> : count === 0 ? 0 : (
                          <button
                            type="button"
                            disabled={!ready}
                            aria-label={`${count} ${count === 1 ? "paper" : "papers"}: ${group.label}, ${label}. Show in the table.`}
                            onClick={() => {
                              setFilters({ ...NO_FILTERS, condition: `group:${group.id}`, modality: id });
                              document.getElementById("papers")!.scrollIntoView();
                            }}
                          >
                            {count}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted mt-4">
          A paper covering several conditions or modalities is counted in each cell. Older and newer names are counted
          together, although their definitions differ. Zero means no listed paper, not proof that no study exists.
        </p>
      </section>
    </>
  );
}
