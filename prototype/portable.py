"""Portable solo saves. Called only by the standalone worker, never the HTTP server.

The source profile authenticates a normal save before exporting it. Another profile
cannot attest to the origin of a file. Treat it as untrusted data and validate it
before constructing a new local snapshot. Leave large genome seeds in Python.
"""
import json
import re
import unicodedata
from graphlib import TopologicalSorter
from uuid import UUID

from anatomy import MODULES, SURFACES
from bonds import bonded
from estate import (
    BREACH, CROPS, DELIVERY, DEVICES, LOG_LIMIT, PLOTS, RELICS, breach_target, egg_schedule,
    enchant, market_offers, seal_target,
)
from habitats import validate
from packs import manifest
from metamorphosis import VERSION as PEARL
from world import CONTRACTS, REALMS, World


def check(ok):
    if not ok:
        raise ValueError("Invalid portable save")


def count(n, maximum=10**9):
    return type(n) is int and 0 <= n <= maximum


def uid(s):
    return isinstance(s, str) and str(UUID(s, version=4)) == s


def choices(values, allowed):
    check(type(values) is list and len(values) == len(set(values)) and set(values) <= set(allowed))


def stock(values, allowed):
    check(type(values) is dict and values.keys() <= set(allowed) and all(map(count, values.values())))


def safe_tree(value, depth=0):
    """Bound even auxiliary event payloads and forbid markup in display values."""
    check(depth < 12)
    if type(value) is str:
        check(len(value) <= 512 and not re.search(r'[<>"\x00-\x1f\ud800-\udfff]', value))
    elif type(value) is dict:
        for key, child in value.items():
            check(key not in {"__proto__", "constructor", "prototype"})
            safe_tree(key, depth + 1)
            safe_tree(child, depth + 1)
    elif type(value) is list:
        for item in value:
            safe_tree(item, depth + 1)
    elif type(value) in (float, int):
        check(abs(value) < 2**64)
    else:
        check(value is None or type(value) is bool)


def specimen(entity, rigs, rooms):
    g = entity.genome
    check(rigs[g.family] == g.rig and count(g.seed, 2**64 - 1))
    check(count(g.version, PEARL) and g.version and type(g.stability) in (int, float) and 0 <= g.stability <= 1)
    check(entity.habitat is None or g.rig in rooms[entity.habitat])
    check(type(entity.escaped) is bool and not (entity.escaped and entity.habitat))
    check(re.fullmatch(r"[\w ’'-]{0,32}", entity.name))
    check(entity.personality in ("curious", "solitary", "territorial", "docile"))
    check(re.fullmatch("[a-z_]{1,32}", entity.behavior))
    check(isinstance(entity.memory, list) and len(entity.memory) <= 32)
    check(all(re.fullmatch(r"[\w-]{1,64}", m) for m in entity.memory))
    for name in ("energy", "trust", "satiety", "stimulation", "contamination", "stress", "products"):
        check(count(getattr(entity, name), 100))
    for name in ("age", "resident_cycles", "activity_until", "meals", "cooldown"):
        check(count(getattr(entity, name)))
    if entity.egg_seed is not None:
        check(re.fullmatch("-?[0-9]{1,20}", entity.egg_seed))
    traits = MODULES[g.rig]
    allowed = dict(traits, scale_percent=[75, 100, 125, 150], surface=SURFACES,
                   palette=["ash", "obsidian", "ivory", "verdigris", "violet", "ember"])
    check(traits.keys() <= entity.anatomy.keys())
    for key, value in entity.anatomy.items():
        check(type(value) in (int, str) and value in allowed[key])
    check(type(entity.mutations) is list)
    for mutation in entity.mutations:
        options = traits[mutation["trait"]]
        check(mutation["before"] in options and mutation["after"] in options and count(mutation["age"]))


