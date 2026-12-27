"""The eleven wills. The world owns the timeline, progress and grants."""

from functools import cache

from economy import market_catalog, BUILD_COST
from legacies import STORIES, TASKS
import reliquary
from loom import VERSION as LOOM

BRAZIER = "Enclos des braises"
ORIGINS = {
    "empty": ("Demeure vide", (), None),
    "memory": ("Empreinte liée", (("SPE-1", "spectral"),), "crypt"),
    "well": ("Observateur au puits", (("COS-1", "spectral"),), "gallery"),
    "fire": ("Deux voisins", (("INF-3", "physical"), ("INF-4", BRAZIER)), "gallery"),
    "alarm": (
        "Trois résidents, deux failles",
        (("INF-3", "physical"), ("INF-4", BRAZIER), ("SPE-1", "spectral")),
        "gallery",
    ),
}

# Credit allowance before any construction, stock multiplier, manual replenishment.
KITS = {
    "lean": ("Rationnée", 220, 1, False),
    "normal": ("Ordinaire", 500, 1, False),
    "rich": ("Abondante", 1000, 3, False),
    "free": ("À volonté", 5000, 1, True),
}
PERIODS = {0: "Sur demande", 12: "Toutes les douze heures", 6: "Toutes les six heures"}
MODES = {
    "career": ("Carrière", "empty", "normal", 0),
    "sandbox": ("Bac à sable", "empty", "free", 0),
    "creative": ("Créatif", "empty", "free", 0),
    "nightmare": ("Cauchemar", "alarm", "lean", 6),
    "collector": ("Collectionneur", "empty", "rich", 0),
    "research": ("Chercheur", "empty", "rich", 0),
    "containment": ("Confinement", "alarm", "normal", 12),
    "revival": ("Réanimation", "memory", "normal", 0),
    "cosmic": ("Cosmique", "well", "normal", 0),
    "infernal": ("Infernal", "fire", "normal", 0),
    "custom": ("Personnalisé", "empty", "normal", 0),
}
REWARDS = (45, 80, 120, 200)
SUPPLY = 20
VERSION = 11


def check(ok, error="Invalid testament"):
    if not ok:
        raise ValueError(error)


def pick(key, values):
    return type(key) is str and key in values


def rules(mode, custom=None):
    check(pick(mode, MODES))
    _, origin, kit, period = MODES[mode]
    story = mode
    if mode == "custom":
        check(type(custom) is dict and custom.keys() == {"origin", "kit", "period", "story"})
        story, origin, kit, period = (custom[n] for n in ("story", "origin", "kit", "period"))
        check(pick(story, STORIES) and story not in ("creative", "sandbox"))
        check(pick(origin, ORIGINS) and pick(kit, KITS) and kit != "free")
        check(type(period) is int and period in PERIODS)
    else:
        check(custom is None)
    return dict(mode=mode, story=story, origin=origin, kit=kit, period=period)


@cache
def library():
    from anatomy import SURFACES
    from rose import HUES, TEMPERS

    return {
        "modes": {
            k: dict(title=title, origin=o, kit=m, period=p) for k, (title, o, m, p) in MODES.items()
        },
        "origins": {
            k: dict(
                label=label,
                cost=BUILD_COST["quadruped"] if any(room == BRAZIER for _, room in rows) else 0,
                residents=[f for f, _ in rows],
            )
            for k, (label, rows, _) in ORIGINS.items()
        },
        "kits": {
            k: dict(label=title, credits=credits, factor=factor, free=free)
            for k, (title, credits, factor, free) in KITS.items()
        },
        "periods": [{"value": k, "label": v} for k, v in PERIODS.items()],
        "tasks": {
            k: dict(label=label, target=target, route=route, hint=hint)
            for k, (label, target, route, hint) in TASKS.items()
        },
        "stories": {
            k: dict(title=title, author=name, first=first, tasks=[t for t, _ in steps], crest=crest)
            for k, (title, name, first, steps, crest) in STORIES.items()
        },
        "prizes": REWARDS,
        "supply": SUPPLY,
        "clay": dict(
            sizes=[75, 100, 125, 150],
            palettes=HUES,
            surfaces=SURFACES,
            tempers=TEMPERS,
            version=VERSION,
        ),
    }


@cache
def goods():
    return tuple(market_catalog())


def replenish(world):
    check(world.journey and world.journey["kit"] == "free", "Closed reserves")
    world.credits = max(world.credits, KITS["free"][1])
    for key in goods():
        world.inventory[key] = max(SUPPLY, world.inventory.get(key, 0))


def begin(world, mode, collection="vanilla", custom=None):
    check(
        world.scenario == "journey"
        and not world.journey
        and not world.entities
        and not world.cycles
    )
    path = rules(mode, custom)
    world.set_collection(collection)
    world.journey = dict(**path, stamps=[])
    _, world.credits, factor, free = KITS[path["kit"]]
    world.inventory = {k: v * factor for k, v in world.inventory.items()}
    if free:
        replenish(world)

    origin = path["origin"]
    for family, room in ORIGINS[origin][1]:
        if room == BRAZIER:
            world.build_habitat(room, "quadruped", paid=True)
        uid = world.summon(
            ["origin", "form", "stability"], {"MIN-001": 1}, 42, experimental=True, archetype=family
        )
        world.transfer(uid, room)
        if origin == "memory":
            world.attune(uid)
            reliquary.archive(world, uid)
            reliquary.release(world, uid)
    if origin == "alarm":
        world.start_breach("spectral")
        world.start_breach("physical")
    world._record("legacy", f"Testament · {STORIES[path['story']][0]}")


