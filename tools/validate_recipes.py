import csv,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]/"data"
with (root/"ingredients/index.csv").open(encoding="utf-8",newline="") as f:
    ids={r["id"] for r in csv.DictReader(f)}
recipes=json.loads((root/"alchemy/recipes.json").read_text(encoding="utf-8"))
assert len({r["id"] for r in recipes})==len(recipes)
for r in recipes:
    assert r["station"] in {"mixer","resonator","transmuter","assembler"}
    assert r["status"] in {"proposed","integrated","tested","validated"}
    for side in ("inputs","outputs"):
        assert r[side] and set(r[side])<=ids
        assert all(type(v) is int and v>0 for v in r[side].values())
    assert not set(r["inputs"]) & set(r["outputs"])
print(len(recipes),"recipes OK")
