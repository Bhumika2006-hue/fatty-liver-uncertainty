import { survey } from "../lib/data";
import { toCsv } from "../lib/survey";

// Built as a static file at /survey_papers.csv
export const GET = () =>
  new Response("\uFEFF" + toCsv(survey.papers), { headers: { "Content-Type": "text/csv; charset=utf-8" } });
