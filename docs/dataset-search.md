# Dataset search for Matteoni types 1-4 (27 December 2026)

**Result: no dataset found on Kaggle that can support this classifier.**

To assign a Matteoni type you need human liver biopsy images (or a pathologist's readings) covering fat, lobular inflammation, ballooning, and Mallory-Denk bodies or fibrosis.

Searched on kaggle.com/datasets: liver histopathology, liver biopsy, NASH histology, steatosis, NAFLD, ballooning liver, fatty liver histology, MASLD, liver whole slide, liver H&E. I opened the closest candidates, not every result. Files were not downloaded or inspected.

## Kaggle candidates

| Dataset | What it is | Licence shown | Why it does not work |
|---|---|---|---|
| [BEHSOF Dataset](https://www.kaggle.com/datasets/mahendarbyra/behsof-dataset) | 1,669 ultrasound images, 113 people, NAFLD / non-NAFLD | "Other" | Ultrasound, no histology. **Original withdrawn, see below** |
| [NAFLD Liver Images with Clinical Metadata](https://www.kaggle.com/datasets/ajithdari/nafld-liver-images-with-clinical-metadata), [nafldd](https://www.kaggle.com/datasets/atharvsadavarte/nafldd), [nfldjjj](https://www.kaggle.com/datasets/atharvsadavarte/nfldjjj) | Appear to be copies of BEHSOF (folder names, file counts) | Unknown | Same, and no licence |
| [NAFLD population study](https://www.kaggle.com/datasets/utkarshx27/non-alcohol-fatty-liver-disease) | Tabular: demographics, labs, outcomes | CC0 | No histology or images |
| [Fatty Liver Progression with Biomarkers](https://www.kaggle.com/datasets/shaaz74/fatty-liver-progression-dataset-with-biomarkers) | Tabular, **fully synthetic** | not checked | Not real patients |
| [Accurate diagnosis of liver diseases through CNN](https://www.kaggle.com/datasets/soumyajitpodder124/accurate-diagnosis-of-liver-diseases-through-cnn) | A single PDF of a paper | CC BY-NC-SA 4.0 | Contains no images |
| [Liver Histopathology (Fibrosis) Ultrasound Images](https://www.kaggle.com/datasets/vibhingupta028/liver-histopathology-fibrosis-ultrasound-images) | Ultrasound, fibrosis (page not opened) | not checked | Ultrasound, not biopsy |

## Do not use BEHSOF

The Kaggle page cites a figshare original ([doi:10.6084/m9.figshare.26389069.v4](https://doi.org/10.6084/m9.figshare.26389069.v4)). figshare has removed it: "The content did not adhere to figshare's terms and conditions." The reason is not specified further. Until you know why, treat every copy as unusable.

## Outside Kaggle

| Source | Finding |
|---|---|
| [DLiPath](https://arxiv.org/abs/2506.03185) | Human donor-liver slides with ballooning grades, but no lobular inflammation label, so types 2 and 3 cannot be separated. Full slides are "available upon request"; the linked code repository returned 404 |
| [Heinemann et al. 2019](https://doi.org/10.1038/s41598-019-54904-6) | Scores all the features, but in mice and rats |
| [Podder et al. 2023](https://doi.org/10.3934/biophy.2023026) | The paper in the Kaggle PDF. Its methods say the biopsy images came from mice |

## Realistic routes

1. **A pathology department partnership** (through your supervisor): retrospective, de-identified biopsy slides with ethics committee approval, re-read by two pathologists. This fits the paper best. Two readers also let you measure the ballooning disagreement yourself.
2. **Apply to a research consortium repository** such as the NIDDK-funded NASH Clinical Research Network. I have not checked whether images are available or who may apply.
3. **Narrow the paper** to a method and protocol paper, with results marked as pending.

Using ultrasound, tabular or animal data would not support a claim about Matteoni types in patients.

## Update, 27 December 2026: one public human biopsy set

[Heinemann et al. 2022](https://doi.org/10.1038/s41598-022-23905-3) share 467 human liver biopsies at
<https://osf.io/8e7hd/>, with a `ground_truth.csv` of steatosis, inflammation, ballooning and fibrosis scores.

- **Licence: none stated on OSF.** Ask the authors for permission before using or showing any of it.
- **No Mallory-Denk body label**, so type 4 can only be judged from fibrosis.
- **Very unbalanced.** A rough mapping of the scores to types gives: type 1: 0, type 2: 6, type 3: 18, type 4: 143.
  A further 237 biopsies are missing a score, 49 have no fat, and 14 have fibrosis without ballooning.

It could support a pilot of the image pipeline. It cannot, on its own, train or test a four-type classifier.
