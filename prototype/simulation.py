"""Engine-independent fictional invocation prototype."""
from dataclasses import dataclass, asdict
import hashlib
import json
import random

VERSION = 1
FAMILIES = {"INF-3": "biped", "INF-4": "quadruped", "SPE-1": "floating"}

@dataclass(frozen=True)
class Genome:
    family: str
    rig: str
    seed: int
    stability: float
    version: int = VERSION

def invoke(glyphs, ingredients, seed):
    if set(glyphs) != {"origin", "form", "stability"} or len(glyphs) != 3:
        raise ValueError("Incomplete fictional glyph graph")
    if not ingredients or any(not isinstance(q, int) or q <= 0 for q in ingredients.values()):
        raise ValueError("Positive integer quantities required")
    canonical = json.dumps([VERSION, sorted(glyphs), sorted(ingredients.items()), seed], separators=(",", ":"))
    digest = int.from_bytes(hashlib.sha256(canonical.encode()).digest()[:8], "big")
    rng = random.Random(digest)
    family = rng.choice(sorted(FAMILIES))
    return Genome(family, FAMILIES[family], digest, round(rng.uniform(.5, 1), 3))

def serialize(genome):
    return json.dumps(asdict(genome), sort_keys=True)

def restore(payload):
    return Genome(**json.loads(payload))
