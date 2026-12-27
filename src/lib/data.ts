// Pages import data only from here, so every file is validated during the build.
import { z } from "zod";
import siteJson from "../../data/site.json";
import resultsJson from "../../data/results.json";
import surveyJson from "../../data/survey_papers.json";
import referencesJson from "../../data/references.json";
import { siteSchema, resultsSchema, surveySchema, referencesSchema } from "./schema";

function load<T extends z.ZodType>(file: string, schema: T, value: unknown): z.infer<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error(`data/${file} is not valid:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

export const site = load("site.json", siteSchema, siteJson);
export const results = load("results.json", resultsSchema, resultsJson);
export const survey = load("survey_papers.json", surveySchema, surveyJson);
export const references = load("references.json", referencesSchema, referencesJson);
