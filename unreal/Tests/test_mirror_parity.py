"""Cross-check every airlock stage and command against the Python world."""
import os
from itertools import product
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "prototype"))
from mirror import MAX_MISTAKES, status
from simulation import Genome
from world import Entity, World

STAGES = ("idle", "scan", "clear", "crossing")
NORMAL = (0, 1, 1, 1, 0, 1)  # exploring, known, compatible, powered, occupied by other, pack enabled
COMMANDS = (("open", "a", "physical"), ("probe", "prism"), ("probe", "pulse"),
            ("choose", 0), ("choose", 1), ("advance",), ("cancel",))


def cases():
    states = [(0, 0, 0, 0, 0)]
    states.extend((1, p, q, 1, 0) for p, q in product(range(2), repeat=2))
    states.append((2, 1, 1, 1, 0))
    states.extend((3, 1, 1, 1, i) for i in range(1, 4))
    # Every mixed-radix combination and seeds that would be rounded by JS numbers.
    for seed, state, command in product([*range(144), 2**53 + 1, 2**63, 2**64 - 1, 12585670234224703265],
                                        states, range(len(COMMANDS))):
        yield (seed, *state, command, *NORMAL)
    for seed, command in product(range(2), (3, 4)):
        yield (seed, 1, 1, 1, MAX_MISTAKES, 0, command, *NORMAL)
    for seed, state, command, index in product(range(2), states, range(len(COMMANDS)), range(len(NORMAL))):
        room = list(NORMAL)
        room[index] ^= 1
        yield (seed, *state, command, *room)


def reference(seed, stage, prism, pulse, mistakes, step, command,
              exploring, known, compatible, powered, occupied, enabled):
    w = World()
    if known:
        family = "INF-3" if enabled else "DLC01-A1"
        w.entities["a"] = Entity(Genome(family, "biped", seed, .8))
    if occupied:
        w.entities["b"] = Entity(Genome("INF-3", "biped", 0, .8), habitat="physical")
    if not compatible:
        w.habitats["physical"] = ["floating"]
    if exploring:
        w.expedition = {"theme": "void"}
    w.power["physical"] = bool(powered)
    if stage:
        w.mirror = dict(uid="a", room="physical", stage=STAGES[stage], prism=bool(prism), pulse=bool(pulse),
                        mistakes=mistakes, step=step)
    name, *args = COMMANDS[command]
    error, missed = "ok", False
    try:
        result = getattr(w, "mirror_" + name)(*args)
        missed = result is False
    except ValueError as exc:
        error = str(exc)
    if w.mirror:
        view = status(w.mirror, seed)
        fields = [STAGES.index(view["stage"]), view["prism"], view["pulse"], view["mistakes"], view["step"]]
        readings = [v if v is not None else -1 for r in (view["target"], *view["readings"])
                    for v in (r["symbol"], r["beats"])]
    else:
        fields = [0] * 5
        readings = [-1] * 6
    fields.extend([missed, w.reports.get("a", {}).get("side", -1), *readings])
    for uid, room in product(("b", "a"), ("spectral", "physical")):
        try:
            w.transfer(uid, room)
            fields.append(0)
        except ValueError as exc:
            fields.append(str(exc) == "Mirror reserved")
    return error + "\t" + " ".join(str(int(v)) for v in fields)


class MirrorParity(unittest.TestCase):
    def test_preview(self):
        requests = list(cases())
        with tempfile.TemporaryDirectory() as tmp:
            binary = Path(tmp) / "probe"
            flags = ["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-no-pie"] if os.getenv("SANITIZE") else []
            subprocess.run([
                "g++", "-std=c++17", "-Wall", "-Wextra", "-Wpedantic", "-Wconversion", "-Wsign-conversion",
                "-Werror", *flags, "-I", ROOT / "unreal/Source/Abyssarium",
                Path(__file__).with_name("MirrorProbe.cpp"), "-o", binary,
            ], check=True)
            data = "".join(" ".join(map(str, case)) + "\n" for case in requests)
            rows = subprocess.check_output([binary], text=True, input=data).splitlines()
        self.assertEqual(len(rows), len(requests))
        for case, row in zip(requests, rows):
            self.assertEqual(row, reference(*case), case)
        print(f"{len(requests)} C++17 airlock previews match Python.")


if __name__ == "__main__":
    unittest.main()
