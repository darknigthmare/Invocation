"""Stable draw shared by the register, the carillon and existing saves."""

import csv
from functools import cache
import random

from packs import ROOT


ALIASES = {
    "Gore": "Nécrobiologie",
    "Adulte": "Infernal",
    "Kawaii adulte": "Infernal",
    "Chibi": "Artificiel",
    "Joke": "Artificiel",
    "Cauchemar": "Onirique",
    "Mutation": "Assimilation",
    "Hommage original": "Dimensionnel",
    "Cameo original": "Dimensionnel",
}
TYPES = ("active", "passive", "resistance")
# One canonical seed for each combination in catalog order. The resistance
# is constant within a school. Existing residents retain their original draw.
STUDIES = (0, 3, 4, 2)


@cache
def schools():
    with (ROOT / "creatures/index.csv").open(encoding="utf-8", newline="") as src:
        return {r["id"]: ALIASES.get(r["family"], r["family"]) for r in csv.DictReader(src)}


@cache
def spellbook():
    with (ROOT / "abilities/catalog.csv").open(encoding="utf-8", newline="") as src:
        book = {}
        for row in csv.DictReader(src):
            group = book.setdefault(row["family"], {k: [] for k in TYPES})
            group[row["type"]].append(row["id"])
    return book


def profile(family, seed):
    pool = spellbook().get(schools().get(family))
    if not pool:
        return []
    # Keep the original three draws in CSV order, including the single resistance.
    rng = random.Random(seed ^ 0xB017)
    return [rng.choice(pool[kind]) for kind in TYPES if pool[kind]]


def resolve_powers(genome):
    return profile(genome.family, genome.seed)
