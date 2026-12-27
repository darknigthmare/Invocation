#!/usr/bin/env python3
"""Find and verify a six-beat winning line for every possible score.

A bounded beam only supplies witnesses. An empty result is inconclusive,
never a claim of impossibility. No solution is shipped with the game.
"""

from collections import Counter
import itertools
from pathlib import Path
import sys
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "prototype"))
from carillon import GIFTS, LENGTH, SCORES, GOAL, beat, score, replay
from power_profiles import TYPES, spellbook


def search(stage, seed, powers, width=6, seen=None):
    p, waves = score(stage, seed)
    pool = [p]
    for turn in range(LENGTH):
        ranks = {}
        # A surplus of two can cover the next hit. Beyond that point
        # prefer a brighter third bell, then breath for a final cast.
        risk = [0, 0, 0]
        for j, (bell, strength, storm) in enumerate(waves[turn + 1 :]):
            risk[bell] += max(0, strength - 2 * storm) * (1 if j == 0 else 0.45)
        for before in pool:
            for move in range(9 if before.air >= 2 else 6):
                cues = [] if seen is not None else None
                p = beat(before, waves, powers, move, cues)
                if cues:
                    for cue in cues:
                        if any(cue["fire"]) or any(cue["ward"]) or cue["breath"]:
                            seen[cue["code"]] += 1
                if p.won:
                    return p.moves
                if turn == LENGTH - 1:
                    continue
                effective = [f - max(0, d - w) for f, w, d in zip(p.lights, p.wards, risk)]
                rank = (
                    sum(min(GOAL, x) for x in effective)
                    + min(effective) * 0.24
                    + min(2, p.air) * (0.54 if turn == 4 else 0.41)
                )
                key = (p.lights, p.wards, p.air)
                if key not in ranks:
                    ranks[key] = (rank, p)
        pool = [p for _, p in sorted(ranks.values(), key=lambda x: -x[0])[:width]]
    return None


def audit():
    seen, attempts = Counter(), Counter()
    witnesses = []
    missing = []
    for family, data in spellbook().items():
        for powers in itertools.product(*(data[k] for k in TYPES)):
            for stage in range(len(SCORES)):
                for route in range(6):
                    for width in (4, 16, 64, 256):
                        attempts[width] += 1
                        line = search(stage, route, powers, width, seen)
                        if line:
                            assert replay(stage, route, powers, line).won
                            witnesses.append([powers, stage, route, line])
                            break
                    if not line:
                        missing.append((powers, stage, route))
        print(family, len(witnesses), len(missing), file=sys.stderr, flush=True)
    report = {
        "wins": len(witnesses),
        "missing": missing,
        "attempts": attempts,
        "gifts": len(seen),
        "absent": sorted(GIFTS.keys() - seen.keys()),
        "effective": seen,
        "lines": witnesses,
    }
    print(json.dumps(report, sort_keys=True))
    return not missing and not report["absent"]


if __name__ == "__main__":
    sys.exit(0 if audit() else 1)
