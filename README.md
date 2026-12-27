# Knowing When Not to Call It: project website

- Website: <https://bhumika2006-hue.github.io/fatty-liver-uncertainty/>
- Demo (stub model): <https://huggingface.co/spaces/bhumika-tewari-282006/fatty-liver-demo>

Public companion to the research paper and the systematic review.
**Research prototype. Not a medical device. Not for diagnosis.**

## Setup

Needs **Node 22.23 or newer** (Node 20 will not start the site).

```powershell
winget install OpenJS.NodeJS.LTS
```

Open a new terminal, then:

```powershell
npm install
```

```powershell
npm run dev
```

| Command | Does |
|---|---|
| `npm run dev` | Local site at http://localhost:4321 |
| `npm test` | Checks the data rules |
| `npm run build` | Type check, validate data, build into `dist/` |
| `npm run check:contrast` | Colour contrast in both themes |
| `npm run check:site` | After a build: links, anchors, disclaimer, headings, alt text (add `-- --external` for outside links) |

## Where things are

| Path | Contents |
|---|---|
| `data/` | **Everything you edit**: authors, links, results, survey papers, references |
| `space/` | The Gradio demo app for Hugging Face. `model.py` is a **stub** |
| `src/pages/` | One file per page |
| `src/components/`, `src/layouts/` | Header, footer, disclaimer, page frame |
| `src/styles/` | Colours and sizes (`tokens.css`), components |
| `src/lib/schema.ts` | The rules for the data files |
| `docs/` | Wireframes, design system, data guide, dataset search, deployment, QA |

Field-by-field guide: [docs/03-data-schema.md](docs/03-data-schema.md).
Putting it online: [docs/04-deployment.md](docs/04-deployment.md).
What was tested: [docs/05-qa-checklist.md](docs/05-qa-checklist.md).

## Rules

- No invented results, citations or metrics. Unmeasured results stay `pending`.
- No patient data or training images in this repository.
- Check a dataset's licence before showing any sample image.
