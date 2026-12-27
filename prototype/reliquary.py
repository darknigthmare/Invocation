"""One physical record per original. Keep ancestry, never reactivate a departed resident."""
from anatomy import MODULES
from estate import CRYPT, seal_target


def departed(world, uid):
    return world.plates.get(uid, {}).get("departed") is not None


def bound(world, uid):
    if not world.crypt or uid != world.crypt["source"]:
        raise ValueError("No active seal")
    return world._echo_source(uid)


def archive(world, uid):
    source = bound(world, uid)
    if uid in world.plates:
        raise ValueError("Already engraved")
    # Freeze the mutation offset, rather than copying the donor's diary,
    # inventory or a second set of cosmetic values into a portable save.
    world.plates[uid] = dict(recorded=world.cycles, edits=len(source.mutations), departed=None)
    world._record("engrave", "Crypte · Empreinte gravée dans l’ambre.", source=uid)


def release(world, uid):
    source = bound(world, uid)
    if uid not in world.plates or departed(world, uid):
        raise ValueError("Living donor required")
    if world.mirror and world.mirror["uid"] == uid:
        raise ValueError("Mirror reserved")
    room = source.habitat
    if room in world.breaches:
        raise ValueError("Unsafe departure")
    world.plates[uid]["departed"] = world.cycles
    source.habitat = None
    source.activity_until = 0
    source.behavior = "departed"
    world._record("farewell", "Crypte · Départ du résident. Son empreinte reste disponible.",
                  entity=uid, habitat=room)


def select(world, uid, version):
    bound(world, uid)
    if uid not in world.plates or version not in ("first", "last"):
        raise ValueError("Invalid imprint")
    if version == "first":
        world.crypt["imprint"] = "first"
    else:
        world.crypt.pop("imprint", None)


def appearance(world):
    uid = world.crypt["source"]
    donor = world.entities[uid]
    result = donor.anatomy.copy()
    if world.crypt.get("imprint") == "first":
        for change in reversed(donor.mutations[world.plates[uid]["edits"]:]):
            result[change["trait"]] = change["before"]
    return result


def validate(world):
    def require(ok):
        if not ok:
            raise ValueError("Invalid crypt record")

    def index(n, limit):
        return type(n) is int and 0 <= n <= limit

    require(type(world.plates) is dict and world.plates.keys() <= world.entities.keys())
    for uid, donor in world.entities.items():
        plate = world.plates.get(uid)
        if uid not in world.plates:
            require(donor.behavior != "departed")
            continue
        require(donor.echo_of is None and type(plate) is dict and
                plate.keys() == {"recorded", "edits", "departed"})
        end = plate["departed"]
        require(index(plate["recorded"], world.cycles) and index(plate["edits"], len(donor.mutations)))
        require((end is not None) == (donor.behavior == "departed"))
        if end is not None:
            require(index(end, world.cycles) and end >= plate["recorded"])
            require(not donor.escaped and donor.habitat is None and not donor.activity_until)
            require(not world.mirror or world.mirror["uid"] != uid)
        values = donor.anatomy.copy()
        for change in reversed(donor.mutations[plate["edits"]:]):
            require(type(change) is dict and change.keys() == {"trait", "before", "after", "age"})
            key = change["trait"]
            require(type(key) is str and change["after"] == values.get(key))
            require(type(change["before"]) in (int, str) and
                    change["before"] in MODULES[donor.genome.rig].get(key, ()))
            values[key] = change["before"]

    seal = world.crypt
    if seal is None:
        return
    require(type(seal) is dict and seal.keys() in ({"source", "target", "rings"},
                                                   {"source", "target", "rings", "imprint"}))
    uid = seal["source"]
    require(type(uid) is str and uid in world.entities)
    require("imprint" not in seal or (uid in world.plates and seal["imprint"] == "first"))
    donor = world.entities[uid]
    require(donor.echo_of is None and not any(e.echo_of == uid for e in world.entities.values()))
    require(seal["target"] == seal_target(donor.genome.seed) and all(type(n) is int for n in seal["target"]))
    require(type(seal["rings"]) is list and len(seal["rings"]) == 3 and
            all(index(n, len(CRYPT["symbols"]) - 1) for n in seal["rings"]))