def validate_world(w, catalog):
    check(w.scenario in ("classic", "watch", "relief", "journey"))
    check(count(w.credits) and count(w.cycles))
    ingredients = {row["id"] for row in catalog["ingredients"]}
    stock(w.inventory, ingredients)
    stock(w.market_stock, ingredients)
    stock(w.expeditions, REALMS)
    stock(w.harvests, CROPS)
    check(w.expeditions.keys() == REALMS.keys() and w.harvests.keys() == CROPS.keys())
    choices(w.claimed, CONTRACTS)
    check("architect" not in w.claimed or w.wing["harvests"] > 0)
    check("bond" not in w.claimed or any(bonded(record) for record in w.bonds.values()))
    check("dragon" not in w.claimed or any(e.astral is not None for e in w.entities.values()))
    choices(w.relics, RELICS)
    check(w.equipped is None or w.equipped in w.relics)
    packs = manifest()
    choices(w.enabled_packs, packs)
    check("CORE" in w.enabled_packs)
    for key in w.enabled_packs:
        check(set(packs[key]["dependencies"]) <= set(w.enabled_packs))
    check(count(w.deliveries) and type(w.orders) is list and len(w.orders) <= DELIVERY["capacity"])
    offers = market_offers()
    for field in ("id", "ingredient"):
        check(len({order[field] for order in w.orders}) == len(w.orders))
    for order in w.orders:
        check(order.keys() == {"id", "ingredient", "quantity", "total", "supplier", "ordered", "arrival", "opened"})
        offer = offers[order["ingredient"]]
        check(uid(order["id"]) and order["ingredient"] in w.market_stock)
        check(count(order["quantity"], DELIVERY["maxQuantity"]) and order["quantity"])
        check(order["supplier"] == offer["supplier"] and order["total"] == offer["orderPrice"] * order["quantity"])
        check(count(order["ordered"], w.cycles) and order["arrival"] == order["ordered"] + offer["delay"])
        check(type(order["opened"]) is bool and (not order["opened"] or order["arrival"] <= w.cycles))
    rooms = w.habitats
    check({"physical", "spectral"} <= rooms.keys() == w.power.keys())
    check(count(w.sealed) and ("warden" not in w.claimed or w.sealed > 0))
    check(type(w.breaches) is dict and w.breaches.keys() <= rooms.keys())
    for habitat, breach in w.breaches.items():
        check(type(breach) is dict and breach.keys() == {"started", "deadline", "isolated", "target", "progress"})
        started, isolated = breach["started"], breach["isolated"]
        check(count(started, w.cycles) and breach["deadline"] == started + BREACH["delay"])
        check(type(breach["deadline"]) is int and count(breach["progress"], 2))
        check(isolated is None or (count(isolated, w.cycles) and isolated >= started))
        check(isolated is not None or breach["progress"] == 0)
        check(breach["target"] == breach_target(habitat, started))
        check(all(type(mark) is int for mark in breach["target"]))
    check(w.environment.keys() <= rooms.keys() and w.devices.keys() <= rooms.keys())
    stock(w.outages, rooms)
    for key, kinds in rooms.items():
        check(re.fullmatch(r"[\w ’'()-]{1,48}", key) and type(w.power[key]) is bool)
        choices(kinds, MODULES)
        check(kinds)
        if key in w.environment:
            validate(w.environment[key])
        for device, settings in w.devices.get(key, {}).items():
            check(device in DEVICES and type(settings["enabled"]) is bool and count(settings["uses"]))
            check(settings["last"] is None or count(settings["last"], w.cycles))
    rigs = {row["id"]: row["rig"] for row in catalog["rigs"]}
    ancestry = TopologicalSorter()
    occupied, sources = set(), set()
    for key, e in w.entities.items():
        check(uid(key))
        specimen(e, rigs, rooms)
        if e.habitat is not None:
            check(e.habitat not in occupied)
            occupied.add(e.habitat)
        choices(e.parents, w.entities)
        check(len(e.parents) in (0, 2) or (len(e.parents) == 1 and e.genome.version == PEARL))
        ancestry.add(key, *e.parents)
        if e.echo_of is not None:
            source = w.entities[e.echo_of]
            check(not e.parents and source.echo_of is None and source.genome == e.genome)
            check(e.echo_of not in sources)
            sources.add(e.echo_of)
    ancestry.prepare()
    if w.egg is not None:
        egg = w.egg
        specimen(egg.specimen, rigs, rooms)
        check(uid(egg.uid) and egg.uid not in w.entities and count(egg.started, w.cycles))
        check(egg.specimen.habitat is None and egg.specimen.egg_seed is not None)
        check(not egg.specimen.parents and egg.specimen.echo_of is None)
        check(egg.schedule == egg_schedule(egg.specimen.genome.family, egg.started))
    if w.crypt is not None:
        rings = w.crypt["rings"]
        check(type(rings) is list and len(rings) == 3 and all(count(v, 5) for v in rings))
        e = w.entities[w.crypt["source"]]
        check(e.echo_of is None and w.crypt["source"] not in sources)
        check(w.crypt["target"] == seal_target(e.genome.seed))
    if w.expedition is not None:
        choices(w.expedition["collected"], range(len(REALMS[w.expedition["theme"]])))
    check(type(w.plots) is list and len(w.plots) == PLOTS)
    for plot in w.plots:
        if plot is not None:
            check(count(plot["planted"], w.cycles))
            check(plot == enchant(plot["kind"], plot["planted"], boosted=plot.get("boosted", False)))
    check(type(w.incidents) is list and len(w.incidents) <= LOG_LIMIT)
    for event in w.incidents:
        check(count(event["cycle"], w.cycles) and isinstance(event["message"], str))
        check("habitat" not in event or event["habitat"] in rooms)
    check(type(w.events) is list and len(w.events) <= 256)
    check(all(type(event) is dict and isinstance(event["type"], str) for event in w.events))


