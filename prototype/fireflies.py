"""One reversible trail on a writing desk, played by a resident of DLC08."""

from estate import enchant
from packs import active_families


REST = 6
ENERGY = 10
PLACES = ("Encrier", "Herbier", "Cloche", "Bobine", "Sablier", "Lanterne")
JOBS = ("gather", "sow", "wash")
RULES = {"places": PLACES, "rest": REST, "energy": ENERGY, "goal": 3}


def require(condition, reason="Invalid trail"):
    if not condition:
        raise ValueError(reason)


def fresh():
    return {"serial": 0, "last": None, "best": None, "jobs": dict.fromkeys(JOBS, 0), "outing": None}


def mascots():
    return active_families(("DLC08",))


def reason(world, uid):
    e = world.entities.get(uid)
    if not e or e.genome.family not in mascots() or e.genome.family not in world.visible_families:
        return "Unavailable archetype"
    if (
        world.expedition is not None
        or not world._can_offer(e)
        or e.habitat in world.breaches
        or (world.mirror and uid == world.mirror["uid"])
        or e.behavior == "departed"
    ):
        return "Closed basket"
    if e.energy < ENERGY or e.satiety < 20 or e.stress >= 40:
        return "Tired mascot"
    return None


def pattern(seed, trips):
    # Enumerate 6*5*4 permutations without replacement. Abandoning an
    # unfinished search does not move the fireflies or spend energy.
    choices = list(range(len(PLACES)))
    card = (seed + trips * 47) % 120
    result = []
    for _ in range(3):
        card, index = divmod(card, len(choices))
        result.append(choices.pop(index))
    return result


def trace(goals, path):
    """Only keep the guesses in the save. Rebuild the hints and catches on load."""
    found = []
    readings = {}
    require(type(path) is list and len(path) <= 15)
    for site in path:
        require(
            type(site) is int
            and 0 <= site < len(PLACES)
            and site not in readings
            and site not in found
            and len(found) < len(goals)
        )
        diff = abs(goals[len(found)] - site)
        if diff:
            readings[site] = min(diff, len(PLACES) - diff)
        else:
            found.append(site)
            readings = {}
    return {"caught": found, "echoes": readings}


def history(world, ledger):
    outing = ledger["outing"]
    seed = world.entities[outing["uid"]].genome.seed
    return trace(pattern(seed, sum(ledger["jobs"].values())), outing["path"])


def rest(world, ledger):
    last = ledger["last"]
    return 0 if last is None else max(0, last + REST - world.cycles)


def sweeping(world):
    # Prioritise the dirtiest occupied cells, independent of dictionary
    # order. A shut-down or breached enclosure must be isolated first.
    rooms = [
        (-e.contamination, e.habitat)
        for e in world.entities.values()
        if e.contamination and world._can_offer(e) and e.habitat not in world.breaches
    ]
    return [room for _, room in sorted(rooms)[:2]]


def panel(world):
    enabled = mascots() & world.visible_families
    if not enabled:
        return None
    ledger = world.basket or fresh()
    companions = {
        uid: reason(world, uid)
        for uid, e in world.entities.items()
        if e.genome.family in enabled and e.behavior != "departed"
    }
    result = {"helpers": companions, "rest": rest(world, ledger), "clean": sweeping(world)}
    if ledger["outing"] is not None:
        uid = ledger["outing"]["uid"]
        if world.entities[uid].genome.family not in enabled:
            return None
        result.update(history(world, ledger), blocked=reason(world, uid))
    return result


def begin(world, uid, serial):
    ledger = world.basket or fresh()
    require(
        type(serial) is int and serial == ledger["serial"] < 2**53 - 1 and not ledger["outing"],
        "Stale trail",
    )
    require(type(uid) is str)
    error = reason(world, uid)
    require(not error, error)
    require(not rest(world, ledger), "Basket resting")
    ledger["serial"] += 1
    ledger["outing"] = {"uid": uid, "opened": world.cycles, "path": []}
    world.basket = ledger
    return ledger["serial"]


