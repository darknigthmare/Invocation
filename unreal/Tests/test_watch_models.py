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
        doc = json.loads(damaged[20 : 20 + chunk])
        index = doc["meshes"][0]["primitives"][0]["indices"]
        view = doc["bufferViews"][doc["accessors"][index]["bufferView"]]
        start = 28 + chunk + view["byteOffset"]
        damaged[start : start + 4] = b"\xff" * 4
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


class WatchPerformances(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.folder = Path(temp.name)
        cls.export = [sys.executable, "-B", TOOLS / "export_watch.py", cls.folder, "--animation"]
        subprocess.run(cls.export, check=True)

    def test_loops_and_bindings(self):
        files = watch_import.validate(self.folder, animated=True)
        self.assertEqual(list(files.keys()), list(watch_import.SPECIES))
        result = subprocess.check_output(["node", TOOLS / "compare_animation.mjs", self.folder])
        reports = json.loads(result)
        self.assertEqual([r["id"] for r in reports], list(files))
        for report in reports:
            self.assertEqual(report["clips"], 6)
            self.assertEqual(report["frames"], 42)
            self.assertLess(report["max_m"], 1e-5)
            self.assertLess(report["seam_m"], 1e-5)

    def test_clip_names(self):
        names = [f"Anim_INF_3_{clip}_Take" for clip in watch_import.CLIPS]
        keys = watch_import.clip_keys(reversed(names))
        self.assertEqual(keys["Accueil"], "Anim_INF_3_Accueil_Take")
        for bad in (
            names[1:],
            names + [names[0]],
            names + ["inconnu"],
            names[1:] + ["Alerte_Veille"],
            names[1:] + ["ReVeille"],
        ):
            with self.assertRaises(ValueError):
                watch_import.clip_keys(bad)

    def test_invalid_animation(self):
        profile = json.loads((self.folder / "manifest.json").read_bytes())["profiles"][0]
        data = (self.folder / profile["animation"]["file"]).read_bytes()
        length = struct.unpack_from("<I", data, 12)[0]
        doc = json.loads(data[20 : 20 + length])
        attrs = doc["meshes"][0]["primitives"][0]["attributes"]
        sampler = doc["animations"][1]["samplers"][0]
        cases = [
            (attrs["JOINTS_0"], "<H", 900, "skin weights"),
            (attrs["WEIGHTS_0"], "<f", -0.5, "skin weights"),
            (sampler["output"], "<f", float("inf"), "Non-finite"),
            (sampler["input"], "<f", 0.1, "timing"),
        ]
        for accessor, fmt, value, match in cases:
            view = doc["bufferViews"][doc["accessors"][accessor]["bufferView"]]
            changed = bytearray(data)
            struct.pack_into(fmt, changed, 28 + length + view.get("byteOffset", 0), value)
            with self.subTest(field=accessor), self.assertRaisesRegex(ValueError, match):
                watch_import.inspect_mesh(changed, profile, animated=True)
