"""Version 2: authored fictional affinities, independent of legacy generator."""
import hashlib
import json
import random
from simulation import Genome, FAMILIES

# Integer weights: biped, quadruped, floating. Initial balance proposals.
PROFILES = {
    "MIN-001": (2, 1, 8), "MIN-002": (1, 3, 7),
    "LIQ-001": (4, 7, 1), "LIQ-002": (0, 0, 10),
    "LIQ-003": (5, 5, 0), "ANA-001": (0, 10, 0),
    "POU-004": (10, 0, 0), "ORG-002": (2, 8, 0),
}
ORDER = ("INF-3", "INF-4", "SPE-1")

def invoke_affinity(glyphs, ingredients, seed):
    if len(glyphs) != 3 or set(glyphs) != {"origin","form","stability"}:
        raise ValueError("Invalid graph")
    if type(seed) is not int or not ingredients:
        raise ValueError("Invalid seed or ingredients")
    if any(k not in PROFILES or type(v) is not int or v <= 0 for k,v in ingredients.items()):
        raise ValueError("Unknown ingredient or invalid quantity")
    total = sum(ingredients.values())
    weights = [sum(PROFILES[k][i]*v for k,v in ingredients.items()) for i in range(3)]
    payload = json.dumps([2, sorted(glyphs), sorted(ingredients.items()), seed], separators=(",",":"))
    digest = int.from_bytes(hashlib.sha256(payload.encode()).digest()[:8],"big")
    rng = random.Random(digest)
    family = rng.choices(ORDER, weights=weights, k=1)[0]
    stability = round(min(1.0, .55 + .4 * max(weights)/sum(weights)), 3)
    return Genome(family, FAMILIES[family], digest, stability, 2)
