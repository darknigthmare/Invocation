"""V3 experimental invocation using all catalog ingredient profiles."""
import hashlib,json,random
from ingredient_profiles import mixture
from simulation import Genome,FAMILIES

def invoke_v3(glyphs,ingredients,seed):
    if len(glyphs)!=3 or set(glyphs)!={"origin","form","stability"} or type(seed) is not int:
        raise ValueError("Invalid graph or seed")
    p=mixture(ingredients)
    weights=[1+4*p["corruption"]+2*p["vitality"],1+5*p["vitality"]+p["purity"],1+5*p["resonance"]+2*(1-p["vitality"])]
    payload=json.dumps([3,sorted(glyphs),sorted(ingredients.items()),seed],separators=(",",":"))
    digest=int.from_bytes(hashlib.sha256(payload.encode()).digest()[:8],"big")
    family=random.Random(digest).choices(["INF-3","INF-4","SPE-1"],weights=weights,k=1)[0]
    stability=round(max(0,min(1,.35+.35*p["purity"]+.3*p["resonance"]-.25*p["volatility"])),3)
    return Genome(family,FAMILIES[family],digest,stability,4)
