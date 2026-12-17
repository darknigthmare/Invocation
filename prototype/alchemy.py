"""Fictional game recipes; quantities are abstract inventory units."""
RECIPES = {
 "morphogenic_gel":{"station":"mixer","inputs":{"LIQ-001":1,"ORG-002":1},"outputs":{"LIQ-003":1}},
 "spectral_essence":{"station":"resonator","inputs":{"MIN-001":1,"MIN-002":1},"outputs":{"LIQ-002":1}},
 "infernal_ash":{"station":"transmuter","inputs":{"ANA-001":1},"outputs":{"POU-004":1}},
 "evolving_chitin":{"station":"mixer","inputs":{"LIQ-003":1,"ANA-001":1},"outputs":{"ORG-002":1}},
}

# Catalog recipes are opt-in experimental content until individually balanced.
import json
from pathlib import Path
def experimental_recipes():
    path=Path(__file__).resolve().parents[1]/"data/alchemy/recipes.json"
    rows=json.loads(path.read_text(encoding="utf-8"))
    return {r["id"]:r for r in rows}
