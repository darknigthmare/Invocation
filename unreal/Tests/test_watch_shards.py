"""Sample the scalar HLSL expressions as C++17 against the web launch buffer and physics."""

import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class WatchShards(unittest.TestCase):
    def test_scatter(self):
        with tempfile.TemporaryDirectory() as tmp:
            probe = Path(tmp) / "shards"
            subprocess.run(
                [
                    "g++",
                    "-std=c++17",
                    "-Wall",
                    "-Wextra",
                    "-Werror",
                    "-pedantic",
                    "-I",
                    ROOT / "unreal/Source/Abyssarium",
                    ROOT / "unreal/Tests/ShardProbe.cpp",
                    "-o",
                    probe,
                ],
                check=True,
            )
            samples = subprocess.check_output([probe], text=True).splitlines()

        # Evaluate the ballistic equations from seal-shards.js in double precision,
        # using its real per-vertex launch attributes. No WebGL or GPU emulation.
        reference = subprocess.check_output(
            ["node", ROOT / "unreal/Tools/watch_shards.mjs"], cwd=ROOT, text=True
        )
        expected = json.loads(reference)["values"]
        self.assertEqual(len(expected), 9072)
        self.assertEqual(len(samples), len(expected))
        for index, (line, row) in enumerate(zip(samples, expected)):
            values = list(map(float, line.split()))
            self.assertEqual(len(values), len(row))
            for j, value in enumerate(values):
                self.assertAlmostEqual(
                    value,
                    row[j],
                    delta=0.001 if j < 3 else 0.00003,
                    msg=(index // 42, index % 42, j),
                )
        print("9072 shard samples match the web launch data and analytical reference.")


class ShaderReadback(unittest.TestCase):
    @staticmethod
    def compare(row):
        import importlib.util
        import struct

        spec = importlib.util.spec_from_file_location(
            "shader", ROOT / "unreal/Tools/vulkan_shards.py"
        )
        tool = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(tool)
        return tool.compare([[0.0] * 7], struct.pack("<" + "f" * len(row), *row))

    def test_readback(self):
        self.assertEqual(self.compare([0] * 7 + [1]), [0] * 7)
        for row in (
            [0] * 7,
            [0] * 8,
            [0.002] + [0] * 6 + [1],
            [0] * 6 + [float("nan"), 1],
            [0] * 3 + [0.00004] + [0] * 3 + [1],
        ):
            with self.subTest(row=row), self.assertRaises(ValueError):
                self.compare(row)


class Facets(unittest.TestCase):
    def test_all_corners(self):
        import importlib.util

        spec = importlib.util.spec_from_file_location(
            "facets", ROOT / "unreal/Tools/measure_facets.py"
        )
        tool = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(tool)
        data = tool.cpu()
        reference = tool.reference(False)
        report = tool.compare(data, reference)
        self.assertEqual(report["corners"], 217728)
        self.assertLess(report["max_cm"], 0.001)
        self.assertEqual(report["max_tint"], 0)
        self.assertEqual(report["max_edge"], 0)
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            tool.compare(data[:-4], reference)
        with self.assertRaisesRegex(ValueError, "Nonfinite"):
            tool.compare(b"\x00\x00\x80\x7f" + data[4:], reference)
