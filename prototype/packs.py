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


# These preferences suspend a theme across installed packs. They do not
# overwrite the enabled list or the specimens already stored in the save.
FILTERS = {
    "adult": {"name": "Thèmes adultes", "packs": ["DLC02", "DLC07"]},
    "violence": {"name": "Violence graphique", "packs": ["DLC01"]},
    "body": {"name": "Horreur corporelle", "packs": ["DLC03"]},
    "horror": {"name": "Horreur extrême", "packs": ["DLC04"]},
    "chibi": {"name": "Chibi", "packs": ["DLC08"]},
    "cameos": {"name": "Hommages originaux", "packs": ["DLC11"]},
}


def valid_filters(filters):
    return (type(filters) is list and all(type(k) is str and k in FILTERS for k in filters)
            and filters == sorted(set(filters)))


def effective_packs(enabled, filters):
    if not valid_filters(filters):
        raise ValueError("Invalid content filters")
    suspended = {p for k in filters for p in FILTERS[k]["packs"]}
    return [p for p in enabled if p not in suspended]


def filter_change(current, name, hidden):
    if not (type(name) is str and name in FILTERS and type(hidden) is bool):
        raise ValueError("Invalid content filters")
    return sorted(set(current) | {name} if hidden else set(current) - {name})
