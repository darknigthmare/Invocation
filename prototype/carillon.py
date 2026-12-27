"""One six-beat passage at the carillon.

Clients choose bells and strokes, never the losses or the targets of an echo.
The forecast and the committed performance both use beat().
"""

from dataclasses import dataclass
from functools import lru_cache

from chime_gifts import GIFTS, SCHOOLS


STROKES = ("kindle", "guard", "cast")
BELLS = ("Étain", "Cuivre", "Argent")
LIMIT, COVER, AIR, GOAL = 6, 3, 3, 4
LENGTH = 6
# Each score is a wheel. Rotation follows the resident's seed; the first
# two readings are reversed for a left-handed score. The two squalls are
# tied to the resident's school. At the ends, previous/next wrap round.
SCORES = (
    ("Brise", (2, 2, 2), ((0, 1), (2, 3), (2, 1), (1, 2), (0, 3), (1, 1))),
    ("Ressac", (1, 2, 2), ((2, 2), (0, 3), (1, 2), (1, 2), (2, 3), (0, 2))),
    ("Tempête", (1, 2, 1), ((1, 2), (2, 3), (2, 2), (0, 3), (1, 3), (0, 3))),
)
SQUALL = (1, 4)


def check(test, why="Invalid carillon"):
    if not test:
        raise ValueError(why)


def index(i, length):
    return type(i) is int and 0 <= i < length


def score(stage, seed):
    check(index(stage, len(SCORES)))
    _, initial, pattern = SCORES[stage]
    start = seed % 3
    direction = 1 if seed % 6 < 3 else -1
    order = [(start + i * direction) % 3 for i in range(3)]
    lights = tuple(initial[order.index(i)] for i in range(3))
    waves = tuple((order[k], f, i in SQUALL) for i, (k, f) in enumerate(pattern))
    return Passage(lights), waves


@dataclass(frozen=True)
class Passage:
    lights: tuple
    wards: tuple = (0, 0, 0)
    air: int = 2
    moves: tuple = ()
    loss: int = 0
    broken: bool = False
    absorbed: bool = False

    @property
    def won(self):
        return len(self.moves) == LENGTH and min(self.lights) >= GOAL

    def readings(self):
        return {"lights": self.lights, "wards": self.wards, "air": self.air}


class Reading:
    """Relative positions and conditions immediately before the stroke."""

    def __init__(self, p, waves, move):
        self.target = t = move % 3
        self.turn = n = len(p.moves)
        self.hit, self.force, self.surge = waves[n]
        self.last = waves[n - 1][0]
        self.next, _, self.next_surge = waves[(n + 1) % LENGTH]
        self.rest, self.plain, self.cast = move // 3 == 1, move < 3, move >= 6
        self.air, self.full = p.air, p.air == AIR
        self.loss, self.broken, self.absorbed = p.loss, p.broken, p.absorbed

        self.all = (0, 1, 2)
        self.left = (t + 2) % 3
        self.right = (t + 1) % 3
        self.others = (self.left, self.right)
        self.east, self.west = (self.hit + 1) % 3, (self.hit + 2) % 3
        self.wings = (self.east, self.west)
        self.exposed = t == self.hit
        lights = p.lights
        self.level, self.cover = lights[t], p.wards[t]
        self.danger_level, self.danger_cover = lights[self.hit], p.wards[self.hit]
        ordered = sorted(self.all, key=lights.__getitem__)
        self.faint, self.middle, self.bright = ordered
        self.floor, self.peak = lights[self.faint], lights[self.bright]
        self.dim = tuple(k for k in self.all if lights[k] <= 1)
        self.odd = None
        self.distinct = len(set(lights)) == 3
        if not self.distinct and self.floor != self.peak:
            self.odd = self.bright if self.floor == lights[self.middle] else self.faint
        self.pair = self.level in (lights[self.left], lights[self.right])
        self.warm = int(lights[self.left] >= 3) + int(lights[self.right] >= 3)
        self.other = ordered[int(self.faint == t)]
        self.adjacent = ordered[int(self.faint == self.hit)]
        self.beside = ordered[int(self.faint == self.next)]

        targets = [m % 3 for m in p.moves]
        self.previous = targets[-1] if n else t
        self.changed = self.previous != t
        self.repeat = n > 0 and not self.changed
        self.fresh = t not in targets
        self.complete = len(set(targets)) == 3
        self.triangle = n >= 2 and len({*targets[-2:], t}) == 3
        self.after_cast = n > 0 and p.moves[-1] >= 6
        self.after_guard = n > 0 and 3 <= p.moves[-1] < 6
        self.same_action = n > 0 and move // 3 == p.moves[-1] // 3