def pending(world, serial, step, *, closing=False):
    ledger = world.basket
    require(
        type(serial) is int
        and type(step) is int
        and ledger
        and ledger["serial"] == serial
        and ledger["outing"]
        and len(ledger["outing"]["path"]) == step,
        "Stale trail",
    )
    require(world.entities[ledger["outing"]["uid"]].genome.family in world.visible_families, "Unavailable archetype")
    if not closing:
        error = reason(world, ledger["outing"]["uid"])
        require(not error, error)
    return ledger["outing"]


def search(world, serial, step, site):
    outing = pending(world, serial, step)
    goals = pattern(world.entities[outing["uid"]].genome.seed, sum(world.basket["jobs"].values()))
    path = outing["path"] + [site]
    state = trace(goals, path)
    outing["path"] = path
    return state["echoes"].get(site, 0)


def cancel(world, serial, step):
    pending(world, serial, step, closing=True)
    world.basket["outing"] = None


def finish(world, serial, step, job):
    outing = pending(world, serial, step)
    ledger = world.basket
    require(
        type(job) is str and job in JOBS and len(history(world, ledger)["caught"]) == 3,
        "Incomplete trail",
    )
    uid = outing["uid"]
    e = world.entities[uid]
    event = {"entity": uid, "steps": step, "job": job}
    if job == "sow":
        require(None in world.plots, "Full garden")
        index = world.plots.index(None)
        world.plots[index] = enchant("star", world.cycles, boosted=world.equipped == "hourglass")
        event["index"] = index
        text = "Un aster céleste a été semé."
    elif job == "wash":
        rooms = sweeping(world)
        require(rooms, "Clean house")
        for room in rooms:
            world.clean(room)
        event["rooms"] = rooms
        text = "Une cellule nettoyée." if len(rooms) == 1 else "Deux cellules nettoyées."
    else:
        world.inventory["MIN-002"] = world.inventory.get("MIN-002", 0) + 1
        event.update(ingredient="MIN-002", quantity=1)
        text = "Un cristal abyssal a été rapporté."
    e.energy -= ENERGY
    e.stimulation = min(100, e.stimulation + 12)
    e.trust = min(100, e.trust + 2)
    e.memory = (e.memory + ["basket_" + job])[-32:]
    e.behavior = "playing"
    e.activity_until = world.cycles + 2
    ledger["last"] = world.cycles
    ledger["best"] = min(ledger["best"] or 15, step)
    ledger["jobs"][job] += 1
    ledger["outing"] = None
    world._record("basket", "Panier des lucioles · " + text, **event)
    return event


def validate(world):
    ledger = world.basket
    if ledger is None:
        return
    require(type(ledger) is dict and ledger.keys() == fresh().keys())
    serial, jobs = ledger["serial"], ledger["jobs"]
    require(type(serial) is int and 0 < serial < 2**53)
    require(
        type(jobs) is dict
        and jobs.keys() == set(JOBS)
        and all(type(n) is int and 0 <= n <= serial for n in jobs.values())
    )
    total = sum(jobs.values())
    last, best, outing = ledger["last"], ledger["best"], ledger["outing"]
    require(total <= serial)
    if total:
        require(type(last) is int and (total - 1) * REST <= last <= world.cycles)
        require(type(best) is int and 3 <= best <= 15)
    else:
        require(last is None and best is None)
    if outing is not None:
        require(
            type(outing) is dict and outing.keys() == {"uid", "opened", "path"} and total < serial
        )
        uid, opened = outing["uid"], outing["opened"]
        require(
            type(uid) is str
            and uid in world.entities
            and world.entities[uid].genome.family in mascots()
        )
        require(type(opened) is int and (last + REST if total else 0) <= opened <= world.cycles)
        history(world, ledger)
