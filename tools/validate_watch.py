"""Reproduce the watch's lineage and dispatch checks without a browser."""
import json
import sys
from collections import Counter
from pathlib import Path
from unittest.mock import patch
from uuid import UUID

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "prototype"))
from anatomy import MODULES
from world import World


def check(ok, message):
    if not ok:
        raise ValueError(message)


def family(sample, counts):
    # Deterministic fixture identities matter because parents are sorted by ID.
    # Only the local fixture uses these IDs. No save is written to disk.
    ids = [UUID(int=sample * 16 + i + 1, version=4) for i in range(15)]
    with patch("world.uuid4", side_effect=ids):
        w = World({"POU-004": 8, "LIQ-003": 21})
        parents = []
        birth = {}
        for i in range(8):
            uid = w.summon(["origin", "form", "stability"], {"POU-004": 1}, sample * 8 + i)
            w.build_habitat(str(i), "biped")
            w.transfer(uid, str(i))
            parents.append(uid)
        for generation in range(3):
            w.tick()
            children = []
            for a, b in zip(parents[::2], parents[1::2]):
                uid = w.hybridize(a, b, sample * 16 + len(w.entities))
                child = w.entities[uid]
                marks = {}
                for key, value in child.anatomy.items():
                    mask = sum(1 << i for i, p in enumerate(child.parents) if w.entities[p].anatomy[key] == value)
                    check(mask > 0, "trait absent from both parents")
                    marks[key] = mask
                    counts[generation][mask] += 1
                birth[uid] = {"cycle": generation + 1, "traits": marks}
                room = str(len(w.entities) - 1)
                w.build_habitat(room, "biped")
                w.transfer(uid, room)
                children.append(uid)
                # Change the phenotype of a donor AFTER recording the child.
                eyes = w.entities[a].anatomy["eyes"]
                w.mutate(a, "eyes", next(n for n in MODULES["biped"]["eyes"] if n != eyes))
            w = World.load(w.dump())
            check(w.transmissions == birth, "birth records changed on mutation or reload")
            parents = children
        check(w.inventory["LIQ-003"] == 0, "unexpected gel cost")


def dispatch():
    w = World({"POU-004": 3, "MIN-002": 6})
    rooms = ("alpha", "beta", "gamma")
    for seed, room in enumerate(rooms):
        w.build_habitat(room, "biped")
        w.transfer(w.summon(["origin", "form", "stability"], {"POU-004": 1}, seed), room)
    w.wing_patrol(True)
    for i in range(12):
        for room in rooms:
            w.start_breach(room)
        dark = rooms[(i + 1) % 3]
        w.set_power(dark, False)
        mode = ("deadline", "outage", "frail")[i % 3]
        support = i % 2 == 0
        w.wing_orders(mode, support)
        queue = w.patrol_queue(w.cycles)
        if mode == "outage":
            check(queue[0] == dark, "outage ignored")
        w = World.load(w.dump())
        check(w.patrol_queue(w.cycles) == queue, "unstable queue")
        w.tick()
        check(w.breaches[queue[0]]["isolated"] == w.cycles - 1, "order ignored")
        check((w.breaches[queue[1]]["isolated"] is not None) == support, "incorrect support")
        w.set_power(dark, True)
        for _ in range(2 - int(support)):
            w.tick()
        for room in rooms:
            breach = w.breaches[room]
            check(breach["isolated"] < breach["deadline"], "missed deadline")
            for mark in breach["target"]:
                w.press_symbol(room, mark)
    w = World.load(w.dump())
    scout = w.wing["scout"]
    check((scout["rescues"], scout["assists"], w.sealed, w.inventory["MIN-002"]) == (30, 6, 36, 0),
          "incorrect final tally")
    check(len(w.incidents) == 64 and not any(e["type"] == "breach_open" for e in w.incidents),
          "incident ring or deadline failure")
    return {"cycles": w.cycles, "sealed": w.sealed, "assists": scout["assists"], "log": len(w.incidents)}


if __name__ == "__main__":
    counts = [Counter() for _ in range(3)]
    for sample in range(16):
        family(sample, counts)
    print(json.dumps({"generations": [dict(first=c[1], second=c[2], common=c[3]) for c in counts],
                      "dispatch": dispatch()}, indent=2))
