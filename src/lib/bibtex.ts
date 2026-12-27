import type { Site } from "./schema";

type Paper = Site["papers"]["research"];

const escape = (value: string) => value.replace(/([&%$#_])/g, "\\$1");
const word = (value: string) => value.normalize("NFKD").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

const STATUS_NOTE = { "in-preparation": "Manuscript in preparation", submitted: "Manuscript submitted for review" };

/** BibTeX for one paper. Parts that are not known are left out, never guessed. */
export function bibtex(paper: Paper, authors: Site["authors"], fallbackKey: string): string {
  const surname = authors[0]?.name.trim().split(/\s+/).at(-1);
  const firstWord = paper.title.split(/\s+/).find((w) => word(w).length > 3) ?? "paper";
  const key = surname ? `${word(surname)}${paper.year ?? ""}${word(firstWord)}` : fallbackKey;
  const type = paper.status === "published" ? "article" : paper.status === "preprint" || !paper.status ? "misc" : "unpublished";

  const fields: [string, string | null][] = [
    ["title", `{${escape(paper.title)}}`], // extra braces keep the capitals
    ["author", authors.length ? escape(authors.map((a) => a.name).join(" and ")) : null],
    ["journal", type === "article" && paper.venue ? escape(paper.venue) : null],
    ["year", paper.year ? String(paper.year) : null],
    ["doi", paper.doi],
    ["url", paper.arxiv],
    [
      "note",
      !paper.status
        ? "Unpublished work in progress"
        : paper.status === "in-preparation" || paper.status === "submitted"
          ? STATUS_NOTE[paper.status]
          : null,
    ],
  ];

  const lines = fields.filter(([, value]) => value).map(([name, value]) => `  ${name.padEnd(7)}= {${value}}`);
  return `@${type}{${key},\n${lines.join(",\n")}\n}`;
}
