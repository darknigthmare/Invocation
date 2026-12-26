"""Creuset astral, version 6. Use the precision class instead of raw samples in the seed."""
import hashlib
import json
from math import isqrt
import random

from anatomy import resolve_extended
from simulation import Genome


ASTRAL = {
    "family": "REP-110",
    "liquids": ["LIQ-001", "LIQ-002"],
    "crystal": "MIN-002",
    "minimum": 20,
    "target": 60,
    "limit": 300,
    "points": [[120, 265], [290, 750], [500, 135], [710, 750], [880, 265]],
    "radius": 120,
}


def empty_vials():
    return dict.fromkeys(ASTRAL["liquids"], 0)


def crown(path):
    """Ignore samples outside the disks. Count each run of hits only once."""
    points = ASTRAL["points"]
    if type(path) is not list or not len(points) <= len(path) <= ASTRAL["limit"]:
        raise ValueError("Invalid astral path")
    visits, distances = [], []
    for sample in path:
        if (type(sample) is not list or len(sample) != 2
                or any(type(v) is not int or not 0 <= v <= 1000 for v in sample)):
            raise ValueError("Invalid astral path")
        x, y = sample
        for index, (cx, cy) in enumerate(points):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 <= ASTRAL["radius"] ** 2:
                if visits and visits[-1] == index:
                    distances[-1] = min(distances[-1], d2)
                else:
                    visits.append(index)
                    distances.append(d2)
                break
    order = list(range(len(points)))
    if visits == order:
        direction = "forward"
    elif visits == order[::-1]:
        direction = "reverse"
    else:
        raise ValueError("Incomplete astral crown")
    # Integer distances and division keep threshold cases identical on all hosts.
    score = 100 - sum(map(isqrt, distances)) // 6
    grade = 3 if score >= 90 else 2 if score >= 70 else 1
    return direction, score, grade


def distill(liquid, dose, path, seed):
    if liquid not in ASTRAL["liquids"]:
        raise ValueError("Invalid astral liquid")
    if type(dose) is not int or not ASTRAL["minimum"] <= dose <= 100:
        raise ValueError("Invalid astral dose")
    if type(seed) is not int or not -(2**63) <= seed < 2**64:
        raise ValueError("Invalid astral seed")
    direction, score, grade = crown(path)
    recipe = {"liquid": liquid, "dose": dose, "path": [sample.copy() for sample in path],
              "seed": str(seed), "direction": direction, "score": score, "grade": grade}
    payload = json.dumps([6, ASTRAL["family"], liquid, dose, seed, direction, grade], separators=(",", ":"))
    digest = int.from_bytes(hashlib.sha256(payload.encode("ascii")).digest()[:8], "big")
    stability = (70 + 10 * grade - abs(dose - ASTRAL["target"])) / 100
    genome = Genome(ASTRAL["family"], "flying", digest, stability, 6)
    anatomy = resolve_extended(genome)
    anatomy.update(
        head="horned", surface="scaled", palette="ember" if liquid == "LIQ-001" else "verdigris",
        tail="spined" if direction == "forward" else "feathered",
        wings=4 if grade == 3 else 2,
        scale_percent=75 if dose < 50 else 125 if dose > 70 else 100,
    )
    personality = random.Random(digest).choice(["curious", "docile", "solitary", "territorial"])
    return genome, anatomy, personality, recipe
