"""A second voice follows two witnessed shocks in the same three-cell aisle."""
from estate import BREACH, breach_target


def establish(world):
    # The first testimony fixes the order the player saw in the gallery.
    # Appending later construction prevents a new room moving a case to
    # a different aisle when the JSON dictionary is sorted on save.
    if not world.voices:
        extra = sorted(world.habitats.keys() - {"physical", "spectral"},
                       key=lambda s: s.encode("utf-16-be"))
        world.voices = {"order": ["physical", "spectral", *extra], "groups": {}}


def sign(room, cycle, previous=None):
    marks = breach_target(room, cycle - BREACH["delay"])
    return next(m for m in marks if m != previous)


def witness(world, room, uid):
    establish(world)
    aisle = world.voices["order"].index(room) // 3
    record = world.voices["groups"].setdefault(str(aisle), {
        "hits": 0, "voices": [], "step": 0, "resolved": 0, "last": None,
    })
    record["hits"] += 1
    notes = record["voices"]
    # Preserve a pending puzzle through other alarms, including simultaneous ones.
    if len(notes) == 2:
        return
    mark = sign(room, world.cycles, notes[0]["mark"] if notes else None)
    notes.append({"room": room, "uid": uid, "cycle": world.cycles, "mark": mark})
    if len(notes) == 2:
        world._record("apparition", f"Travée {aisle + 1} · Une troisième voix répond aux témoins.",
                      habitat=room, aisle=aisle)


def answer(world, aisle, symbol):
    if (type(aisle) is not int or type(symbol) is not int
            or not 0 <= symbol < len(BREACH["symbols"])):
        raise ValueError("Invalid testimony")
    case = world.voices.get("groups", {}).get(str(aisle))
    if not case or len(case["voices"]) != 2:
        raise ValueError("No apparition")
    # The returning sound is the most recent mark first.
    if symbol != case["voices"][1 - case["step"]]["mark"]:
        case["step"] = 0
        return "wrong"
    if not case["step"]:
        case["step"] = 1
        return "correct"
    case["last"] = {"cycle": world.cycles, "voices": case["voices"]}
    case["resolved"] += 1
    case["voices"] = []
    case["step"] = 0
    world._record("silence", f"Travée {aisle + 1} · La silhouette s’efface. Témoignages consignés.",
                  aisle=aisle)
    return "silence"


def validate(world):
    def require(ok):
        if not ok:
            raise ValueError("Invalid gallery testimony")

    def index(n, end):
        return type(n) is int and 0 <= n <= end

    data = world.voices
    if data == {}:
        return
    require(type(data) is dict and data.keys() == {"order", "groups"})
    order, groups = data["order"], data["groups"]
    require(type(order) is list and order[:2] == ["physical", "spectral"] and
            len(order) == len(world.habitats) and all(type(x) is str for x in order)
            and set(order) == world.habitats.keys())
    wings = {str(i // 3): order[i:i + 3] for i in range(0, len(order), 3)}
    require(type(groups) is dict and groups and groups.keys() <= wings.keys())
    for aisle, case in groups.items():
        rooms = wings[aisle]
        require(type(case) is dict and case.keys() == {"hits", "voices", "step", "resolved", "last"})
        require(index(case["hits"], len(rooms) * (world.cycles // BREACH["delay"])) and case["hits"])
        require(index(case["resolved"], case["hits"] // 2))
        require(type(case["voices"]) is list and len(case["voices"]) <= 2 and
                2 * case["resolved"] + len(case["voices"]) <= case["hits"])
        require(index(case["step"], int(len(case["voices"]) == 2)))
        require((case["last"] is not None) == bool(case["resolved"]))
        last = case["last"]
        if last is not None:
            require(type(last) is dict and last.keys() == {"cycle", "voices"} and
                    index(last["cycle"], world.cycles) and type(last["voices"]) is list and len(last["voices"]) == 2)
        times = {}
        for notes, start, end in ([(last["voices"], 0, last["cycle"])] if last else []) + [
                (case["voices"], last["cycle"] + 1 if last else 0, world.cycles)]:
            previous = None
            for note in notes:
                require(type(note) is dict and note.keys() == {"room", "cycle", "uid", "mark"})
                room, cycle = note["room"], note["cycle"]
                require(room in rooms and type(note["uid"]) is str and note["uid"] in world.entities)
                require(index(cycle, end) and cycle >= start and cycle >= times.get(room, 0) + BREACH["delay"])
                require(type(note["mark"]) is int and note["mark"] == sign(room, cycle, previous))
                previous, start, times[room] = note["mark"], cycle, cycle
