"""Reproducible three-generation audit of every catalog family and transferable body trait.

Run with python -B tools/lineages.py. Only UUID allocation in the fixture is
seeded. The game resolves each founder, hybrid, mutation and portable save.
"""

from collections import Counter
import json
from pathlib import Path
import random
import sys
from unittest.mock import patch
from uuid import UUID

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "web"))
from server import catalog
from anatomy import MODULES
from portable import import_world
from world import World

GLYPHS = ["origin", "form", "stability"]


def founders(entries):
    """Eight distinct individuals per tree. Pocket forms stay in separate trees."""
    groups = [
        [e["id"] for e in entries if e["pack"] != "DLC08"],
        [e["id"] for e in entries if e["pack"] == "DLC08"],
    ]
    n = (len(groups[1]) + 7) // 8
    for ids, count in zip(groups, (16 - n, n)):
        assert len(ids) <= count * 8
        for line in range(count):
            yield [ids[(8 * line + i) % len(ids)] for i in range(8)]


def lineage(rig, families, catalog, lane):
    rng = random.Random(1271 + lane)
    w = World({"MIN-001": 8, "LIQ-003": 21})
    packs = {e["pack"] for e in catalog["rigs"] if e["id"] in families}
    for pack in sorted(packs - {"CORE"}):
        w.set_pack(pack, True)
    modules = MODULES[rig]
    variable = [k for k, choices in modules.items() if len(choices) > 1]
    pool = []
    masks, changes = Counter(), Counter()
    notes = {}

    def place(uid):
        room = "Cellule " + str(len(w.entities))
        w.build_habitat(room, rig)
        w.transfer(uid, room)

    for i, family in enumerate(families):
        uid = w.summon(GLYPHS, {"MIN-001": 1}, lane * 8 + i, experimental=True, archetype=family)
        place(uid)
        pool.append(uid)
    for depth in range(1, 4):
        w.tick()
        next_pool = []
        for i in range(0, len(pool), 2):
            a, b = pool[i : i + 2]
            seed = rng.randrange(2**62)
            # Reverse the parent order on an independent copy. The resulting
            # IDs can differ, the specimen and recorded contributors cannot.
            other = World.load(w.dump())
            twin = other.hybridize(b, a, seed)
            uid = w.hybridize(a, b, seed)
            child = w.entities[uid]
            assert child == other.entities[twin]
            assert child.parents == sorted([a, b])
            assert len(child.parents) == 2 and len(child.anatomy) == len(modules)
            parents = [w.entities[k] for k in sorted([a, b])]
            note = {"cycle": depth, "traits": {}}
            for k, allowed in modules.items():
                value = child.anatomy[k]
                assert value in allowed
                mask = sum(1 << j for j, p in enumerate(parents) if p.anatomy[k] == value)
                assert mask in (1, 2, 3)
                note["traits"][k] = mask
                masks[mask] += 1
            assert note == other.transmissions[twin]
            notes[uid] = note
            # Change a donor that actually matched the recorded value.
            k = variable[(lane + len(notes)) % len(variable)]
            donor = child.parents[0 if note["traits"][k] & 1 else 1]
            current = child.anatomy[k]
            value = next(v for v in modules[k] if v != current)
            changes[k] += 1
            assert w.mutate(donor, k, value)["before"] == current
            assert child.anatomy[k] == current
            place(uid)
            next_pool.append(uid)
        pool = next_pool
        assert notes == w.transmissions
        raw = w.dump()
        w = import_world(raw, catalog)
        assert w.dump() == raw and notes == w.transmissions
    assert len(notes) == 7 and len(w.entities) == 15
    assert not w.inventory["LIQ-003"] and not w.inventory["MIN-001"]
    return masks, changes


def audit():
    data = catalog()
    stats = {}
    addresses = random.Random(938077)

    def unique():
        return UUID(int=addresses.getrandbits(128), version=4)

    seen = set()
    with patch("world.uuid4", unique):
        for rig in sorted(MODULES):
            rows = sorted((r for r in data["rigs"] if r["rig"] == rig), key=lambda r: r["id"])
            masks, changes = Counter(), Counter()
            for i, families in enumerate(founders(rows)):
                seen.update(families)
                counts, mutations = lineage(rig, families, data, 16 * len(stats) + i)
                masks.update(counts)
                changes.update(mutations)
            assert all(masks[m] for m in (1, 2, 3))
            assert sum(masks.values()) == 112 * len(MODULES[rig])
            assert sum(changes.values()) == 112
            assert changes.keys() == {k for k, v in MODULES[rig].items() if len(v) > 1}
            stats[rig] = dict(
                families=len(rows),
                first=masks[1],
                second=masks[2],
                both=masks[3],
                mutations=changes,
            )
    assert seen == {r["id"] for r in data["rigs"]}
    return stats


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2, sort_keys=True))
