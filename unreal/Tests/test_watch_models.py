"""Round-trip real Three.js watch geometry. No editor or GPU is involved."""
import csv
import importlib.util
import io
import json
from pathlib import Path
import struct
import sys
import subprocess
import tempfile
import unittest

TOOLS = Path(__file__).resolve().parents[1] / "Tools"
SPEC = importlib.util.spec_from_file_location("watch_import", TOOLS / "import_ritual_models.py")
watch_import = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(watch_import)


class WatchModels(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.folder = Path(temp.name)
        cls.command = [sys.executable, "-B", TOOLS / "export_watch.py", cls.folder]
        subprocess.run(cls.command, check=True)

    def test_round_trip(self):
        manifest = self.folder / "manifest.json"
        files = watch_import.validate(self.folder)
        original = manifest.read_bytes()
        profiles = json.loads(original)["profiles"]
        self.assertEqual(len(files), 3)
        self.assertEqual(len({p["sha256"] for p in profiles}), 3)
        for profile in profiles:
            self.assertGreater(profile["triangles"], 30000)
            self.assertGreater(int(profile["seed"]), 2**53)
        subprocess.run(self.command, check=True)
        self.assertEqual(original, manifest.read_bytes())
        self.assertEqual(files, watch_import.validate(self.folder))

    def test_invalid_assets(self):
        profile = json.loads((self.folder / "manifest.json").read_bytes())["profiles"][0]
        path = self.folder / profile["file"]
        original = path.read_bytes()
        damaged = bytearray(original)
        chunk = struct.unpack_from("<I", damaged, 12)[0]
        doc = json.loads(damaged[20:20+chunk])
        index = doc["meshes"][0]["primitives"][0]["indices"]
        view = doc["bufferViews"][doc["accessors"][index]["bufferView"]]
        start = 28 + chunk + view["byteOffset"]
        damaged[start:start + 4] = b"\xff" * 4
        try:
            path.write_bytes(damaged)
            with self.assertRaisesRegex(ValueError, "digest"):
                watch_import.validate(self.folder)
            with self.assertRaisesRegex(ValueError, "Index outside"):
                watch_import.inspect_mesh(damaged, profile)
            with self.assertRaisesRegex(ValueError, "GLB header"):
                watch_import.inspect_mesh(original[:-1], profile)
            with self.assertRaisesRegex(ValueError, "Dimensions"):
                watch_import.inspect_mesh(original, dict(profile, dimensions=[0, 0, 0]))
        finally:
            path.write_bytes(original)

    def test_reference_comparator(self):
        command = ["node", TOOLS / "compare_watch.mjs", self.folder]
        text = subprocess.check_output(command, text=True)
        rows = list(csv.DictReader(io.StringIO(text)))
        self.assertEqual(len(rows), 12)
        self.assertEqual([int(row["phase"]) for row in rows], [0, 1, 2, 3] * 3)
        for row in rows:
            self.assertEqual(float(row["height_cm"]) > 0, row["phase"] != "0")
        # A local round trip checks parsing, tolerances and refusal of a
        # mis-scaled camera. Only the editor can supply actual observations.
        fixture = self.folder / "reference.csv"
        fixture.write_text(text)
        subprocess.run(command + [fixture], check=True)
        fixture.write_text(text.replace(",800,", ",8,", 1))
        result = subprocess.run(command + [fixture], text=True, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("distance_cm", result.stderr)
