"""Gradio demo: a set of possible fatty liver types, and a flag to defer.

Uploaded images are deleted as soon as they have been read, and a timed clean-up
removes any upload that was never processed. Nothing about them is logged.
"""

import math
import os
import tempfile
import threading
import time
from pathlib import Path

# Keep uploads in a folder used by nothing else: everything in it gets deleted.
os.environ["GRADIO_TEMP_DIR"] = os.environ.get("LIVER_DEMO_UPLOADS") or str(Path(tempfile.gettempdir()) / "liver-demo-uploads")
os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")

import gradio as gr  # noqa: E402

import model  # noqa: E402
from conformal import prediction_set, threshold  # noqa: E402

UPLOADS = Path(os.environ["GRADIO_TEMP_DIR"]).resolve()
CALIBRATION = model.calibration_scores()
MAX_AGE_SECONDS = 300  # longest an unprocessed upload is kept

DISCLAIMER = "**Research prototype. Not a medical device. Not for diagnosis.**"
PRIVACY = (
    "Your image is sent to the Hugging Face server that runs this app, held in a temporary file "
    "while it is read, then deleted. An upload that is never processed is removed within about five minutes. "
    "This project does not keep it, log it or train on it. "
    "Hugging Face's own privacy policy covers its servers. "
    "**Do not upload images that identify a patient.**"
)
STUB_WARNING = (
    "## ⚠ STUB MODEL: the outputs are not real\n"
    "There is no trained model yet. The numbers below are made from a fingerprint of the image file "
    "and say **nothing** about what is in it."
)


def remove(file):
    """Delete one upload, and its folder once that is empty."""
    try:
        file.unlink(missing_ok=True)
        if file.parent != UPLOADS:
            file.parent.rmdir()
    except OSError:
        pass  # folder not empty, or file still open: the next sweep gets it


def discard(path):
    if not path:
        return
    file = Path(path).resolve()
    if UPLOADS in file.parents:  # never delete anything outside our upload folder
        remove(file)


def sweep(max_age=MAX_AGE_SECONDS):
    """Remove whatever is older than max_age seconds."""
    cutoff = time.time() - max_age
    for file in list(UPLOADS.rglob("*")):
        try:
            old = file.is_file() and file.stat().st_mtime <= cutoff
        except OSError:
            continue
        if old:
            remove(file)


def keep_sweeping():
    while True:
        time.sleep(30)
        sweep()


UPLOADS.mkdir(parents=True, exist_ok=True)
sweep(0)  # anything left from an earlier run
threading.Thread(target=keep_sweeping, daemon=True).start()


def conformal_set(probs, coverage):
    """The set at a target coverage given in percent."""
    if CALIBRATION is None:
        qhat = coverage / 100  # stub only: no calibration set to take a threshold from
    else:
        qhat = threshold(CALIBRATION, 1 - coverage / 100)
    return prediction_set(probs, qhat), qhat


def render(probs, coverage):
    """Result panel. Runs without the model, so moving the slider is instant."""
    if probs is None:
        return "<p>Upload an image to see a result.</p>"
    chosen, qhat = conformal_set(probs, coverage)
    names = ", ".join(f"Type {k + 1}" for k in chosen)
    defer = len(chosen) > 1
    verdict = "⚠ Defer to a clinician" if defer else "One type in the set"
    rows = "".join(
        f'<tr><th scope="row" style="text-align:left">Type {k + 1}</th>'
        f'<td style="width:60%"><div style="background:currentColor;opacity:{1 if k in chosen else 0.3};'
        f'height:0.8rem;border-radius:4px;width:{p * 100:.1f}%"></div></td>'
        f"<td>{p * 100:.1f}%</td><td>{'in set' if k in chosen else ''}</td></tr>"
        for k, p in enumerate(probs)
    )
    basis = (
        "Stub rule: with no calibration data, the slider value is used as the threshold."
        if CALIBRATION is None
        else f"Threshold from {len(CALIBRATION)} calibration cases: "
        + ("none finite, so every type is kept." if math.isinf(qhat) else f"{qhat:.3f}.")
    )
    tag = " (STUB)" if model.IS_STUB else ""
    return (
        f'<div aria-live="polite"><h3>Prediction set{tag}: {{ {names} }}</h3><p><strong>{verdict}</strong></p>'
        f'<table style="width:100%">{rows}</table><p><small>{basis}</small></p></div>'
    )


def classify(path, coverage):
    if not path:
        return None, render(None, coverage), None
    try:
        probs = model.predict_probs(path)
    except Exception:
        # No traceback: it could carry the file name, which might name a patient.
        raise gr.Error("That file could not be read as an image, or the GPU quota is used up.", print_exception=False)
    finally:
        discard(path)
    # Clearing the input removes the page's link to the deleted file.
    return probs, render(probs, coverage), None


with gr.Blocks(title="Fatty liver type sets (research demo)", analytics_enabled=False, delete_cache=(60, 60)) as demo:
    gr.Markdown("# Knowing When Not to Call It: demo")
    gr.Markdown(DISCLAIMER)
    if model.IS_STUB:
        gr.Markdown(STUB_WARNING)
    gr.Markdown(PRIVACY)
    probs_state = gr.State(None)
    with gr.Row():
        with gr.Column():
            # A plain file input: it always reaches classify(), so a broken file is deleted too.
            image = gr.File(type="filepath", label="Liver biopsy image (PNG or JPEG, up to 10 MB)")
            coverage = gr.Slider(80, 99, value=90, step=1, label="Target coverage (%)")
        with gr.Column():
            result = gr.HTML(render(None, 90))
    gr.Markdown(f"Model: `{model.VERSION}`")
    image.upload(classify, [image, coverage], [probs_state, result, image], api_visibility="private")
    coverage.change(render, [probs_state, coverage], result, api_visibility="private", queue=False)

if __name__ == "__main__":
    demo.queue(default_concurrency_limit=1).launch(max_file_size="10mb", ssr_mode=False)
