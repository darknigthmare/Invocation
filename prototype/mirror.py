"""Evidence and save invariants for the doubles airlock.

Only the original specimen exists in the simulation. The second image and the
two readings are reconstructed on demand from the original's frozen genome.
"""

MIRROR = {"steps": 4, "probes": ["prism", "pulse"], "symbols": 4, "beats": [2, 3, 4]}
MAX_MISTAKES = 10**9
# Authoritative stops. Distances are in decimetres. Neither door moves
# while the sled moves. The return is the reverse of the outbound route.
TRACK = ((96, "shut"), (96, "shut"), (96, "A"), (0, "A"), (0, "shut"),
         (0, "B"), (-96, "B"), (-96, "shut"))
FLIGHT_STEPS = 16


def flight(step):
    if type(step) is not int or not 0 <= step <= FLIGHT_STEPS:
        raise ValueError("Invalid flight")
    index = min(step, FLIGHT_STEPS-step, len(TRACK)-1)
    z, gate = TRACK[index]
    return {"z": z, "gate": gate, "returning": step >= 8,
            "folded": step not in (0, 8, FLIGHT_STEPS)}


def valid_flight(d, entity):
    if "airlock" not in d:
        return type(d["step"]) is int and 0 <= d["step"] < MIRROR["steps"]
    if (entity.genome.rig != "flying" or d["stage"] == "scan"
            or type(d["step"]) is not int or not 0 <= d["step"] < FLIGHT_STEPS):
        return False
    pose = d["airlock"]
    expected = flight(d["step"])
    return (pose == expected and all(type(pose[k]) is type(v) for k, v in expected.items()))



def evidence(seed):
    if type(seed) is not int or not 0 <= seed < 2**64:
        raise ValueError("Invalid mirror seed")
    # Mixed radix digits. Each decoy measure differs on its own, so neither
    # channel depends on the other or on the order in which they are read.
    side = seed % 2
    symbol = seed // 2 % 4
    pulse = seed // 8 % 3
    target = {"symbol": symbol, "beats": 2 + pulse}
    copy = {"symbol": (symbol + 1 + seed // 24 % 3) % 4,
            "beats": 2 + (pulse + 1 + seed // 72 % 2) % 3}
    return side, target, copy


def status(dossier, seed):
    side, target, copy = evidence(seed)
    readings = []
    for index in range(2):
        sample = target if index == side else copy
        readings.append({"symbol": sample["symbol"] if dossier["prism"] else None,
                         "beats": sample["beats"] if dossier["pulse"] else None})
    return {**dossier, "target": target, "readings": readings}


def _subject(world, uid, room, mistakes):
    if (type(uid) is not str or uid not in world.entities
            or type(room) is not str or room not in world.habitats
            or world.entities[uid].genome.rig not in world.habitats[room]
            or type(mistakes) is not int or not 0 <= mistakes <= MAX_MISTAKES):
        raise ValueError("Invalid mirror record")
    return world.entities[uid]


def validate(world):
    # A previous destination may have a different resident today. Only
    # an active dossier reserves a room. Both survive a power cut or DLC toggle.
    if type(world.reports) is not dict or ("mirror" in world.claimed and not world.reports):
        raise ValueError("Invalid mirror reports")
    for uid, report in world.reports.items():
        if type(report) is not dict or report.keys() != {"room", "cycle", "mistakes", "side"}:
            raise ValueError("Invalid mirror report")
        entity = _subject(world, uid, report["room"], report["mistakes"])
        if (type(report["cycle"]) is not int or not 0 <= report["cycle"] <= world.cycles
                or type(report["side"]) is not int or report["side"] != evidence(entity.genome.seed)[0]):
            raise ValueError("Invalid mirror report")
    d = world.mirror
    if d is None:
        return
    if type(d) is not dict or d.keys() - {"airlock"} != {"uid", "room", "stage", "prism", "pulse", "step", "mistakes"}:
        raise ValueError("Invalid mirror dossier")
    entity = _subject(world, d["uid"], d["room"], d["mistakes"])
    evidence(entity.genome.seed)
    if any(key != d["uid"] and e.habitat == d["room"] for key, e in world.entities.items()):
        raise ValueError("Invalid mirror reservation")
    if (type(d["prism"]) is not bool or type(d["pulse"]) is not bool
            or d["stage"] not in ("scan", "clear", "crossing")
            or (d["stage"] != "scan" and not (d["prism"] and d["pulse"]))
            or not valid_flight(d, entity)
            or (d["stage"] == "crossing") != (d["step"] > 0)):
        raise ValueError("Invalid mirror stage")
