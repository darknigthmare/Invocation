import csv,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/"data"
def resolve_powers(genome):
    with (ROOT/"creatures/index.csv").open(encoding="utf-8",newline="") as f:
        family=next((r["family"] for r in csv.DictReader(f) if r["id"]==genome.family),None)
    aliases={"Gore":"Nécrobiologie","Adulte":"Infernal","Kawaii adulte":"Infernal","Chibi":"Artificiel","Joke":"Artificiel","Cauchemar":"Onirique","Mutation":"Assimilation","Hommage original":"Dimensionnel","Cameo original":"Dimensionnel"}
    family=aliases.get(family,family)
    with (ROOT/"abilities/catalog.csv").open(encoding="utf-8",newline="") as f:
        rows=[r for r in csv.DictReader(f) if r["family"]==family]
    if not rows:
        return []
    rng=random.Random(genome.seed ^ 0xB017)
    return [rng.choice([r for r in rows if r["type"]==kind])["id"] for kind in ("active","passive","resistance") if any(r["type"]==kind for r in rows)]