def beat(p, waves, powers, move, cues=None):
    """Trace effects separately, including capped gains and the absorbed blow."""
    check(index(move, 9) and len(p.moves) < LENGTH and (move < 6 or p.air >= 2))
    r = Reading(p, waves, move)
    lights, wards, air = list(p.lights), list(p.wards), p.air
    if r.cast:
        air -= 2
    else:
        lights[r.target] = min(LIMIT, r.level + (1 if r.rest else 2))
        if r.rest:
            wards[r.target] = min(COVER, r.cover + 2)
        air = min(AIR, air + 1)

    for active, code in zip((r.cast, True, r.surge), powers):
        if not active:
            continue
        gift = GIFTS[code]
        if not gift.when(r):
            continue
        if cues is not None:
            start = (tuple(lights), tuple(wards), air)
        for kind, where, n in gift.effects(r):
            if kind == "breath":
                air = min(AIR, air + n)
                continue
            keys = getattr(r, where)
            dst, cap = (lights, LIMIT) if kind == "light" else (wards, COVER)
            for k in (keys,) if isinstance(keys, int) else keys:
                dst[k] = min(cap, dst[k] + n)
        if cues is not None:
            cues.append(
                {
                    "code": code,
                    "fire": [lights[i] - start[0][i] for i in r.all],
                    "ward": [wards[i] - start[1][i] for i in r.all],
                    "breath": air - start[2],
                }
            )

    k = r.hit
    shield = min(wards[k], r.force)
    wards[k] -= shield
    loss = min(lights[k], r.force - shield)
    lights[k] -= loss
    return Passage(
        tuple(lights),
        tuple(wards),
        air,
        (*p.moves, move),
        loss,
        shield > 0 and not wards[k],
        shield == r.force,
    )


@lru_cache(maxsize=512)
def replay(stage, route, powers, moves):
    p, waves = score(stage, route)
    for move in moves:
        p = beat(p, waves, powers, move)
    return p


def forecast(p, waves, powers, move):
    cues = []
    after = beat(p, waves, powers, move, cues)
    return {**after.readings(), "cues": cues, "loss": after.loss, "won": after.won}


def panel(stage, seed, powers, moves):
    p0, waves = score(stage, seed)
    powers = tuple(powers)
    p = replay(stage, seed % 6, powers, tuple(moves))
    prior = replay(stage, seed % 6, powers, tuple(moves[:-1])) if moves else p0
    return {
        **p.readings(),
        "waves": waves,
        "powers": powers,
        "won": p.won,
        "previous": prior.readings(),
        "result": forecast(prior, waves, powers, moves[-1]) if moves else None,
        "options": [forecast(p, waves, powers, move) for move in range(9 if p.air >= 2 else 6)]
        if len(moves) < LENGTH
        else [],
    }


def book():
    return {
        "limit": LIMIT,
        "cover": COVER,
        "air": AIR,
        "goal": GOAL,
        "length": LENGTH,
        "stages": [name for name, *_ in SCORES],
        "bells": BELLS,
        "schools": {k: {"surge": row[0], "color": row[1]} for k, row in SCHOOLS.items()},
        "effects": {key: rule.text for key, rule in GIFTS.items()},
    }
