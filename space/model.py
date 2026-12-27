"""The model. THIS IS A STUB: replace this file when the real model is ready.

The stub turns a hash of the image's pixels into four numbers. The same picture
always gives the same numbers, and they carry no information about the picture.

A real model needs the same four names:
  IS_STUB              False
  VERSION              text shown in the app
  predict_probs(path)  four probabilities (types 1-4) that add up to 1, already calibrated
  calibration_scores() conformal scores from the held-out calibration set
"""

import hashlib
import math

from PIL import Image

try:  # present on Hugging Face; needed for ZeroGPU
    import spaces

    gpu = spaces.GPU(duration=15)
except ImportError:

    def gpu(function):
        return function


IS_STUB = True
VERSION = "stub-0"


@gpu
def predict_probs(path):
    with Image.open(path) as image:
        pixels = image.convert("RGB").resize((64, 64)).tobytes()
    digest = hashlib.sha256(pixels).digest()
    weights = [math.exp(digest[k] / 60) for k in range(4)]
    total = sum(weights)
    return [w / total for w in weights]


def calibration_scores():
    """The stub has no calibration set."""
    return None
