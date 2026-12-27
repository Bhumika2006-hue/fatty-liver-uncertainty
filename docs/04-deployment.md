# Putting the site and demo online

Both are free. You need a GitHub account and a Hugging Face account.

## Before you publish

- [ ] Read the Background page and the ethics statement on the Reproducibility page. Ideally a pathologist or your supervisor reads them too.
- [ ] Check the experiment plan page: it describes what **you** are committing to test.
- [ ] Skim the survey starter list. Read a paper before you cite it.
- [ ] Choose licences if you want others to reuse your work (MIT for code and CC BY 4.0 for text are common). With no licence, nobody may reuse it.
- [ ] A public repository also publishes your contact email and the planning notes in `docs/` and `design/`.

## Website on GitHub Pages

1. Create an empty repository on GitHub.
2. In a terminal in the project folder, run these one at a time, replacing `<user>` and `<repo>`:

```powershell
git init
git add .
git commit -m "First version of the project website"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

3. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab. If the first run failed because Pages was not switched on yet, run it again.

The site appears at `https://<user>.github.io/<repo>/`. Every later push tests, builds, checks and publishes it.

## Website on Vercel (instead of GitHub Pages)

1. Sign in to Vercel with GitHub and import the repository. Vercel detects Astro; keep its defaults.
2. Add an environment variable `SITE_URL` with the address Vercel gives you (for example `https://my-project.vercel.app`), then redeploy. This adds the canonical link and the preview image.

Leave `BASE_PATH` unset. If you use only Vercel, delete `.github/workflows/deploy.yml`.

## Demo on Hugging Face

ZeroGPU is free for accounts with a verified email that are **older than 30 days**, for up to 2 Spaces
([Hugging Face documentation](https://huggingface.co/docs/hub/spaces-zerogpu)). Visitors who are not signed in get
2 GPU-minutes a day.

1. On huggingface.co choose **New → Space**. SDK: **Gradio**. Hardware: **ZeroGPU**. Visibility: **Public**.
2. Open **Files → Add file → Upload files** and upload these from the `space` folder:
   `app.py`, `conformal.py`, `model.py`, `requirements.txt`, `README.md`.
3. Wait for the build to finish, then upload a picture that is not a patient image and check the stub warning is shown.
4. Put the Space's address in `data/site.json` and push:

```json
"links": { "github": "https://github.com/<user>/<repo>", "space": "https://huggingface.co/spaces/<user>/<space>", "dataset": null }
```

The Demo page then offers to load the Space.

## Swapping in the real model

1. Replace `space/model.py`, keeping the four names listed at the top of the file. `calibration_scores()` must return the scores from your calibration set, not from the training or test data.
2. Add its packages to `space/requirements.txt`.
3. Set `"modelIsStub": false` in `data/site.json`, and edit the description in `space/README.md`.
4. In `space/test_app.py`, replace `test_stub_is_labelled`, which fails on purpose once the stub is gone.
5. Check the Demo page text still describes what the app does.

## Testing the demo app on your computer

```powershell
pip install gradio==6.34.0 spaces -r space/requirements.txt
```

```powershell
cd space; python -m unittest -v
```
