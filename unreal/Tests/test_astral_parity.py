"""Compile the engine-independent rules and compare them to the live Python simulation."""
from itertools import permutations
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "prototype"))
from astral import ASTRAL, distill
from world import World

STARS = ASTRAL["points"]
ICHOR, ECTOPLASM = ASTRAL["liquids"]
CRYSTAL = ASTRAL["crystal"]


def requests():
    for path in permutations(STARS):
        yield ICHOR, 60, 0, 3, 3, list(path)
    for dx in range(121):
        path = [[x + dx, y] for x, y in STARS]
        yield ICHOR, 60, 0, 3, 3, path
        yield ECTOPLASM, 60, 0, 3, 3, path[::-1]
    # The nearest hit survives intervening empty space. The cap allows 300 points.
    repeated = []
    for x, y in STARS:
        repeated.extend([[x + 90, y], [0, 0], [x, y], [x - 60, y]])
    full = repeated + [[1000, 1000]] * (300 - len(repeated))
    for path in (
        [], STARS[:4], STARS[:1] * 5, STARS + [STARS[0]], STARS[:3] + STARS[1:],
        [[0, 264]] + STARS[1:], [[x + 13, y + 5] for x, y in STARS],
        full, full + [[0, 0]], STARS + [[1001, 0]], STARS + [[-(2**31), 0]],
    ):
        yield ICHOR, 60, 0, 3, 3, path
    for liquid in ("LIQ-003", "liq-001"):
        yield liquid, 60, 0, 3, 3, STARS
    for dose in (-(2**31), 19, 101, 2**31 - 1):
        yield ICHOR, dose, 0, 3, 3, STARS
    yield ICHOR, 60, 0, 0, 0, STARS
    yield ECTOPLASM, 60, 60, 0, 0, STARS
    # Cover all legal dose/remainder pairs with and without a reserve vial.
    for dose in range(20, 101):
        for remaining in range(100):
            yield ICHOR, dose, remaining, 0, 1, STARS
            yield ECTOPLASM, dose, remaining, 1, 1, [[x + 120, y] for x, y in STARS[::-1]]


def reference(liquid, dose, remaining, sealed, crystals, path):
    world = World({liquid: sealed, CRYSTAL: crystals})
    world.vials[liquid] = remaining
    status = "ok"
    traits = ("", 0, 0, 0, 0, 0, "", "")
    try:
        # Even with insufficient stock, a correct drawing has a valid preview.
        genome, body, _, recipe = distill(liquid, dose, path, 42)
        traits = (recipe["direction"], recipe["score"], recipe["grade"],
                  round(100 * genome.stability), body["scale_percent"], body["wings"],
                  body["palette"], body["tail"])
        world.distill(liquid, dose, path, 42)
    except ValueError as exc:
        status = str(exc)
    return (status, world.vials[liquid], world.inventory[liquid], world.inventory[CRYSTAL], *traits)


def encode(liquid, dose, remaining, sealed, crystals, path):
    fields = (liquid, dose, remaining, sealed, crystals, len(path), *(v for pair in path for v in pair))
    return " ".join(map(str, fields)) + "\n"


class PreviewParity(unittest.TestCase):
    def test_preview(self):
        cases = list(requests())
        with tempfile.TemporaryDirectory() as tmp:
            binary = Path(tmp) / "probe"
            subprocess.run([
                "g++", "-std=c++17", "-Wall", "-Wextra", "-Wpedantic", "-Wconversion",
                "-Wsign-conversion", "-Werror", "-I", ROOT / "unreal/Source/Abyssarium",
                Path(__file__).with_name("AstralProbe.cpp"), "-o", binary,
            ], check=True)
            data = "".join(encode(*case) for case in cases)
            rows = subprocess.check_output([binary], text=True, input=data).splitlines()
        self.assertEqual(len(rows), len(cases))
        for case, row in zip(cases, rows):
            self.assertEqual(row.split("\t"), list(map(str, reference(*case))), case)
        print(f"{len(cases)} C++17 previews match Python.")


if __name__ == "__main__":
    unittest.main()
