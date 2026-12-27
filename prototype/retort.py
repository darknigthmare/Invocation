"""Interruptible work at the four stations of the fictional glass laboratory.

One charge is one inventory unit. Only the two shared 100 ml liquids may be
withdrawn in fractions. All other fractions stay in their marked receivers.
"""

from copy import deepcopy
from functools import cache

from alchemy import RECIPES, experimental_recipes

MAXIMUM = 10**9
STATIONS = ("mixer", "resonator", "transmuter", "assembler")
INITIAL = {"mixer": [0], "resonator": [0, 0, 0], "transmuter": [0, 0], "assembler": [0, 0]}


def check(condition, reason="Invalid retort"):
    if not condition:
        raise ValueError(reason)


def number(n, a, b):
    return type(n) is int and a <= n <= b


@cache
def recipes():
    return {**RECIPES, **experimental_recipes()}


@cache
def patterns():
    """Author a stable set of stops for each existing cartridge."""
    result = {}
    for key, r in recipes().items():
        station = r["station"]
        # The fixture has two input cylinders and one receiver. Unfamiliar
        # multi-batch recipes stay on the quick bench.
        if (
            station not in STATIONS
            or len(r["inputs"]) not in (1, 2)
            or len(r["outputs"]) != 1
            or any(n != 1 for n in [*r["inputs"].values(), *r["outputs"].values()])
        ):
            continue
        n = 0
        for c in key:
            n = (131 * n + ord(c)) % 65521
        if station == "resonator":
            # The first fork turns the second, the second turns the third.
            target = [1 + (n >> (3 * i)) % 7 for i in range(3)]
            if target[1] == target[0]:
                target[1] = target[1] % 7 + 1
        elif station == "assembler":
            pins = [0, 1, 2, 3]
            target = []
            for count in (4, 3, 2, 1):
                target.append(pins.pop(n % count))
                n //= count
        elif station == "transmuter":
            target = [28 + n % 17, 74 + (n // 17) % 18, 49 + (n // 306) % 17]
        else:
            target = [360, -360]
        result[key] = {
            "target": target,
            "inputs": list(r["inputs"]),
            "output": next(iter(r["outputs"])),
        }
    return result


def empty():
    return {"revision": 0, "active": {}, "loads": {}, "returns": {}, "products": {}}


def ready(station, target, gear):
    if station == "mixer":
        return gear[0] == 720
    if station == "resonator":
        return target == gear
    return gear[0] == len(target)


def validate_gear(station, target, gear):
    check(type(gear) is list and len(gear) == len(INITIAL[station]))
    limit = {"mixer": 720, "resonator": 7, "transmuter": 100, "assembler": 99}[station]
    check(all(number(v, 0, limit) for v in gear))
    if station in ("transmuter", "assembler"):
        check(gear[0] < len(target) or gear == [len(target), 0])


def validate(state, now):
    if state is None:
        return
    check(type(state) is dict and state.keys() == empty().keys())
    check(number(state["revision"], 1, MAXIMUM))
    check(type(state["active"]) is dict and state["active"].keys() <= set(STATIONS))
    for k in ("loads", "returns", "products"):
        check(
            type(state[k]) is dict
            and all(id in patterns() and number(n, 1, MAXIMUM) for id, n in state[k].items())
        )
    check(
        state["loads"]
        and sum(sum(state[k].values()) for k in ("loads", "returns", "products"))
        <= state["revision"]
    )
    balances = state["loads"].copy()
    for source in (state["returns"], state["products"]):
        for key, count in source.items():
            balances[key] = balances.get(key, 0) - count
    for station, job in state["active"].items():
        check(
            type(job) is dict and job.keys() == {"recipe", "fill", "gear", "out", "cycle", "flask"}
        )
        key = job["recipe"]
        check(type(key) is str and key in patterns() and recipes()[key]["station"] == station)
        balances[key] = balances.get(key, 0) - 1
        p = patterns()[key]
        check(number(job["cycle"], 0, now) and number(job["out"], 0, 99))
        fill = job["fill"]
        check(
            type(fill) is list
            and len(fill) == len(p["inputs"])
            and all(number(n, 0, 100) for n in fill)
        )
        amount = job["flask"]
        check(number(amount, 0, 100))
        if amount:
            check("LIQ-001" in p["inputs"] and amount <= fill[p["inputs"].index("LIQ-001")])
        validate_gear(station, p["target"], job["gear"])
        if min(fill) < 100:
            check(job["gear"] == INITIAL[station] and not job["out"])
        if job["out"]:
            check(ready(station, p["target"], job["gear"]))
    check(all(n == 0 for n in balances.values()))


def drawn(state):
    """The incomplete spectral receiver affects the two ritual vial remainders."""
    if state:
        for job in state["active"].values():
            if job["out"] and job["recipe"] == "spectral_essence":
                return job["out"]
    return 0


def operate(station, target, gear, move, part, amount):
    check(not ready(station, target, gear))
    if station == "mixer" and move == "stir":
        rest = 360 - gear[0] % 360
        check(part is None and number(amount, -360, 360))
        advance = amount if gear[0] < 360 else -amount
        check(1 <= advance <= rest, "Reverse paddle")
        gear[0] += advance
    elif station == "resonator" and move == "tune":
        check(number(part, 0, 2) and number(amount, -7, 7) and amount)
        for i in range(part, min(3, part + 2)):
            gear[i] = (gear[i] + amount) % 8
    elif station == "transmuter" and move in ("pump", "release"):
        check(part is None)
        if move == "pump":
            check(number(amount, 0, 100) and gear[1] != amount)
            gear[1] = amount
        else:
            check(amount is None and abs(gear[1] - target[gear[0]]) <= 3, "Off pressure")
            gear[:] = [gear[0] + 1, 0]
    elif station == "assembler" and move == "join":
        check(number(part, 0, 3) and part == target[gear[0]], "Wrong pin")
        check(number(amount, 1, 100 - gear[1]))
        gear[1] += amount
        if gear[1] == 100:
            gear[:] = [gear[0] + 1, 0]
    else:
        raise ValueError("Invalid retort")


def deposit(stock, vials, key, amount):
    if key in vials:
        units, vials[key] = divmod(vials[key] + amount, 100)
    else:
        check(amount == 100)
        units = 1
    if units:
        stock[key] = stock.get(key, 0) + units


def turn(world, key, revision, move, part=None, amount=None):
    """Commit a gesture exactly once. Reject it before changing the live world."""
    state = deepcopy(world.workbench) if world.workbench else empty()
    check(number(revision, 0, MAXIMUM) and revision == state["revision"], "Stale retort")
    check(type(key) is str and key in patterns())
    recipe = recipes()[key]
    p = patterns()[key]
    station = recipe["station"]
    job = state["active"].get(station)
    stock, vials, spills = world.inventory.copy(), world.vials.copy(), world.spills.copy()
    flask = world.flask
    result = None
    finished = False
    if move in ("load", "siphon"):
        check(not job and part is None and amount is None)
        fill = [0] * len(p["inputs"])
        source = 0
        if move == "siphon":
            check(
                flask
                and flask["liquid"] == "LIQ-001"
                and not flask["dropped"]
                and flask["poured"]
                and "LIQ-001" in p["inputs"],
                "Empty siphon",
            )
            source = flask["poured"]
            liquid = flask["liquid"]
            fill[p["inputs"].index(liquid)] = source
            if flask["lost"]:
                spills[liquid] = spills.get(liquid, 0) + flask["lost"]
            deposit(stock, vials, liquid, source + flask["left"])
            flask = None
        for k in p["inputs"]:
            check(stock.get(k, 0) > 0, "Insufficient ingredients")
            stock[k] -= 1
        state["active"][station] = {
            "recipe": key,
            "fill": fill,
            "gear": INITIAL[station].copy(),
            "cycle": world.cycles,
            "out": 0,
            "flask": source,
        }
        ledger = state["loads"]
        ledger[key] = ledger.get(key, 0) + 1
    else:
        check(job and job["recipe"] == key)
        fill = job["fill"]
        if move == "return":
            check(part is None and amount is None and not job["out"], "Open receiver")
            for k in p["inputs"]:
                deposit(stock, vials, k, 100)
            result = recipe["inputs"].copy()
            del state["active"][station]
            ledger = state["returns"]
            ledger[key] = ledger.get(key, 0) + 1
        elif move == "pour":
            check(number(part, 0, len(fill) - 1) and number(amount, 1, 100 - fill[part]))
            fill[part] += amount
        elif move == "draw":
            check(part is None and number(amount, 1, 100 - job["out"]))
            check(min(fill) == 100 and ready(station, p["target"], job["gear"]))
            job["out"] += amount
            finished = job["out"] == 100
            k = p["output"]
            if k in vials:
                deposit(stock, vials, k, amount)
            elif finished:
                deposit(stock, vials, k, 100)
            if finished:
                del state["active"][station]
                result = recipe["outputs"].copy()
                ledger = state["products"]
                ledger[key] = ledger.get(key, 0) + 1
        else:
            check(min(fill) == 100)
            operate(station, p["target"], job["gear"], move, part, amount)
    state["revision"] += 1
    validate(state, world.cycles)
    world.inventory, world.vials, world.flask, world.spills = stock, vials, flask, spills
    world.workbench = state
    if finished:
        from estate import ingredient_names

        world.events.append(
            {
                "type": "alchemy",
                "recipe": key,
                "batches": 1,
                "inputs": recipe["inputs"].copy(),
                "outputs": result.copy(),
            }
        )
        name = ingredient_names()[p["output"]]
        world._record("retort", f"Laboratoire · {name} recueilli.", recipe=key, station=station)
    return result
