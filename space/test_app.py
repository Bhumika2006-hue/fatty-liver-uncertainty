"""Run with: python -m unittest -v  (from the space folder)"""

import json
import math
import os
import shutil
import tempfile
import time
import unittest
from pathlib import Path

os.environ["LIVER_DEMO_UPLOADS"] = tempfile.mkdtemp(prefix="liver-demo-test-")

from PIL import Image  # noqa: E402

import app  # noqa: E402
import model  # noqa: E402
from conformal import prediction_set, threshold  # noqa: E402

CASES = Path(__file__).resolve().parent.parent / "tests" / "conformal-cases.json"
SECRET = "PATIENT-NAME-scan"


def uploads():
    """Files with anything in them. Gradio also leaves empty, randomly named files; the sweep removes those."""
    return [p for p in app.UPLOADS.rglob("*") if p.is_file() and p.stat().st_size]


class Logic(unittest.TestCase):
    @unittest.skipUnless(CASES.exists(), "shared cases are only in the website repository")
    def test_matches_the_website(self):
        cases = json.loads(CASES.read_text())
        for c in cases["sets"]:
            self.assertEqual(prediction_set(c["probs"], c["qhat"]), c["set"], c)
        for c in cases["thresholds"]:
            expected = math.inf if c["qhat"] is None else c["qhat"]
            self.assertEqual(threshold(c["scores"], c["alpha"]), expected, c)

    def test_stub_is_labelled(self):
        self.assertTrue(model.IS_STUB)
        self.assertIn("STUB", app.render([0.4, 0.3, 0.2, 0.1], 90))

    def test_higher_coverage_never_shrinks_the_set(self):
        probs = [0.1, 0.55, 0.3, 0.05]
        sizes = [len(app.conformal_set(probs, c)[0]) for c in range(80, 100)]
        self.assertEqual(sizes, sorted(sizes))

    def test_discard_leaves_other_files_alone(self):
        with tempfile.NamedTemporaryFile(delete=False) as other:
            pass
        app.discard(other.name)
        self.assertTrue(os.path.exists(other.name))
        os.unlink(other.name)


class Privacy(unittest.TestCase):
    """Uploads through the running server, the way a browser does."""

    @classmethod
    def setUpClass(cls):
        cls.folder = Path(tempfile.mkdtemp())
        app.demo.queue(default_concurrency_limit=1).launch(
            prevent_thread_lock=True, max_file_size="10mb", ssr_mode=False, quiet=True
        )
        cls.url = app.demo.local_url.rstrip("/")

    @classmethod
    def tearDownClass(cls):
        app.demo.close()
        shutil.rmtree(cls.folder, ignore_errors=True)

    def send(self, name, content):
        """Upload a file and run the upload event."""
        import httpx

        upload = httpx.post(f"{self.url}/gradio_api/upload", files={"files": (name, content)})
        upload.raise_for_status()
        stored = upload.json()[0]
        self.assertTrue(Path(stored).exists())
        event = next(i for i, d in enumerate(app.demo.fns.values()) if d.name == "classify")
        data = [{"path": stored, "orig_name": name, "meta": {"_type": "gradio.FileData"}}, 90]
        join = httpx.post(
            f"{self.url}/gradio_api/queue/join",
            json={"data": data, "fn_index": event, "session_hash": "test", "event_data": None, "trigger_id": None},
        )
        join.raise_for_status()
        with httpx.stream("GET", f"{self.url}/gradio_api/queue/data?session_hash=test", timeout=30) as stream:
            for line in stream.iter_lines():
                if '"process_completed"' in line:
                    return json.loads(line.removeprefix("data: "))

    def test_upload_that_is_never_processed_is_swept(self):
        import httpx

        httpx.post(f"{self.url}/gradio_api/upload", files={"files": (f"{SECRET}.png", b"abandoned")}).raise_for_status()
        deadline = time.time() + 5  # the server moves uploads into place just after replying
        while not uploads() and time.time() < deadline:
            time.sleep(0.1)
        app.sweep(0)
        self.assertEqual(uploads(), [])

    def test_image_is_deleted_after_use(self):
        source = self.folder / "ok.png"
        Image.new("RGB", (80, 60), (180, 90, 120)).save(source)
        reply = self.send(f"{SECRET}.png", source.read_bytes())
        self.assertTrue(reply["success"], reply)
        self.assertIn("STUB", json.dumps(reply))
        self.assertNotIn(SECRET, json.dumps(reply))
        self.assertEqual(uploads(), [])

    def test_broken_file_is_deleted_too(self):
        reply = self.send(f"{SECRET}.png", b"this is not an image")
        self.assertFalse(reply["success"], reply)
        self.assertNotIn(SECRET, json.dumps(reply))
        self.assertEqual(uploads(), [])


if __name__ == "__main__":
    unittest.main()
