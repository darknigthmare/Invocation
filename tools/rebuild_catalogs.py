"""Rebuild derived indexes from source lots."""
import csv
from pathlib import Path
from validate_catalogs import read, validate
ROOT = Path(__file__).resolve().parents[1]
for kind in ("ingredients","creatures"):
    folder = ROOT/"data"/kind
    rows = read(folder/"catalog.csv")
    for path in sorted(folder.glob("lot*.csv")):
        rows.extend(read(path))
    with (folder/"index.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
validate()
