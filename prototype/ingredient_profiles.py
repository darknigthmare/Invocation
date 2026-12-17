"""Provisional category-derived properties; not individually balanced."""
import json
from pathlib import Path
KEYS=("purity","vitality","corruption","resonance","volatility")
def profiles():
    p=Path(__file__).resolve().parents[1]/"data/ingredients/profiles.json"
    return {r["id"]:r["properties"] for r in json.loads(p.read_text(encoding="utf-8"))}
def mixture(ingredients):
    p=profiles()
    if not ingredients or any(k not in p or type(v) is not int or v<=0 for k,v in ingredients.items()):
        raise ValueError("Invalid ingredient mixture")
    total=sum(ingredients.values())
    return {key:round(sum(p[k][key]*v for k,v in sorted(ingredients.items()))/total,4) for key in KEYS}
