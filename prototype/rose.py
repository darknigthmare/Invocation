"""The six stones. Metered offerings, two decisions, one reproducible birth."""

from collections import Counter
from copy import deepcopy
from functools import cache, lru_cache
import csv
import hashlib
import json
import re
from uuid import UUID, uuid4

from anatomy import MODULES, resolve_extended
from brewing import rewind_traits
from estate import RELICS, clock
from ingredient_profiles import profiles
from knotwork import N, RIGS, ROSE, geometry, integer, require
from packs import ROOT, active_families, manifest
from power_profiles import STUDIES, profile
from simulation import Genome


VERSION = ROSE["version"]
PLANES = (
    ("Infernal", "Élémentaire", "Gore", "Adulte"),
    ("Cosmique", "Dimensionnel", "Temporel", "Hommage original", "Cameo original"),
    ("Aquatique", "Abyssal", "Reptilien"),
    ("Onirique", "Spectral", "Cauchemar", "Kawaii adulte"),
    ("Végétal", "Fongique", "Chibi"),
    ("Assimilation", "Mutation", "Nécrobiologie"),
    ("Artificiel", "Cyber", "Biomécanique", "Joke"),
    ("Labyrinthe", "Minéral", "Insectoïde", "Arachnide"),
)
HUES = ("obsidian", "violet", "verdigris", "ivory", "ember", "ash")
TEMPERS = ("curious", "docile", "solitary", "territorial")
RULES = {**ROSE, "planes": PLANES, "hues": HUES}


@cache
def roster():
    with (ROOT / "creatures/index.csv").open("r", encoding="utf-8", newline="") as src:
        families = {r["id"]: r["family"] for r in csv.DictReader(src)}
    rows = json.loads((ROOT / "creatures/rig_profiles.json").read_text("utf-8"))
    return {r["id"]: (r["rig"], r["pack"], families[r["id"]]) for r in rows}


@cache
def supplies():
    return {k: {name: round(100 * p) for name, p in v.items()} for k, v in profiles().items()}


def totals(bowls):
    require(type(bowls) is list and len(bowls) == N)
    amounts = Counter()
    for cup in bowls:
        if cup is None:
            continue
        require(type(cup) is list and len(cup) == 2)
        key, n = cup
        require(type(key) is str and key in supplies() and integer(n, 1, ROSE["capacity"]))
        amounts[key] += n
    require(amounts, "Empty rose")
    return dict(amounts)


def read_plan(plan):
    require(
        type(plan) is dict and plan.keys() == {"nodes", "edges", "bowls", "mode", "target", "seed"}
    )
    require(plan["mode"] in ("free", "wild", "target"))
    seed = plan["seed"]
    require(
        type(seed) is str
        and re.fullmatch(r"-?[0-9]{1,20}", seed)
        and str(int(seed)) == seed
        and -(2**63) <= int(seed) < 2**64,
        "Rose seed",
    )
    target = plan["target"]
    geom = geometry(plan["nodes"], plan["edges"])
    if plan["mode"] == "target":
        require(
            type(target) is str
            and target in roster()
            and roster()[target][0] == RIGS[geom["sector"]],
            "Rose target",
        )
    else:
        require(target is None)
    return geom, totals(plan["bowls"])


def mixture(amounts):
    # The first measure counts for four parts, the next for two, then
    # one. Filling all six bowls with one mineral has diminishing returns.
    mass = {k: 4 + 2 * (n > 1) + min(4, max(0, n - 2)) for k, n in amounts.items()}
    return {
        prop: sum(supplies()[k][prop] * n for k, n in mass.items()) // sum(mass.values())
        for prop in ("purity", "vitality", "volatility", "corruption", "resonance")
    }


def check_record(r, cycle):
    fields = {"plan", "cycle", "packs", "relic", "beats"}
    require(type(r) is dict and r.keys() in (fields, fields | {"facet"}))
    require(integer(r["cycle"], 0, cycle))
    require(r["relic"] is None or type(r["relic"]) is str and r["relic"] in RELICS)
    packs = r["packs"]
    require(type(packs) is list and 1 <= len(packs) <= 12 and all(type(k) is str for k in packs))
    require(packs == sorted(set(packs)) and "CORE" in packs and set(packs) <= manifest().keys())
    require(
        type(r["beats"]) is list
        and len(r["beats"]) <= ROSE["pulses"]
        and all(integer(x, 0, 1) for x in r["beats"])
    )
    geom, stock = read_plan(r["plan"])
    if "facet" in r:
        require(integer(r["facet"], 0, 3) and r["facet"] == facet(r["plan"]), "Crystal angle")
    target = r["plan"]["target"]
    require(target is None or roster()[target][1] in packs, "Unavailable archetype")
    return geom, stock


