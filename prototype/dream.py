"""Three enchanted nests share a prism and the estate clock."""
import hashlib
import json
import random
import re

from simulation import Genome


DREAM = {
    "family": "INS-105",
    "ingredients": {"ORG-002": 1, "LIQ-003": 1},
    "routes": {"moon": [0, 2, 1], "sun": [1, 0, 2], "star": [2, 2, 0]},
    "palettes": {"moon": "verdigris", "sun": "ember", "star": "violet"},
}
NAMES = {"moon": "Lune", "sun": "Soleil", "star": "Étoile"}


def empty():
    return {"prism": 0, "nests": [None, None, None]}


def position(index):
    return type(index) is int and 0 <= index < 3


def weave(kind, seed, cycle):
    if type(kind) is not str or kind not in DREAM["routes"]:
        raise ValueError("Invalid dream kind")
    if type(seed) is not int or not -(2**63) <= seed < 2**64:
        raise ValueError("Invalid dream seed")
    return {"kind": kind, "seed": str(seed), "step": 0, "started": cycle, "hours": []}


def advance(state, cycle):
    """Apply one exposure to every nest. Repeated symbols need separate hours."""
    ready = []
    for index, nest in enumerate(state["nests"]):
        if nest is None or nest["step"] == 3:
            continue
        required = DREAM["routes"][nest["kind"]][nest["step"]]
        if (index + state["prism"]) % 3 == required:
            nest["hours"].append(cycle)
            nest["step"] += 1
            if nest["step"] == 3:
                ready.append(index)
    return ready


def birth(recipe):
    kind = recipe["kind"]
    anatomy = {
        "head": "smooth", "arms": 2, "legs": 2, "eyes": 2, "wings": 4,
        "tail": "feathered", "surface": "crystal", "scale_percent": 100,
        "palette": DREAM["palettes"][kind],
    }
    # The choice of nest and the time spent waiting never reroll a butterfly.
    payload = json.dumps([8, DREAM["family"], kind, int(recipe["seed"])], separators=(",", ":"))
    digest = int.from_bytes(hashlib.sha256(payload.encode("ascii")).digest()[:8], "big")
    genome = Genome(DREAM["family"], "flying", digest, 1.0, 8)
    personality = random.Random(digest).choice(["curious", "docile", "solitary", "territorial"])
    return genome, anatomy, personality


def validate(world):
    """Check all exposures against one possible setting per estate hour.

    Each growing nest rules out one prism setting while waiting. At an
    acquisition it instead requires that setting. Only the interval endpoints
    matter, so a save with a large clock cannot force a replay of every hour.
    """
    state, now = world.dream, world.cycles
    if (type(state) is not dict or state.keys() != {"prism", "nests"}
            or not position(state["prism"]) or type(state["nests"]) is not list
            or len(state["nests"]) != 3):
        raise ValueError("Invalid dream state")
    blocked = {}
    required = {}
    occupied = [[], [], []]

    def history(index, item, opened):
        if type(item) is not dict or not position(index):
            raise ValueError("Invalid dream nest")
        keys = {"seed", "kind", "started", "hours"} | ({"index", "hatched"} if opened else {"step"})
        if item.keys() != keys:
            raise ValueError("Incomplete dream history")
        kind, seed, start, hours = item["kind"], item["seed"], item["started"], item["hours"]
        step = 3 if opened else item["step"]
        end = item["hatched"] if opened else now
        if (type(kind) is not str or kind not in DREAM["routes"]
                or type(seed) is not str or not re.fullmatch("-?[0-9]{1,20}", seed)
                or str(int(seed)) != seed or not -(2**63) <= int(seed) < 2**64
                or type(start) is not int or type(end) is not int or not 0 <= start <= end <= now
                or type(step) is not int or not 0 <= step <= 3
                or type(hours) is not list or len(hours) != step):
            raise ValueError("Invalid dream history")
        occupied[index].append((start, end))
        last = start
        for stage, light in enumerate(DREAM["routes"][kind]):
            prism = (light - index) % 3
            if stage < step:
                hour = hours[stage]
                if type(hour) is not int or not last < hour <= end:
                    raise ValueError("Invalid dream hour")
            else:
                hour = end + 1  # still waiting through the latest tick
            if last + 1 < hour:
                blocked.setdefault(last + 1, [0, 0, 0])[prism] += 1
                blocked.setdefault(hour, [0, 0, 0])[prism] -= 1
            if stage == step:
                break
            if required.setdefault(hour, prism) != prism:
                raise ValueError("Conflicting dream lights")
            last = hour

    for index, nest in enumerate(state["nests"]):
        if nest is not None:
            history(index, nest, False)
    born = False
    for entity in world.entities.values():
        if entity.dream is not None:
            item = entity.dream
            history(item.get("index") if type(item) is dict else None, item, True)
            if type(entity.age) is not int or not 0 <= entity.age <= now - item["hatched"]:
                raise ValueError("Invalid dream age")
            born = True
    if "dream" in world.claimed and not born:
        raise ValueError("Invalid dream reward")
    for spans in occupied:
        end = 0
        for start, finish in sorted(spans):
            if start < end:
                raise ValueError("Overlapping dream nests")
            end = finish
    counts = [0, 0, 0]
    for hour in sorted(blocked.keys() | required.keys()):
        if hour in blocked:
            for prism in range(3):
                counts[prism] += blocked[hour][prism]
        if all(counts) or (hour in required and counts[required[hour]]):
            raise ValueError("Impossible dream pause")
