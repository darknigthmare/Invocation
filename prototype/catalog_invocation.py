import json,hashlib
from pathlib import Path
from packs import available
from ingredient_profiles import mixture
from simulation import Genome
def invoke_catalog(archetype,glyphs,ingredients,seed,active):
    if len(glyphs)!=3 or set(glyphs)!={"origin","form","stability"} or type(seed) is not int:
        raise ValueError("Invalid graph or seed")
    if archetype not in {r["id"] for r in available(active)}:
        raise ValueError("Unavailable archetype")
    path=Path(__file__).resolve().parents[1]/"data/creatures/rig_profiles.json"
    rigs={r["id"]:r["rig"] for r in json.loads(path.read_text(encoding="utf-8"))}
    p=mixture(ingredients)
    payload=json.dumps([5,archetype,sorted(ingredients.items()),seed],separators=(",",":"))
    digest=int.from_bytes(hashlib.sha256(payload.encode()).digest()[:8],"big")
    stability=round(max(0,min(1,.35+.35*p["purity"]+.3*p["resonance"]-.25*p["volatility"])),3)
    return Genome(archetype,rigs[archetype],digest,stability,5)
