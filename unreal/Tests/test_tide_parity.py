"""Cross-check the C++17 tide gesture and its two-vial preview against Python."""
from itertools import product
from pathlib import Path
from random import Random
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "prototype"))
sys.path.insert(0, str(ROOT / "tools"))
from gesture_cases import gestures, trials
import brewing
from tide import TIDE, amounts, cast
from tide_trace import sample
from world import World


ICHOR, ECTOPLASM = TIDE["liquids"]
STONE = TIDE["catalyst"]
FULL = (0, 0, 1, 1, 1)
RING, EIGHT, TREFOIL = sample("ring"), sample("eight"), sample("trefoil")


def requests():
    for path, ml, turns in product((RING, EIGHT, TREFOIL), range(20, 81), range(9)):
        yield ml, turns, FULL, path
    # Cover all combinations of remnants, including exact exhaustion,
    # zero catalysts and a shortage of either or both sealed liquids.
    for left, right in product(range(100), repeat=2):
        stock = left, right, right % 2, left % 2, int((left + right) % 17 != 0)
        yield 50, 4, stock, RING
    for value in (-(2**31), -1, 19, 81, 2**31 - 1):
        yield value, 4, FULL, EIGHT
        yield 40, value, FULL, EIGHT
    for path in ([], RING[:6], RING[:30], [[10, 10]] * 256, RING + [[900, 500]] * 192,
                 RING + [[0, 1001]], [[-1, 0]] + EIGHT, [[0, 0]] * 6 + [[1000, 1000]], EIGHT[::-1]):
        yield 45, 3, FULL, path
    # Every starting point, winding direction and axis orientation of the trefoil.
    for i, reverse, transpose in product(range(96), (False, True), (False, True)):
        path = TREFOIL[i:-1] + TREFOIL[:i+1]
        if reverse:
            path.reverse()
        if transpose:
            path = [[y, x] for x, y in path]
        yield 50, 4, FULL, path
    for strokes in (gestures(), trials()):
        for _, path in strokes:
            yield 41, 5, FULL, path
    rng = Random(202612)
    for i in range(2048):
        path = (RING if i % 2 else EIGHT)[:-1]
        start = rng.randrange(64)
        path = path[start:] + path[:start + 1]
        if i % 4 < 2:
            path = [[y, 1000 - x] for x, y in path]
        if i % 8 < 4:
            path.reverse()
        delta = rng.randrange(65)
        yield 55, 6, FULL, [[v + rng.randint(-delta, delta) for v in point] for point in path]


def encode(ml, turns, stock, path):
    return " ".join(map(str, (ml, turns, *stock, len(path), *(v for p in path for v in p)))) + "\n"


def reference(ml, turns, stock, path):
    left, right, sealed_i, sealed_e, obsidian = stock
    world = World({ICHOR: sealed_i, ECTOPLASM: sealed_e, STONE: obsidian},
                  vials={ICHOR: left, ECTOPLASM: right})
    traits = ("", "", "", 0, 0, 0, 0)
    status = "ok"
    try:
        g, body, _, recipe = cast(ml, turns, path, 42)
        traits = (recipe["motif"], body["palette"], body["tail"], body["eyes"],
                  body["scale_percent"], round(g.stability * 100), recipe["pollution"])
        brewing.consume(world, STONE, amounts(ml))
    except ValueError as exc:
        status = str(exc)
    return (status, world.vials[ICHOR], world.vials[ECTOPLASM], world.inventory[ICHOR],
            world.inventory[ECTOPLASM], world.inventory[STONE], *traits)


class TideParity(unittest.TestCase):
    def test_preview(self):
        cases = list(requests())
        with tempfile.TemporaryDirectory() as tmp:
            binary = Path(tmp) / "probe"
            subprocess.run([
                "g++", "-std=c++17", "-Wall", "-Wextra", "-Wpedantic", "-Wconversion",
                "-Wsign-conversion", "-Werror", "-I", ROOT / "unreal/Source/Abyssarium",
                Path(__file__).with_name("TideProbe.cpp"), "-o", binary,
            ], check=True)
            data = "".join(encode(*case) for case in cases)
            rows = subprocess.check_output([binary], text=True, input=data).splitlines()
        self.assertEqual(len(rows), len(cases))
        for case, row in zip(cases, rows):
            self.assertEqual(row.split("\t"), list(map(str, reference(*case))), case)
        print(f"{len(cases)} C++17 tide previews match Python.")


if __name__ == "__main__":
    unittest.main()