def choose(plan, geom, packs, essence, seed):
    if plan["mode"] == "target":
        return plan["target"]
    affinities = PLANES[plan["nodes"][0][2]]
    weights = {}
    for key, (rig, pack, group) in sorted(roster().items()):
        if pack not in packs:
            continue
        match = rig == RIGS[geom["sector"]]
        if not match and plan["mode"] != "wild":
            continue
        weight = 24 if match else 4
        if group in affinities:
            weight *= 6
        if rig in ("quadruped", "biped", "arachnid"):
            weight += essence["vitality"] // 4
        elif rig in ("floating", "flying", "articulated_object"):
            weight += essence["resonance"] // 4
        else:
            weight += essence["corruption"] // 4
        weights[key] = weight
    require(weights, "Empty plane")
    ticket = seed % sum(weights.values())
    for key, weight in weights.items():
        ticket -= weight
        if ticket < 0:
            return key
    raise ValueError("Empty plane")


def facet(plan):
    cup = plan["bowls"][5]
    return plan["nodes"][5][2] % 4 if cup and cup[0] == "MIN-002" else None


def focused_seed(family, seed, angle):
    # Keep the school and the ordinary genome-to-power mapping. Deterministic
    # subdraws leave 64-bit saves, echoes and older profiles interoperable.
    basis = STUDIES[angle]
    target = profile(family, basis)
    for _ in range(256):
        if profile(family, seed) == target:
            return seed
        seed = (seed + 0x9E3779B97F4A7C15) % 2**64
    return basis


def canonical(record):
    return json.dumps(record, sort_keys=True, ensure_ascii=True, separators=(",", ":"))


