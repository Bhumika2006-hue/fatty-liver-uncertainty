import { describe, expect, it } from "vitest";
import { bibtex } from "../src/lib/bibtex";

const paper = { title: "Sets & Types", status: null, year: null, venue: null, doi: null, arxiv: null, pdf: null } as const;
const authors = [
  { name: "Test Person", affiliation: null, orcid: null, url: null },
  { name: "Other Author", affiliation: null, orcid: null, url: null },
];

describe("bibtex", () => {
  it("leaves out unknown authors and says the work is unpublished", () => {
    const out = bibtex(paper, [], "key");
    expect(out).toContain("@misc{key,");
    expect(out).not.toContain("author");
    expect(out).toContain("{Unpublished work in progress}");
    expect(out).not.toContain("[");
  });
  it("joins authors and escapes special characters", () => {
    const out = bibtex(paper, authors, "key");
    expect(out).toContain("@misc{personsets,");
    expect(out).toContain("{Test Person and Other Author}");
    expect(out).toContain("{{Sets \\& Types}}");
  });
  it("writes a published paper as an article with no status note", () => {
    const out = bibtex({ ...paper, status: "published", year: 2027, venue: "J", doi: "10.1000/x" }, authors, "key");
    expect(out).toContain("@article{person2027sets,");
    expect(out).toContain("journal= {J}");
    expect(out).not.toContain("note");
  });
});
