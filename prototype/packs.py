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

# Presets change installed packs only. A hand-set theme or card mask always wins.
PRESETS = {
    "vanilla": ("Demeure seule", []),
    "horror": ("Horreur pure", [1, 3, 4]),
    "abyss": ("Grands abîmes", [6]),
    "maze": ("Labyrinthe de chair", [1, 3, 4, 5]),
    "revival": ("Réanimation", [1, 3, 9]),
    "night": ("Cour nocturne · adultes", [2, 5]),
    "pastel": ("Palais pastel · adultes", [7]),
    "cyber": ("Enfer mécanique", [5, 9]),
    "collection": ("Collectionneur", [5, 6, 8, 9]),
    "comedy": ("Comédie infernale", [8, 10]),
    "multiverse": ("Multivers", [6, 11]),
    "chaos": ("Chaos absolu · tous les packs", list(range(1, 12))),
}


def preset(key):
    if type(key) is not str or key not in PRESETS:
        raise ValueError("Invalid collection preset")
    return ["CORE"] + [f"DLC{i:02}" for i in PRESETS[key][1]]


def collections():
    return {k: {"label": row[0], "packs": preset(k)} for k, row in PRESETS.items()}


@lru_cache(maxsize=1)
def families():
    return active_families(tuple(manifest()))


def valid_masks(rows):
    return (
        type(rows) is list
        and len(rows) <= len(families())
        and all(type(k) is str and k in families() for k in rows)
        and rows == sorted(set(rows))
    )


def mask_change(current, family, hidden):
    if type(family) is not str or family not in families() or type(hidden) is not bool:
        raise ValueError("Invalid card mask")
    return sorted(set(current) | {family} if hidden else set(current) - {family})
