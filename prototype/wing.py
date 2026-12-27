"""Plan and save invariants of the glass wing. A room keeps its ID when moved."""

WING = {"veins": [8, 1, 6], "hours": 3}
ROOMS = {"gate": "Sas", "store": "Réserve", "dome": "Vivarium", "lab": "Verrière"}
GATE = 7
PATROL = ("store", "dome", "gate")
SPARK_PATH = ("dome", "store", "gate")
PRIORITIES = {"deadline": "Échéance", "frail": "Résident fragile", "outage": "Hors tension",
              "forecast": "Prévision"}


def new_scout():
    return {"enabled": False, "at": "gate", "rescues": 0, "rounds": 0, "leg": 0}


def new_spark():
    return {"at": "gate", "rounds": 0, "leg": 0, "duets": 0}


def new_wing():
    return {
        "rooms": {"gate": GATE, "store": 4, "dome": 3},
        "at": "gate", "power": True, "seed": False, "growth": None, "harvests": 0,
        "scout": new_scout(),
    }


def adjacent(a, b):
    row_a, col_a = divmod(a, 3)
    row_b, col_b = divmod(b, 3)
    return abs(row_a - row_b) + abs(col_a - col_b) == 1


def valid_slot(slot):
    return type(slot) is int and 0 <= slot < 9


def route(rooms, start, end):
    """Shortest path over actual bridges, stable even after a sorted JSON save."""
    paths = [[start]]
    seen = {start}
    for path in paths:
        if path[-1] == end:
            return path
        for room in sorted(rooms):
            if room not in seen and adjacent(rooms[path[-1]], rooms[room]):
                paths.append(path + [room])
                seen.add(room)
    return []


def connected(rooms):
    if (type(rooms) is not dict or rooms.keys() - {"lab"} != {"gate", "store", "dome"}
            or rooms["gate"] != GATE or not all(map(valid_slot, rooms.values()))
            or len(set(rooms.values())) != len(rooms)):
        return False
    return all(route(rooms, "gate", room) for room in rooms)


def relocate(rooms, room, slot):
    """Propose a complete move, swap or installation of the optional lab."""
    if type(room) is not str or room not in ROOMS:
        raise ValueError("Unknown wing room")
    if not valid_slot(slot):
        raise ValueError("Invalid wing slot")
    if room == "gate" or slot == GATE:
        raise ValueError("Fixed wing gate")
    if rooms.get(room) == slot:
        raise ValueError("Unchanged wing slot")
    target = rooms.copy()
    for other, position in rooms.items():
        if position == slot:
            if room not in rooms:
                raise ValueError("Occupied wing slot")
            target[other] = rooms[room]
    target[room] = slot
    if not connected(target):
        raise ValueError("Disconnected wing")
    return target


def patrol_step(wing, *, reverse=False):
    """Cross exactly one door on the current plan, even if a room just moved."""
    rooms = wing["rooms"]
    scout = wing["scout"]["spark"] if reverse else wing["scout"]
    path = SPARK_PATH if reverse else PATROL
    start, target = scout["at"], path[scout["leg"]]
    if adjacent(rooms[start], rooms[target]):
        scout["at"] = target
        scout["leg"] = (scout["leg"] + 1) % len(path)
        if target == "gate":
            scout["rounds"] += 1
    else:
        scout["at"] = route(rooms, start, target)[1]


def valid_spark(spark, cycles, assists, rescues):
    if type(spark) is not dict or spark.keys() != new_spark().keys():
        return False
    if type(spark["at"]) is not str or spark["at"] not in ROOMS:
        return False
    if any(type(spark[k]) is not int or spark[k] < 0 for k in ("rounds", "leg", "duets")):
        return False
    leg = spark["leg"]
    if leg >= len(SPARK_PATH) or spark["at"] == SPARK_PATH[leg]:
        return False
    transit = spark["at"] != SPARK_PATH[leg - 1]
    actions = assists + spark["duets"]
    return actions <= rescues and spark["rounds"] * len(SPARK_PATH) + leg + int(transit) + actions <= cycles


def valid_scout(scout, cycles):
    if type(scout) is not dict:
        return False
    # Keep untouched saves byte-compatible. Extra orders and the assistant's
    # count are only stored after the corresponding feature has been used.
    if scout.keys() - {"priority", "support", "assists", "spark"} != new_scout().keys():
        return False
    if type(scout.get("priority", "")) is not str or scout.get("priority", "deadline") not in PRIORITIES:
        return False
    if type(scout.get("support", False)) is not bool:
        return False
    if type(scout.get("assists", 0)) is not int:
        return False
    if type(scout["enabled"]) is not bool or type(scout["at"]) is not str or scout["at"] not in ROOMS:
        return False
    if not all(type(scout[k]) is int and scout[k] >= 0 for k in ("rounds", "rescues", "leg")):
        return False
    if not 0 <= scout.get("assists", 0) <= scout["rescues"]:
        return False
    if "spark" in scout and not valid_spark(scout["spark"], cycles, scout.get("assists", 0), scout["rescues"]):
        return False
    leg = scout["leg"]
    if leg >= len(PATROL) or scout["at"] == PATROL[leg]:
        return False
    # Each completed leg and each rescue takes at least one hour. Rebuilding
    # the plan can shorten a trip but never skips a mandatory checkpoint.
    transit = scout["at"] != PATROL[leg - 1]
    return scout["rounds"] * len(PATROL) + leg + int(transit) + scout["rescues"] <= cycles


def valid_wing(wing, cycles):
    """Both local and transferred games must always have a route back to the gate."""
    if type(wing) is not dict or wing.keys() != new_wing().keys():
        return False
    if not connected(wing["rooms"]) or type(wing["at"]) is not str or wing["at"] not in wing["rooms"]:
        return False
    if type(wing["power"]) is not bool or type(wing["seed"]) is not bool:
        return False
    growth, harvests = wing["growth"], wing["harvests"]
    if growth is not None and (wing["seed"] or type(growth) is not int or not 0 <= growth <= WING["hours"]):
        return False
    # Only one flower can charge at a time. Even with uninterrupted power,
    # its past harvests and current charge cannot exceed the age of the world.
    return (type(harvests) is int and harvests >= 0 and type(cycles) is int and valid_scout(wing["scout"], cycles)
            and wing["scout"]["at"] in wing["rooms"]
            and wing["scout"].get("spark", {}).get("at", "gate") in wing["rooms"]
            and WING["hours"] * harvests + (growth or 0) <= cycles)


def yield_quantity(wing):
    veins = WING["veins"]
    active = veins[wing["harvests"] % len(veins)]
    return 3 if wing["rooms"]["dome"] == active else 2
