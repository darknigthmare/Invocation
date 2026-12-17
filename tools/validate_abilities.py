import csv
from pathlib import Path
import unicodedata
p=Path(__file__).resolve().parents[1]/"data/abilities/catalog.csv"
with p.open(encoding="utf-8",newline="") as f:
    rows=list(csv.DictReader(f))
assert rows
assert len({r["id"] for r in rows})==len(rows)
assert len({unicodedata.normalize("NFKC",r["name"]).casefold().strip() for r in rows})==len(rows)
assert all(r["type"] in {"active","passive","resistance","weakness"} and r["status"] in {"proposed","integrated","tested","validated"} for r in rows)
print(len(rows),"abilities OK")
