"""Deterministic parallax cabinet. A discovery is a reference casting, not a consumable."""

from functools import cache

from anatomy import resolve_extended
from catalog_invocation import invoke_catalog

GLYPHS = ["origin", "form", "stability"]
FEE = {"MIN-002": 1}
RANKS = (
    "Commune",
    "Peu commune",
    "Rare",
    "Épique",
    "Légendaire",
    "Mythique",
    "Secrète",
    "Multiverselle",
)

# Catalogue order is permanent. A track has a fixed bearing, height, analyser
# angle, two coupling coefficients and a trace discovered on opening the lens.
SIGNALS = (
    (
        "Fragment de réalité",
        "Une lisière",
        "La neige s’arrête au bord du fragment. De l’autre côté, un cerf traverse l’été.",
        (2, 1, 1),
        (0, 0),
    ),
    (
        "Cristal de convergence",
        "Deux soleils",
        "Deux ombres portées se croisent à l’intérieur du même cristal.",
        (10, -2, 6),
        (0, 0),
    ),
    (
        "Écho",
        "Pas en retard",
        "Une seconde paire de pas s’arrête toujours un peu après la première.",
        (4, 0, 3),
        (0, 1),
    ),
    (
        "Relique étrangère",
        "Une écluse",
        "Une larme d’eau salée remonte le long de la boîte close.",
        (8, 2, 7),
        (0, -1),
    ),
    (
        "Fragment de portail",
        "Porte ouverte",
        "Au revers de la serrure, cinq clés ont été coulées en une seule.",
        (0, -3, 1),
        (1, 0),
    ),
    (
        "Poussière du multivers",
        "Grains de feu",
        "Au fond du sablier, chaque grain en éclaire un autre sans se consumer.",
        (6, 3, 2),
        (-1, 0),
    ),
    (
        "Coordonnée impossible",
        "Le pôle absent",
        "L’aiguille dessine un carré sur le papier. Le nord se trouve dans le pli.",
        (11, 1, 5),
        (1, 1),
    ),
    (
        "Essence de croisement",
        "Double marée",
        "La sève et le sang des étoiles montent dans deux spirales entrelacées.",
        (3, -2, 4),
        (-1, 1),
    ),
    (
        "Artefact anachronique",
        "Minute perdue",
        "Une dent manque à la roue. Dans l’intervalle, une bougie brûle une année.",
        (7, -1, 7),
        (2, 1),
    ),
    (
        "Mémoire étrangère",
        "Garde de nuit",
        "Le verre se souvient du nom des visiteurs qui ne viendront que demain.",
        (1, 3, 0),
        (-1, 2),
    ),
    (
        "Ancre",
        "Sous la nef",
        "Quelque chose de très lourd tient la voûte au-dessus de la mer.",
        (5, -3, 3),
        (2, -1),
    ),
    (
        "Signal extraterrestre",
        "La dernière loge",
        "Une respiration soulève le rideau. Aucun siège n’est vide.",
        (9, 0, 6),
        (-2, 2),
    ),
)

# Rarity governs the number and order of impressions. Entry is always
# deliberate and reproducible. Filtering never rolls a different reward.
WINDOWS = {
    "CAM-1": (0, (0,), 50035, "Il a suivi des traces jusqu’au bord de votre monde."),
    "DLC11-B2": (0, (1,), 50930, "À sa ceinture pend la clé d’un vaisseau désert."),
    "DLC11-A2": (1, (2,), 50338, "Son hôte a quitté la station. Les cloisons bougent encore."),
    "CAM-2": (1, (3,), 50136, "Sous le cuivre, six branchies goûtent l’air."),
    "DLC11-A1": (2, (1, 4), 50236, "Un petit cube contient les plans d’une prison sans murs."),
    "DLC11-A3": (2, (0, 5), 50448, "Son armure refroidit depuis trois siècles."),
    "DLC11-A4": (3, (6, 2), 50511, "Un appel interrompu lui sert de chemin."),
    "DLC11-B4": (3, (7, 0), 51122, "Ses graines gravitent autour d’une planète disparue."),
    "DLC11-A6": (4, (4, 8), 50746, "Sous chaque dalle, il règle l’heure d’un réveil."),
    "DLC11-B3": (4, (1, 6), 51031, "Les lames capturent le reflet d’un autre chevalier."),
    "DLC11-B5": (5, (8, 2, 9), 51247, "Il tourne la page avant la fin de chaque histoire."),
    "DLC11-B1": (5, (3, 5, 9), 50833, "Sa flamme indique aux navires où la mer commence."),
    "DLC11-A5": (6, (5, 7, 10), 50631, "La faille s’écarte à chacun de ses pas."),
    "DLC11-B6": (
        7,
        (9, 10, 11),
        51343,
        "Dans le dernier théâtre de la lune, il salue les étoiles.",
    ),
}
SIZE = len(SIGNALS)


def check(test, message="Invalid observatory"):
    if not test:
        raise ValueError(message)


def number(v, lo=0, hi=10**9):
    return type(v) is int and lo <= v <= hi


@cache
def visitor(family):
    return invoke_catalog(family, GLYPHS, FEE, WINDOWS[family][2], ("CORE", "DLC11"))


