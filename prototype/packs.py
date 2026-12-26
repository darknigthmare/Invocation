import csv
import json
from functools import lru_cache
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/"data"
def manifest():
    return {p["id"]:p for p in json.loads((ROOT/"packs/manifest.json").read_text(encoding="utf-8"))}
def configure(current,pack,enabled):
    m=manifest()
    if pack not in m or type(enabled) is not bool:
        raise ValueError("Invalid pack setting")
    active=set(current)
    if enabled:
        if not set(m[pack]["dependencies"]) <= active:
            raise ValueError("Missing dependency")
        active.add(pack)
    else:
        if m[pack]["required"] or any(pack in m[k]["dependencies"] for k in active):
            raise ValueError("Required pack")
        active.discard(pack)
    return sorted(active)
def available(active):
    with (ROOT/"creatures/index.csv").open(encoding="utf-8",newline="") as f:
        return [r for r in csv.DictReader(f) if r["pack"] in active]


@lru_cache(maxsize=32)
def active_families(packs):
    return frozenset(row["id"] for row in available(packs))
