"""Glass Tides. An AQU-105 born from a two-liquid mixture uses generator v7."""

import hashlib
import json
import random

from simulation import Genome
from tide_trace import recognise


TIDE = {
    "family": "AQU-105",
    "liquids": ["LIQ-001", "LIQ-002"],
    "catalyst": "MIN-001",
    "volume": 100,
    "minimum": 20,
    "maximum": 80,
    "optimal": 4,
    "maxTurns": 8,
}


def amounts(ichor):
    return dict(zip(TIDE["liquids"], (ichor, TIDE["volume"] - ichor)))


def preview(ichor, turns, motif):
    """Integer decisions shared with the post-recognition Blueprint preview."""
    if type(ichor) is not int or not TIDE["minimum"] <= ichor <= TIDE["maximum"]:
        raise ValueError("Invalid tide dose")
    if type(turns) is not int or not 0 <= turns <= TIDE["maxTurns"]:
        raise ValueError("Invalid tide turns")
    if motif not in ("ring", "eight", "trefoil"):
        raise ValueError("Invalid tide trace")
    pollution = abs(turns - TIDE["optimal"]) * 10
    anatomy = {
        "head": "hooded", "arms": 0, "legs": 0, "surface": "spectral",
        "palette": "verdigris" if ichor < 45 else "ember" if ichor > 55 else "violet",
        "eyes": 2 if motif == "ring" else 4,
        "tail": "spined" if pollution >= 20 else "long",
        "scale_percent": {"ring": 100, "eight": 125, "trefoil": 150}[motif],
    }
    return anatomy, pollution


def cast(ichor, turns, path, seed):
    if type(seed) is not int or not -(2**63) <= seed < 2**64:
        raise ValueError("Invalid tide seed")
    motif = recognise(path)
    anatomy, pollution = preview(ichor, turns, motif)
    # Store every sampled point for replay. Jitter within one motif cannot
    # reroll an individual's genome or temperament.
    recipe = {"ichor": ichor, "turns": turns, "path": [sample.copy() for sample in path],
              "seed": str(seed), "motif": motif, "pollution": pollution}
    payload = json.dumps([7, TIDE["family"], ichor, turns, motif, seed], separators=(",", ":"))
    digest = int.from_bytes(hashlib.sha256(payload.encode("ascii")).digest()[:8], "big")
    genome = Genome(TIDE["family"], "serpentine", digest, (100 - pollution) / 100, 7)
    personality = random.Random(digest).choice(["curious", "docile", "solitary", "territorial"])
    return genome, anatomy, personality, recipe
