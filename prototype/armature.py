"""Fictional copper foundry. Placements are free, only the ignition consumes stock."""

from functools import cache

from anatomy import resolve_extended
from catalog_invocation import invoke_catalog

GLYPHS = ["origin", "form", "stability"]
WINDINGS = ("LIQ-002", "LIQ-003", "POU-004")
PARTS = ("Bobine", "Volant", "Soufflet", "Mémoire")
# Required winding order, then three v5 casting seeds. Retain the canonical
# seed even after a later mutation, to allow retaking the same impression.
BLUEPRINTS = {
    "CYB-1": ((0, 1, 2, 3), (60001, 60224, 60410)),
    "CYB-2": ((2, 0, 3, 1), (60611, 60846, 61022)),
    "CYB-3": ((1, 2, 0, 3), (61201, 61404, 61601)),
    "DLC09-A1": ((3, 0, 1, 2), (61801, 62006, 62206)),
    "DLC09-A2": ((0, 2, 3, 1), (62422, 62624, 62806)),
    "DLC09-A3": ((2, 1, 0, 3), (63005, 63226, 63401)),
    "DLC09-A4": ((1, 3, 2, 0), (63618, 63839, 64007)),
    "DLC09-A5": ((2, 3, 1, 0), (64239, 64409, 64601)),
    "DLC09-A6": ((3, 1, 0, 2), (64806, 65009, 65213)),
    "DLC09-B1": ((0, 3, 1, 2), (65402, 65608, 65811)),
    "DLC09-B2": ((2, 1, 3, 0), (66003, 66202, 66406)),
    "DLC09-B3": ((3, 2, 0, 1), (66611, 66810, 67013)),
    "DLC09-B4": ((1, 0, 3, 2), (67226, 67404, 67604)),
    "DLC09-B5": ((0, 1, 3, 2), (67818, 68001, 68210)),
    "DLC09-B6": ((3, 2, 1, 0), (68422, 68604, 68812)),
}


def check(test, note="Invalid armature"):
    if not test:
        raise ValueError(note)


def number(n, hi=3, lo=0):
    return type(n) is int and lo <= n <= hi


def fee(motor):
    return {"BIO-002": 1, WINDINGS[motor]: 1}


@cache
def genome(family, motor):
    return invoke_catalog(
        family, GLYPHS, fee(motor), BLUEPRINTS[family][1][motor], ("CORE", "DLC09")
    )