@cache
def rules():
    return dict(
        ranks=RANKS,
        fee=FEE,
        signals=[dict(name=name, clue=clue, drift=drift) for name, clue, _, _, drift in SIGNALS],
        visitors={
            key: dict(
                rank=rank,
                recipe=recipe,
                seed=str(seed),
                story=text,
                genome=str(visitor(key).seed),
                anatomy=resolve_extended(visitor(key)),
            )
            for key, (rank, recipe, seed, text) in WINDOWS.items()
        },
    )


def fresh():
    return dict(revision=0, focus=0, wheels=[0, 0, 0], relics=[], rank=7, slate=[], crossings={})


def accessible(world):
    if "DLC11" not in world.active_packs:
        return ()
    visible = world.visible_families
    return tuple(f for f in WINDOWS if f in visible)


def shortest(d, modulus):
    return (d + modulus // 2) % modulus - modulus // 2


def offset(wheels, track):
    a, b, p = wheels
    (x, y, z), (da, db) = SIGNALS[track][3:]
    return shortest(x - a, 12), y - b, shortest(z - p, 8)


def reception(x, y, z):
    return 100 - 6 * abs(x) - 5 * abs(y) - 7 * abs(z)


def move(wheels, track, deltas):
    """The analyser is mechanically coupled. Reverse turns undo the entire motion."""
    a, b, p = wheels
    da, db, dp = deltas
    u, v = SIGNALS[track][4]
    check(-3 <= b + db <= 3)
    return [(a + da) % 12, b + db, (p + dp + u * da + v * db) % 8]


def view(world):
    visible = accessible(world)
    if not visible:
        return None
    d = world.observatory or fresh()
    k = d["focus"]
    delta = offset(d["wheels"], k)
    return dict(
        revision=d["revision"],
        focus=k,
        wheels=d["wheels"],
        rank=d["rank"],
        slate=d["slate"],
        relics=d["relics"],
        diaries={i: SIGNALS[i][2] for i in d["relics"]},
        crossings={f: uid for f, uid in d["crossings"].items() if f in visible},
        strength=reception(*delta),
        needle=list(delta),
    )


def cabinet(world, revision):
    check(world.expedition is None and accessible(world), "Closed observatory")
    d = world.observatory or fresh()
    check(number(revision) and revision == d["revision"], "Stale lens")
    return d


def advance(world, revision, mode, value=None):
    """Persist only committed gestures. Dragging, aiming and listening are free."""
    d = cabinet(world, revision)
    k = d["focus"]
    answer = None
    if mode == "seek":
        check(number(value, 0, SIZE - 1) and value != k)
        d["focus"] = value
    elif mode == "turn":
        check(
            type(value) is list
            and len(value) == 3
            and all(number(n, -6, 6) for n in value)
            and -4 <= value[2] <= 4
            and any(value)
        )
        d["wheels"] = move(d["wheels"], k, value)
    elif mode == "capture":
        check(value is None and k not in d["relics"])
        check(not any(offset(d["wheels"], k)), "Defocused lens")
        d["relics"].append(k)
        world._record("signal", "Musée · Une nouvelle relique rejoint la nef.", relic=k)
        answer = k
    elif mode == "rank":
        check(number(value, 0, len(RANKS) - 1) and value != d["rank"])
        d["rank"] = value
    elif mode == "stamp":
        check(
            number(value, 0, SIZE - 1)
            and value in d["relics"]
            and value not in d["slate"]
            and len(d["slate"]) < 3
        )
        d["slate"].append(value)
    elif mode == "undo":
        check(value is None and d["slate"])
        d["slate"].pop()
    else:
        raise ValueError("Invalid observatory")
    world.observatory = d
    d["revision"] += 1
    return answer


def cross(world, revision, family):
    d = cabinet(world, revision)
    check(type(family) is str and family in accessible(world) and family not in d["crossings"])
    rank, recipe, seed, _ = WINDOWS[family]
    check(rank <= d["rank"] and d["slate"] == list(recipe), "Wrong impressions")
    uid = world.summon(GLYPHS, FEE, seed, experimental=True, archetype=family)
    e = world.entities[uid]
    e.trust += 8
    e.memory.append("parallax")
    d["crossings"][family] = uid
    d["slate"] = []
    d["revision"] += 1
    world._record(
        "crossing",
        "Musée · Un visiteur quitte la nef des parallaxes.",
        archetype=family,
        entity=uid,
    )
    return uid


def validate(world):
    d = world.observatory
    if d is None:
        return
    check(type(d) is dict and d.keys() == fresh().keys())
    check(number(d["focus"], 0, SIZE - 1) and number(d["rank"], 0, len(RANKS) - 1))
    w = d["wheels"]
    check(
        type(w) is list
        and len(w) == 3
        and number(w[0], 0, 11)
        and number(w[1], -3, 3)
        and number(w[2], 0, 7)
    )
    r, slate = d["relics"], d["slate"]
    for row, n in ((r, SIZE), (slate, 3)):
        check(
            type(row) is list
            and len(row) <= n
            and all(number(k, 0, SIZE - 1) for k in row)
            and len(row) == len(set(row))
        )
    check(set(slate) <= set(r))
    c = d["crossings"]
    check(type(c) is dict and c.keys() <= WINDOWS.keys())
    for family, uid in c.items():
        check(set(WINDOWS[family][1]) <= set(r))
        check(type(uid) is str and uid in world.entities)
        check(world.entities[uid].genome == visitor(family))
    minimum = len(r) + len(slate) + sum(1 + len(WINDOWS[f][1]) for f in c)
    check(number(d["revision"], max(1, minimum)))
