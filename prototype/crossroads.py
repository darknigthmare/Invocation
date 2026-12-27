"""One of two causeways, one constellation, one collectible for this expedition."""
from functools import reduce
from operator import xor

FULL = 31
# Each lever changes three lights. The western circle links its immediate
# neighbours, the eastern star connects every other point. Both have full
# rank on five lamps, so every pattern is reachable and reversible.
LINKS = {
    side: [sum(1 << ((i + offset) % 5) for offset in (0, side, -side)) for i in range(5)]
    for side in (1, 2)
}
PRESETS = (0b01011, 0b11011, 0b01101, 0b11110, 0b01110, 0b10111)


def enter():
    return {"side": 0, "turns": 0, "keys": 0}


def panel(world):
    trip = world.expedition
    if not trip or "fork" not in trip:
        return None
    state = trip["fork"]
    side = state["side"]
    if not side:
        return {"lit": 0, "links": [], "open": False}
    theme = trip["theme"]
    count = world.passages.get(theme, {}).get(str(side), 0)
    pattern = PRESETS[(count + 2 * ("void", "inferno", "frost").index(theme) + side - 1) % len(PRESETS)]
    changes = [v for i, v in enumerate(LINKS[side]) if (pattern ^ state["keys"]) & (1 << i)]
    lit = reduce(xor, changes, FULL)
    return {"lit": lit, "links": LINKS[side], "open": lit == FULL}


def touch(world, move, key, turns):
    trip = world.expedition
    if not trip or "fork" not in trip or trip["collected"]:
        raise ValueError("No crossing")
    state = trip["fork"]
    if type(turns) is not int or turns != state["turns"] or type(key) is not int:
        raise ValueError("Stale lever")
    if move == "vow":
        if state["side"] or key not in (1, 2):
            raise ValueError("Already sworn")
        state["side"] = key
    elif (move == "lever" and state["side"] and 0 <= key < 5
          and not panel(world)["open"] and state["turns"] < 10**9):
        state["keys"] ^= 1 << key
        state["turns"] += 1
    else:
        raise ValueError("Invalid lever")
    if panel(world)["open"]:
        world._record("arches", "Les cinq feux se rejoignent. Le passage est ouvert.", side=state["side"])
        return "open"
    return "locked"


def allow(world, index):
    trip = world.expedition
    if "fork" in trip and (trip["fork"]["side"] != index or not panel(world)["open"] or trip["collected"]):
        raise ValueError("Locked causeway")


def record(world):
    trip = world.expedition
    if "fork" not in trip or not trip["collected"]:
        return
    turns = trip["fork"]["turns"]
    key = str(trip["fork"]["side"])
    counts = world.passages.setdefault(trip["theme"], {})
    counts[key] = counts.get(key, 0) + 1
    world._record("passage", f"Une offrande rapportée du carrefour en {turns} gestes.",
                  theme=trip["theme"], side=int(key), turns=turns)


def validate(world, realms):
    def require(ok):
        if not ok:
            raise ValueError("Invalid oath")

    require(type(world.passages) is dict and world.passages.keys() <= realms.keys())
    for record in world.passages.values():
        require(type(record) is dict and bool(record) and record.keys() <= {"1", "2"})
        require(all(type(n) is int and 0 < n <= 10**9 for n in record.values()))
    trip = world.expedition
    if trip is None:
        return
    require(type(trip) is dict and trip.keys() - {"fork"} == {"theme", "collected"})
    require(type(trip["theme"]) is str and trip["theme"] in realms)
    found = trip["collected"]
    require(type(found) is list and all(type(k) is int and k in range(3) for k in found))
    require(len(found) == len(set(found)))
    if "fork" not in trip:
        return
    state = trip["fork"]
    require(type(state) is dict and state.keys() == enter().keys() and all(type(n) is int for n in state.values()))
    side, turns, keys = state["side"], state["turns"], state["keys"]
    require(0 <= keys <= FULL and side in (0, 1, 2))
    require(keys.bit_count() <= turns <= 10**9 and (turns - keys.bit_count()) % 2 == 0)
    require(side or not turns)
    if found:
        require(found == [side] and panel(world)["open"])