def plan(family, motor):
    """Clockwise seats from top left. Inlets face N, E, S, W respectively."""
    order, seeds = BLUEPRINTS[family]
    code = seeds[motor]
    path = [(motor + i) % 4 for i in range(4)]
    inlets = [(motor + i) % 4 for i in (3, 3, 0, 1)]
    start = [(code // 4**j) % 4 for j in range(4)]
    if all(start[p] == teeth for p, teeth in zip(order, inlets)):
        start[order[0]] = (inlets[0] + 1) % 4
    return dict(order=list(order), path=path, inlets=inlets, start=start)


def bench(family, motor):
    return dict(family=family, motor=motor, seats=[None] * 4, turns=plan(family, motor)["start"])


def connected(board):
    p = plan(board["family"], board["motor"])
    for i, (part, slot, angle) in enumerate(zip(p["order"], p["path"], p["inlets"])):
        if board["seats"][slot] != part or board["turns"][part] != angle:
            return i
    return 4


@cache
def rules():
    profiles = {}
    for family, (_, seeds) in BLUEPRINTS.items():
        profiles[family] = []
        for motor, seed in enumerate(seeds):
            g = genome(family, motor)
            profiles[family].append(
                dict(
                    **plan(family, motor),
                    anatomy=resolve_extended(g),
                    rig=g.rig,
                    seed=str(seed),
                    genome=str(g.seed),
                )
            )
    return dict(profiles=profiles, parts=PARTS, fuel=WINDINGS, fees=[fee(k) for k in range(3)])


def visible(world):
    if "DLC09" not in world.active_packs:
        return ()
    allowed = world.visible_families
    return tuple(f for f in BLUEPRINTS if f in allowed)


def view(world):
    roster = visible(world)
    if not roster:
        return None
    d = world.armature
    if not d:
        return dict(revision=0, board=bench(roster[0], 0), records={}, held=False, links=0)
    held = d["board"]["family"] not in roster
    board = bench(roster[0], 0) if held else d["board"]
    return dict(
        revision=d["revision"],
        board=board,
        held=held,
        links=connected(board),
        records={uid: r for uid, r in d["records"].items() if r["family"] in roster},
    )


def setup(world, revision):
    roster = visible(world)
    check(world.expedition is None and roster, "Foundry closed")
    d = world.armature or dict(revision=0, board=bench(roster[0], 0), records={})
    check(number(revision, 10**9 - 1) and revision == d["revision"], "Stale winding")
    return d, roster


def operate(world, revision, move, value):
    d, roster = setup(world, revision)
    b = d["board"]
    seats, turns = b["seats"], b["turns"]
    check(isinstance(value, list) and len(value) == 2)
    a, c = value
    if move == "plan":
        check(type(a) is str and a in roster and number(c, 2))
        replacement = bench(a, c)
        check(replacement != b)
        d["board"] = replacement
    else:
        check(b["family"] in roster, "Foundry closed")
        check(number(a))
        if move == "seat":
            # Swapping between two occupied seats is a single transaction.
            # A gear displaced from a seat by a loose part returns to its rack.
            check(number(c, 3, -1))
            source = seats.index(a) if a in seats else -1
            check(source != c)
            if source >= 0:
                seats[source] = seats[c] if c >= 0 else None
            if c >= 0:
                seats[c] = a
        elif move == "turn":
            check(number(c, 2, -2) and c)
            turns[a] = (turns[a] + c) % 4
        else:
            raise ValueError("Invalid armature")
    d["revision"] += 1
    world.armature = d
    return connected(d["board"])


def ignite(world, revision):
    d, roster = setup(world, revision)
    b = d["board"]
    family, motor = b["family"], b["motor"]
    check(family in roster, "Foundry closed")
    check(connected(b) == 4, "Incomplete winding")
    uid = world.summon(
        GLYPHS, fee(motor), BLUEPRINTS[family][1][motor], experimental=True, archetype=family
    )
    e = world.entities[uid]
    e.memory.append("forge")
    d["records"][uid] = dict(family=family, motor=motor, cycle=world.cycles)
    d["board"] = bench(family, motor)
    d["revision"] += 1
    world._record(
        "machine",
        "Forge des orages · Un cœur de cuivre se met à battre.",
        entity=uid,
        archetype=family,
    )
    return uid


def validate(world):
    d = world.armature
    if d is None:
        return
    check(type(d) is dict and d.keys() == {"revision", "board", "records"})
    b = d["board"]
    check(type(b) is dict and b.keys() == {"family", "motor", "seats", "turns"})
    check(type(b["family"]) is str and b["family"] in BLUEPRINTS and number(b["motor"], 2))
    turns, seats = b["turns"], b["seats"]
    check(type(turns) is list and len(turns) == 4 and all(number(t) for t in turns))
    check(type(seats) is list and len(seats) == 4 and all(x is None or number(x) for x in seats))
    fitted = [x for x in seats if x is not None]
    check(len(fitted) == len(set(fitted)))
    records = d["records"]
    check(type(records) is dict and records.keys() <= world.entities.keys())
    for uid, r in records.items():
        check(type(r) is dict and r.keys() == {"family", "motor", "cycle"})
        check(type(r["family"]) is str and r["family"] in BLUEPRINTS and number(r["motor"], 2))
        check(number(r["cycle"], world.cycles))
        check(world.entities[uid].genome == genome(r["family"], r["motor"]))
    deviations = sum(
        left != right for left, right in zip(turns, plan(b["family"], b["motor"])["start"])
    )
    check(number(d["revision"], 10**9, max(1, len(fitted) + deviations + 6 * len(records))))