def import_world(raw, catalog):
    # Portable exports began in 0.6. Earlier local saves use authenticated loads.
    check(isinstance(raw, str) and len(raw) <= 1_530_000)
    tree = json.loads(raw)
    rows = list(tree["entities"].values())
    if tree["egg"]:
        rows.append(tree["egg"]["specimen"])
    for row in rows:
        # Notes are rendered separately with HTML escaping and may include newlines.
        note = row.pop("note")
        check(type(note) is str and len(note) <= 500)
        check(all(c in "\r\n\t" or unicodedata.category(c) not in {"Cc", "Cs"} for c in note))
    # Reject excessive nesting and reserved keys before constructing dataclasses.
    safe_tree(tree)
    world = World.load(raw)
    canonical = world.dump()
    pre_mirror = tree.keys().isdisjoint({"mirror", "reports"})
    pre_tide = bool(rows) and all("tide" not in row for row in rows)
    if ("dream" not in tree or pre_tide or pre_mirror or "vials" not in tree or "bonds" not in tree
            or "wing" not in tree or "scout" not in tree["wing"]):
        # Compare with the original canonical layout before new defaults.
        # A partial block of missing fields still fails validation.
        legacy = json.loads(canonical)
        if "dream" not in tree:
            del legacy["dream"]
            for row in legacy["entities"].values():
                del row["dream"]
            if legacy["egg"]:
                del legacy["egg"]["specimen"]["dream"]
        if pre_tide:
            for row in legacy["entities"].values():
                del row["tide"]
            if legacy["egg"]:
                del legacy["egg"]["specimen"]["tide"]
        if pre_mirror:
            del legacy["mirror"], legacy["reports"]
        if "vials" not in tree:
            del legacy["vials"]
            for row in legacy["entities"].values():
                del row["astral"]
            if legacy["egg"]:
                del legacy["egg"]["specimen"]["astral"]
        if "bonds" not in tree:
            del legacy["bonds"]
        if "wing" not in tree:
            del legacy["wing"]
            if tree.keys().isdisjoint({"breaches", "sealed", "scenario"}):
                del legacy["breaches"], legacy["sealed"], legacy["scenario"]
        elif "scout" not in tree["wing"]:
            del legacy["wing"]["scout"]
        canonical = json.dumps(legacy, sort_keys=True)
    check(canonical == raw)
    validate_world(world, catalog)
    return world