def pulse(world):
    """Schedule from the absolute world hour, including travel and joint patrols."""
    period = world.journey["period"]
    if not period or world.cycles % period:
        return
    allowed = world.visible_families
    rooms = sorted(
        e.habitat
        for e in world.entities.values()
        if e.habitat
        and e.habitat not in world.breaches
        and not e.escaped
        and world.power.get(e.habitat, True)
        and e.genome.family in allowed
    )
    if rooms:
        world.start_breach(rooms[(world.cycles // period - 1) % len(rooms)])
    else:
        world._record("quiet", "La cloche a sonné. Aucune cellule exposée.")


def models(world):
    return [e for e in world.entities.values() if e.genome.version == VERSION and not e.echo_of]


def measures(world, contracts=None):
    if contracts is None:
        contracts = world.contracts()
    counts = {row["id"]: row["progress"] for row in contracts}
    cast = models(world)
    residents = world.entities.values()
    return dict(
        counts,
        ward=world.sealed,
        repel=world.sealed,
        seal=len(world.figures),
        greet=sum(sum(pair["welcomed"]) for pair in world.companions.values()),
        school=len(world.laurels),
        lab=len((world.workbench or {}).get("products", {})),
        hatch=world.hatches,
        loom=sum(e.genome.version == LOOM and not e.echo_of for e in residents),
        journey=counts["expedition"],
        atlas=counts["exploration"],
        wings=counts["architect"],
        garden=counts["herbarium"],
        auto=counts["watch"],
        contracts=len(world.claimed),
        families=len({e.genome.family for e in residents}),
        forms=len({e.genome.rig for e in residents}),
        model=len(cast),
        gallery=len({e.genome.rig for e in cast}),
    )


def report(world, contracts=None):
    path = world.journey
    steps = STORIES[path["story"]][3]
    counts = measures(world, contracts)
    index, period = len(path["stamps"]), path["period"]
    return {
        "progress": [min(TASKS[k][1], counts[k]) for k, _ in steps],
        "letters": [s for _, s in steps[:index]],
        "next": period - world.cycles % period if period else None,
        "entry": ORIGINS[path["origin"]][2] or "hall",
        "casts": counts["model"],
        "shapes": sorted({e.genome.rig for e in models(world)}),
    }


def claim(world, index):
    path = world.journey
    check(
        path and type(index) is int and len(path["stamps"]) == index < len(REWARDS),
        "Closed testament",
    )
    task = STORIES[path["story"]][3][index][0]
    check(measures(world)[task] >= TASKS[task][1], "Unfinished testament")
    reward = REWARDS[index]
    check(world.credits + reward <= 10**9)
    path["stamps"].append(world.cycles)
    world.credits += reward
    world._record("legacy_stamp", f"Testament · {TASKS[task][0]} · +{reward} crédits")
    return reward


def verify_form(e):
    from anatomy import MODULES
    from loom import EXTRA
    from recital import rigs

    g = e.genome
    check(g.stability == 1 and type(g.seed) is int and 0 <= g.seed < 2**64)
    check(pick(g.family, rigs()) and rigs()[g.family] == g.rig)
    options = {**MODULES[g.rig], **EXTRA}
    check(type(e.anatomy) is dict and e.anatomy.keys() == options.keys())
    check(all(type(v) in (str, int) and v in options[k] for k, v in e.anatomy.items()))
    check(e.personality in library()["clay"]["tempers"] and not e.parents and e.egg_seed is None)


def imprint(world, args):
    from uuid import uuid4
    import re
    from recital import rigs
    from world import Entity, Genome

    check(world.journey and world.journey["mode"] == "creative", "Closed studio")
    check(args.keys() == {"family", "seed", "anatomy", "temper", "number"})
    family, seed, n = args["family"], args["seed"], args["number"]
    check(type(n) is int and n == len(models(world)), "Closed model")
    check(pick(family, world.visible_families), "Unavailable archetype")
    check(type(seed) is str and re.fullmatch("0|[1-9][0-9]{0,19}", seed), "Invalid model seed")
    check(type(args["anatomy"]) is dict)
    e = Entity(
        Genome(family, rigs()[family], int(seed), 1.0, VERSION),
        anatomy=args["anatomy"].copy(),
        personality=args["temper"],
    )
    verify_form(e)
    uid = str(uuid4())
    world.entities[uid] = e
    world._record("sculpture", "Une sculpture prend vie au cabinet.", entity=uid)
    return uid


def validate(world):
    path = world.journey
    if world.egg is not None:
        check(world.egg.specimen.genome.version != VERSION)
    for e in world.entities.values():
        if e.genome.version == VERSION:
            check(type(path) is dict and path.get("mode") == "creative")
            verify_form(e)
    if world.scenario != "journey":
        check(path is None)
        return
    check(
        type(path) is dict and path.keys() == {"mode", "story", "kit", "origin", "period", "stamps"}
    )
    spec = {k: path[k] for k in ("story", "kit", "origin", "period")}
    expected = rules(path["mode"], spec if path["mode"] == "custom" else None)
    check(type(path["period"]) is int and all(path[k] == v for k, v in expected.items()))
    stamps = path["stamps"]
    check(type(stamps) is list and len(stamps) <= len(REWARDS))
    check(
        all(type(t) is int and 0 <= t <= world.cycles for t in stamps) and stamps == sorted(stamps)
    )
    if stamps:
        counts = measures(world)
        for key, _ in STORIES[path["story"]][3][: len(stamps)]:
            check(counts[key] >= TASKS[key][1])
