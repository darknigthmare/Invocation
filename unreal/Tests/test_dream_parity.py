"""Cross-check every three-nest preview and its shortest light sequence."""
from functools import cache
from itertools import product
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "prototype"))
from dream import DREAM, advance, position


KINDS = list(DREAM["routes"])
SLOTS = [(-1, 0), *product(range(3), range(4))]


def cases():
    for slots in product(SLOTS, repeat=3):
        for prism in range(3):
            yield prism, slots
    empty = (-1, 0)
    for prism in (-(2**31), -1, 3, 2**31 - 1):
        yield prism, (empty, empty, empty)
    for index in range(3):
        for invalid in [(-1, 1), (-2, 0), (3, 1), (0, 4), (1, -1), (2**31 - 1, -(2**31))]:
            slots = [empty] * 3
            slots[index] = invalid
            yield 0, tuple(slots)


@cache
def after(prism, slots):
    nests = [None if k < 0 else {"kind": KINDS[k], "step": step, "hours": []} for k, step in slots]
    advance({"prism": prism, "nests": nests}, 1)
    return tuple((k, 0 if n is None else n["step"]) for (k, _), n in zip(slots, nests))


@cache
def optimal(prism, slots):
    # Independently solve the remaining time by recursion over useful moves.
    # Python's min keeps the first option in a tie, starting at this setting.
    choices = []
    for move in (prism, (prism + 1) % 3, (prism + 2) % 3):
        state = after(move, slots)
        if state != slots:
            choices.append((move, *optimal(move, state)))
    return min(choices, key=len, default=())


def reference(prism, slots):
    if not position(prism):
        return "Invalid dream prism"
    if any(slot not in SLOTS for slot in slots):
        return "Invalid dream nest"
    preview = []
    for i, (k, step) in enumerate(slots):
        light = (i + prism) % 3
        need = -1 if k < 0 or step == 3 else DREAM["routes"][KINDS[k]][step]
        palette = "-" if k < 0 else DREAM["palettes"][KINDS[k]]
        preview.extend((light, need, after(prism, slots)[i][1], palette))
    path = optimal(prism, slots)
    return " ".join(map(str, (*preview, len(path), *path)))


def encode(prism, slots):
    return " ".join(map(str, [prism, *(part for slot in slots for part in slot)])) + "\n"


class DreamParity(unittest.TestCase):
    def test_preview(self):
        requests = list(cases())
        with tempfile.TemporaryDirectory() as tmp:
            probe = Path(tmp) / "dream"
            subprocess.run(["g++", "-std=c++17", "-Wall", "-Wextra", "-Werror", "-pedantic",
                            "-I", ROOT / "unreal/Source/Abyssarium", ROOT / "unreal/Tests/DreamProbe.cpp",
                            "-o", probe], check=True)
            out = subprocess.run([probe], input="".join(encode(*r) for r in requests),
                                 capture_output=True, text=True, check=True).stdout.splitlines()
        self.assertEqual(len(out), len(requests))
        for request, line in zip(requests, out):
            self.assertEqual(line, reference(*request), request)
        print(f"{len(out)} C++17 dream previews match Python.")


if __name__ == "__main__":
    unittest.main()