@lru_cache(maxsize=256)
def resolve(text):
    """Key the draw to the instrument's readings, never pointer rate or wall time."""
    r = json.loads(text)
    plan = r["plan"]
    geom, amounts = check_record(r, r["cycle"])
    require(len(r["beats"]) == 2)
    calm = 2 - sum(r["beats"])
    well = mixture(amounts)
    hour = clock(r["cycle"])["hour"]
    relic = r["relic"]
    nodes = plan["nodes"]
    pulse, anchor = nodes[3], nodes[4]
    # Intermediate strokes only affect measured neatness. A mouse and a
    # pen reporting different numbers of collinear samples can agree.
    payload = [
        VERSION,
        nodes,
        geom["order"],
        geom["accuracy"],
        plan["bowls"],
        plan["seed"],
        hour,
        relic,
        r["beats"],
        plan["mode"],
        plan["target"],
    ]
    digest = hashlib.sha256(canonical(payload).encode()).digest()
    family = choose(plan, geom, r["packs"], well, int.from_bytes(digest[:8], "big"))
    rig = roster()[family][0]
    # Two equal quantities on the same dial give equal results even after
    # changing save slots or enabling another theme after activation.
    seed = int.from_bytes(digest[8:16], "big")
    if "facet" in r:
        seed = focused_seed(family, seed, r["facet"])
    purity, volatility = well["purity"], well["volatility"]
    bonus = {"mirror": 35, "ring": 20, "hourglass": 25}.get(relic, 0)
    harmony = 20 if (hour // 3) == anchor[2] else 0
    score = (
        225
        + 3 * geom["accuracy"]
        + 2 * purity
        + well["resonance"]
        + 75 * calm
        - volatility
        + bonus
        + harmony
    )
    genome = Genome(family, rig, seed, min(1000, max(0, score)) / 1000, VERSION)
    body = resolve_extended(genome)
    dyes = plan["bowls"][2]
    if dyes:
        k, n = dyes
        body["palette"] = HUES[(int(k[-3:]) + n + nodes[2][2]) % len(HUES)]
        body["surface"] = {
            "MIN": "crystal",
            "POU": "scaled",
            "BIO": "metal",
            "LIQ": "spectral",
            "ANA": "chitin",
        }.get(k[:3], "smooth")
    # The aperture of Power and the two responses jointly set the size.
    radius2 = (pulse[0] - 500) ** 2 + (pulse[1] - 500) ** 2
    rings = sum(radius2 >= rr**2 for rr in (190, 300, 375))
    power = plan["bowls"][3]
    rank = max(0, min(3, rings + 1 - calm + int(bool(power and power[1] == 3))))
    body["scale_percent"] = 75 + 25 * rank
    if well["vitality"] >= 55:
        body["eyes"] = max(MODULES[rig]["eyes"])
    if well["corruption"] >= 48:
        body["tail"] = MODULES[rig]["tail"][-1]
    temperament = TEMPERS[(geom["order"][1] - 1 + 2 * r["beats"][0] + r["beats"][1]) % 4]
    return genome, body, temperament


def suspended(world):
    if not world.rose:
        return False
    source = world.rose["source"]
    r = world.rose["record"]
    target = world.entities[source].genome.family if source else r["plan"]["target"]
    if target is not None:
        return target not in active_families(tuple(world.active_packs))
    if len(r["beats"]) == 2:
        return resolve(canonical(r))[0].family not in active_families(tuple(world.active_packs))
    return not set(r["packs"]) <= set(world.active_packs)


def arm(world, plan=None, source=None):
    """Hold the exact stock outside inventory. A replay inherits the original sky."""
    require(world.rose is None, "Occupied rose")
    if source is not None:
        require(type(source) is str and source in world.figures and plan is None)
        require(
            world.entities[source].genome.family in active_families(tuple(world.active_packs)),
            "Unavailable archetype",
        )
        record = deepcopy(world.figures[source])
        record["beats"] = []
    else:
        record = {
            "cycle": world.cycles,
            "packs": sorted(world.active_packs),
            "relic": world.equipped,
            "plan": deepcopy(plan),
            "beats": [],
        }
    _, amounts = check_record(record, world.cycles)
    # Archived figures without a facet (including an old crystal) always
    # replay with their original interpretation, even after an update.
    if source is None and (angle := facet(record["plan"])) is not None:
        record["facet"] = angle
    require(all(world.inventory.get(k, 0) >= n for k, n in amounts.items()), "Insufficient stock")
    token = str(uuid4())
    world.rose = {"token": token, "record": record, "source": source}
    for k, n in amounts.items():
        world.inventory[k] -= n
    world._record("rose_arm", f"Rose des liens · {sum(amounts.values())} mesures en réserve.")
    return token


def step(world, token, position, move):
    rose = world.rose
    require(rose and token == rose["token"] and integer(position, 0, 2), "Moved rose")
    record = rose["record"]
    beats = record["beats"]
    require(position == len(beats), "Moved rose")
    if move == "cancel":
        for k, n in totals(record["plan"]["bowls"]).items():
            world.inventory[k] = world.inventory.get(k, 0) + n
        world.rose = None
        world._record("rose_cancel", "Rose des liens · Les ingrédients sont revenus en réserve.")
        return
    require(not suspended(world), "Hidden rose")
    if move in ("cool", "flare"):
        require(position < 2, "Moved rose")
        reply = int(move == "flare")
        source = rose["source"]
        if source is not None:
            require(reply == world.figures[source]["beats"][position], "Known rose")
        beats.append(reply)
        name = "Braise" if reply else "Givre"
        world._record("rose_beat", f"Rose des liens · {name} au battement {position + 1}.")
        return
    require(move == "finish" and position == 2, "Moved rose")
    from world import Entity

    genome, body, temper = resolve(canonical(record))
    require(genome.family in active_families(tuple(world.active_packs)), "Hidden rose")
    uid = str(uuid4())
    world.entities[uid] = Entity(genome, anatomy=body.copy(), personality=temper)
    world.figures[uid] = record
    world.rose = None
    world._record(
        "rose_finish", "Rose des liens · Un nouveau résident a franchi le cercle.", entity=uid
    )
    return uid


def validate(world):
    require(type(world.figures) is dict)
    if world.rose is not None:
        pending = world.rose
        require(type(pending) is dict and pending.keys() == {"token", "source", "record"})
        token = pending["token"]
        require(type(token) is str and token == str(UUID(token, version=4)))
        r = pending["record"]
        check_record(r, world.cycles)
        source = pending["source"]
        if source is not None:
            require(type(source) is str and source in world.figures)
            ref = world.figures[source]
            require(type(ref) is dict and type(ref.get("beats")) is list)
            require(r == {**ref, "beats": ref["beats"][: len(r["beats"])]})
    if world.egg is not None:
        require(world.egg.specimen.genome.version != VERSION)
    expected = set()
    echoes = set()
    for uid, e in world.entities.items():
        g = e.genome
        if g.version != VERSION:
            continue
        require(type(g.version) is int and type(g.seed) is int and type(g.stability) is float)
        require(e.parents == [] and e.egg_seed is None and uid not in world.transmissions)
        born = rewind_traits(e)
        if e.echo_of is not None:
            source = e.echo_of
            require(type(source) is str and source in world.figures and source not in echoes)
            original = world.entities.get(source)
            require(
                original
                and original.echo_of is None
                and g == original.genome
                and e.personality == original.personality
            )
            require(rewind_traits(original, born) == born)
            echoes.add(source)
        else:
            expected.add(uid)
            r = world.figures.get(uid)
            require(type(r) is dict and integer(r.get("cycle"), 0, world.cycles))
            genome, anatomy, temper = resolve(canonical(r))
            require(genome == g and anatomy == born and e.personality == temper)
    require(world.figures.keys() == expected)
