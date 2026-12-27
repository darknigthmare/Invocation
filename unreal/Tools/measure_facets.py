"""Cross-check every corner of the C++ seal fallback against Web geometry or the WebGL2 vertex stage."""

import argparse
from base64 import b64decode
import json
import math
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile

TOOLS = Path(__file__).resolve().parent
PROJECT = TOOLS.parent


def cpu():
    with tempfile.TemporaryDirectory() as temp:
        probe = Path(temp) / "probe"
        subprocess.run(
            [
                "g++",
                "-std=c++17",
                "-O2",
                "-Wall",
                "-Wextra",
                "-Werror",
                "-pedantic",
                "-I",
                PROJECT / "Source/Abyssarium",
                PROJECT / "Tests/ShardMeshProbe.cpp",
                "-o",
                probe,
            ],
            check=True,
        )
        return subprocess.check_output([probe])


def reference(webgl):
    command = ["node", TOOLS / "watch_shards.mjs", "60"]
    if not webgl:
        return subprocess.check_output(command + ["--mesh"])
    from playwright.sync_api import sync_playwright

    inputs = json.loads(subprocess.check_output(command + ["--shader"]))
    script = (TOOLS / "measure_facets.js").read_text(encoding="utf-8")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=[
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--disable-gpu-compositing",
            ],
        )
        try:
            page = browser.new_page()
            value = page.evaluate(script, inputs)
        finally:
            browser.close()
    return b64decode(value, validate=True)


def compare(computed, reference):
    count = 216 * 42 * 24
    if len(computed) != len(reference) or len(computed) != count * 6 * 4:
        raise ValueError("Incomplete frames")
    errors = [0.0] * 6
    for i, (a, b) in enumerate(
        zip(struct.iter_unpack("<6f", computed), struct.iter_unpack("<6f", reference))
    ):
        for j, (x, y) in enumerate(zip(a, b)):
            gap = abs(x - y)
            if not math.isfinite(gap):
                raise ValueError(f"Nonfinite result at corner {i}, channel {j}")
            errors[j] = max(errors[j], gap)
    if any(v > limit for v, limit in zip(errors, [0.001, 0.001, 0.001, 0.00003, 0.00003, 0.00003])):
        raise ValueError(f"Out of tolerance (XYZ cm, bevel, tint, alpha): {errors}")
    return dict(
        corners=count,
        max_cm=max(errors[:3]),
        max_edge=errors[3],
        max_tint=errors[4],
        max_alpha=errors[5],
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--webgl",
        action="store_true",
        help="Use Playwright, Chromium and WebGL2 transform feedback",
    )
    args = parser.parse_args()
    print(json.dumps(compare(cpu(), reference(args.webgl)), indent=2))
