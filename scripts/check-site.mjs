// Checks the built site in dist/: internal links and anchors, the disclaimer, headings and alt text.
// Add --external to also request every outside link.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const dist = "dist";
const base = `/${(process.env.BASE_PATH ?? "").replace(/^\/|\/$/g, "")}/`.replace("//", "/");
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : join(dir, e.name)));
const pages = files(dist).filter((f) => f.endsWith(".html"));
const problems = [];
const external = new Set();
let links = 0;

// Scripts and styles hold strings that only look like markup.
const markup = (file) => readFileSync(file, "utf8").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, (m) => m.slice(0, m.indexOf(">") + 1));
const decode = (s) => s.replaceAll("&amp;", "&").replaceAll("&#38;", "&");
const ids = (html) => [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);

for (const page of pages) {
  const name = relative(dist, page).replaceAll("\\", "/");
  const html = markup(page);
  const fail = (text) => problems.push(`${name}: ${text}`);

  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = decode(raw);
    if (/^(mailto:|data:)/.test(url)) continue;
    if (/^https?:/.test(url)) { external.add(url); continue; }
    links++;
    const [path, anchor] = url.split("#");
    let target = page;
    if (path) {
      if (!path.startsWith(base)) { fail(`link ignores the base path: ${url}`); continue; }
      target = join(dist, decodeURIComponent(path.slice(base.length).split("?")[0]));
      if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
      if (!existsSync(target)) { fail(`broken link: ${url}`); continue; }
    }
    if (anchor && !ids(markup(target)).includes(anchor)) fail(`missing anchor: ${url}`);
  }

  const duplicates = ids(html).filter((id, i, all) => all.indexOf(id) !== i);
  if (duplicates.length) fail(`repeated id: ${[...new Set(duplicates)].join(", ")}`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) fail("needs exactly one h1");
  if (!/<title>[^<]+<\/title>/.test(html)) fail("no title");
  if (!/<meta name="description" content="[^"]+"/.test(html)) fail("no description");
  if (!html.includes('<html lang="en"')) fail("no language");
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt=/.test(tag)) fail(`image without alt: ${tag}`);
  for (const [tag] of html.matchAll(/<svg\b[^>]*role="img"[^>]*>/g)) if (!/aria-label(ledby)?=/.test(tag)) fail("diagram without a text label");
  if (html.includes("TEST FIXTURE")) fail("test data left in the page");
  if (!html.includes("Not a medical device. Not for diagnosis.")) fail("no disclaimer");
  const placeholder = html.match(/coming soon|\[(Authors|Affiliation|name|status|licence|Pending|To be [a-z]+|to be [a-z]+|not yet [a-z]+)[^\]<]*\]/i);
  if (placeholder) fail(`placeholder text: ${placeholder[0]}`);
}

// The home and demo pages need the prominent notice, not only the footer line.
for (const name of ["index.html", "demo/index.html"]) {
  const main = markup(join(dist, name)).split(/<main\b/)[1]?.split("</main>")[0] ?? "";
  if (!/class="notice[^"]*"[\s\S]*?Not a medical device/.test(main)) problems.push(`${name}: no disclaimer notice in the page body`);
}

console.log(`${pages.length} pages, ${links} internal links, ${external.size} outside links`);

if (process.argv.includes("--external")) {
  for (const url of [...external].sort()) {
    let status;
    try {
      // doi.org answers with a redirect to the publisher, which often blocks scripts; the redirect is what matters.
      const response = await fetch(url, { redirect: url.startsWith("https://doi.org/") ? "manual" : "follow", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "link-check" } });
      status = response.status;
    } catch (error) {
      status = error.name;
    }
    const ok = typeof status === "number" && status < 400;
    console.log(`${ok ? "ok  " : "LOOK"} ${status} ${url}`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("no problems found");
