"""Validate canonical CSV snapshots against source lots; standard library only."""
import csv
from pathlib import Path
import json
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
def read(path):
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))

def norm(s):
    return unicodedata.normalize("NFKC", s).casefold().strip()

def validate():
    packs = {p["id"] for p in json.loads((ROOT/"data/packs/manifest.json").read_text(encoding="utf-8"))}
    for kind in ("ingredients", "creatures"):
        folder = ROOT/"data"/kind
        rows = read(folder/"catalog.csv")
        for path in sorted(folder.glob("lot*.csv")):
            rows.extend(read(path))
        ids, names = set(), set()
        for row in rows:
            assert row["id"] not in ids, ("duplicate ID", row)
            assert norm(row["name"]) not in names, ("duplicate name", row)
            assert row["status"] in {"proposed","specified","integrated","tested","validated"}, row
            if kind == "creatures":
                assert row["pack"] in packs, row
            ids.add(row["id"])
            names.add(norm(row["name"]))
        assert rows == read(folder/"index.csv"), ("stale index", kind)
        print(kind, len(rows), "entries OK")

if __name__ == "__main__":
    validate()
