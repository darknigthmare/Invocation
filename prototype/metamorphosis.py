"""Rules for the House of Pearl. Donors retain their identity and memories."""

from itertools import combinations
from functools import cache
from hashlib import sha256
import json

from anatomy import MODULES, resolve_extended
from brewing import rewind_traits
from loom import rewind
from packs import available
from simulation import Genome

VERSION = 12
KINDS = ("fuse", "split", "borrow", "link")
COST = {
    "fuse": {"LIQ-003": 2, "MIN-002": 1},
    "split": {"LIQ-003": 2, "ORG-002": 1},
    "borrow": {"LIQ-003": 1},
    "link": {"ORG-002": 1},
}
FIELDS = ("eyes", "arms", "tail", "head")
SHELL = "amorphous"
# The first entry in each school is a permanent resident. An optional
# alternate is intentionally chosen by the player, never by pack priority.
RIGS = (
    "biped",
    "quadruped",
    "floating",
    "flying",
    "arachnid",
    "serpentine",
    SHELL,
    "articulated_object",
)
SCHOOLS = tuple(combinations(RIGS, 2))
PURE = (
    "1",
    "111",
    "107",
    "2",
    "108",
    "4",
    "109",
    "104",
    "102",
    "101",
    "2",
    "3",
    "109",
    "105",
    "104",
    "111",
    "103",
    "112",
    "108",
    "107",
    "4",
    "105",
    "106",
    "3",
    "102",
    "110",
    "101",
    "106",
)
WILD = (
    "A1",
    "A3",
    "B5",
    "B1",
    "B6",
    "A2",
    "B4",
    "A6",
    "A5",
    "B2",
    "A1",
    "A4",
    "B4",
    "B3",
    "B6",
    "A3",
    "A6",
    "B2",
    "A5",
    "B5",
    "B1",
    "A2",
    "A4",
    "B3",
    "B4",
    "B6",
    "A1",
    "B2",
)
PAIRS = [
    dict(rigs=list(pair), core="MUT-" + pure, wild="DLC03-" + wild)
    for pair, pure, wild in zip(SCHOOLS, PURE, WILD)
]


def require(ok, message="Invalid pearl record"):
    if not ok:
        raise ValueError(message)


def count(n, hi=10**9):
    return type(n) is int and 0 <= n <= hi


@cache
def mascots():
    return frozenset(row["id"] for row in available(["DLC08"]))


def branches(kind, people, bodies):
    """Each choice has a canonical, repeatable interpretation after a reload."""
    a = people[0].genome
    if kind == "link":
        return ["current"]
    if any(p.genome.family in mascots() for p in people):
        return []
    if kind == "split":
        return list(FIELDS) if a.rig == SHELL else []
    b = people[1].genome
    if kind == "borrow":
        if a.rig != SHELL:
            return []
        return [
            k
            for k in FIELDS
            if bodies[1].get(k) in MODULES[SHELL][k] and bodies[0][k] != bodies[1][k]
        ]
    if kind == "fuse" and a.rig != b.rig:
        row = next(p for p in PAIRS if a.rig in p["rigs"] and b.rig in p["rigs"])
        return [row["core"], row["wild"]]
    return []


def projection(kind, choice, people, bodies, course):
    """Resolve the actual immutable birth traits, not a random preview.

    The first parent supplies character and colour, the second the finish.
    A split produces two new individuals, with contrasting copies of the
    selected module. Their parent is neither replaced nor amended.
    """
    require(choice in branches(kind, people, bodies), "Unavailable current")
    if kind in ("borrow", "link"):
        return []
    a = people[0]
    genes = [p.genome for p in people]
    result = []
    dividing = kind == "split"
    family = a.genome.family if dividing else choice
    for part in range(2 if dividing else 1):
        imprint = [VERSION, kind, choice, course, part, [[g.family, g.seed] for g in genes], bodies]
        seq = json.dumps(imprint, separators=(",", ":"), sort_keys=True).encode()
        seed = int.from_bytes(sha256(seq).digest()[:8], "big")
        genome = Genome(
            family, SHELL, seed, round(sum(g.stability for g in genes) / len(genes), 3), VERSION
        )
        form = resolve_extended(genome)
        if dividing:
            form.update(bodies[0])
            values = MODULES[SHELL][choice]
            index = values.index(bodies[0][choice])
            form[choice] = values[(index + part + 1) % len(values)]
            form["scale_percent"] = (75, 125)[part]
        else:
            for field, n in (
                ("palette", 0),
                ("surface", 1),
                ("eyes", 0),
                ("arms", 1),
                ("tail", 1),
                ("head", 0),
            ):
                value = bodies[n].get(field)
                if value is not None and (
                    field not in MODULES[SHELL] or value in MODULES[SHELL][field]
                ):
                    form[field] = value
        result.append((genome, form, a.personality))
    return result


def sources(world, plan, frozen=False):
    require(type(plan) is dict and plan.keys() == {"kind", "choice", "course", "members", "edits"})
    kind = plan["kind"]
    require(kind in KINDS and type(plan["choice"]) is str and count(plan["course"], 7))
    members, edits = plan["members"], plan["edits"]
    require(type(members) is list and len(members) == (1 if kind == "split" else 2))
    require(all(type(uid) is str and uid in world.entities for uid in members))
    require(len(set(members)) == len(members))
    require(type(edits) is list and len(edits) == len(members))
    people = [world.entities[uid] for uid in members]
    for e, k in zip(people, edits):
        require(count(k, len(e.mutations)))
        if not frozen:
            require(k == len(e.mutations), "Changed pearl imprint")
    bodies = [rewind(e, k) for e, k in zip(people, edits)]
    require(plan["choice"] in branches(kind, people, bodies), "Unavailable current")
    return people, bodies


def predict(world, plan, frozen=False):
    people, bodies = sources(world, plan, frozen)
    issue = projection(plan["kind"], plan["choice"], people, bodies, plan["course"])
    return people, bodies, issue


def validate_birth(world, plan, children, assigned):
    people, bodies, issue = predict(world, plan, True)
    require(type(children) is list and len(children) == len(issue))
    for uid, (genome, form, temper) in zip(children, issue):
        require(type(uid) is str and uid in world.entities and uid not in assigned)
        child = world.entities[uid]
        require(uid not in world.transmissions and uid not in plan["members"])
        require(
            child.parents == plan["members"] and child.echo_of is None and child.egg_seed is None
        )
        require(type(child.genome.seed) is int and type(child.genome.stability) is float)
        require(
            child.genome == genome and child.personality == temper and rewind_traits(child) == form
        )
        assigned.add(uid)
    if plan["kind"] == "borrow":
        dest = people[0]
        offset = plan["edits"][0]
        field = plan["choice"]
        require(offset < len(dest.mutations))
        change = dest.mutations[offset]
        require(
            change["trait"] == field
            and change["before"] == bodies[0][field]
            and change["after"] == bodies[1][field]
        )
