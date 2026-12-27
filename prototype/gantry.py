"""Resting cargo in the walkable glass wing. Distances are integer millimetres."""

from wing import adjacent

PITCH = 10_000
HALL = 3_120
RAIL = 1_550
CASE = 550
KEEPER = 370
REACH = 2_100
METRICS = {
    "pitch": PITCH,
    "hall": HALL,
    "rail": RAIL,
    "case": CASE,
    "keeper": KEEPER,
    "reach": REACH,
}


def center(slot):
    return (slot % 3 - 1) * PITCH, (slot // 3 - 1) * PITCH


def supported(rooms, room, x, z, radius):
    """Room or the near half of an existing bridge, inset from solid railings."""
    if type(room) is not str or room not in rooms or type(x) is not int or type(z) is not int:
        return False
    slot = rooms[room]
    a, b = center(slot)
    dx, dz = x - a, z - b
    if max(abs(dx), abs(dz)) <= HALL - radius:
        return True
    if max(abs(dx), abs(dz)) > PITCH // 2:
        return False
    for other in rooms.values():
        if not adjacent(slot, other):
            continue
        u, v = center(other)
        if dz * (v - b) > 0 and abs(dx) <= RAIL - radius:
            return True
        if dx * (u - a) > 0 and abs(dz) <= RAIL - radius:
            return True
    return False


def valid(world, pose):
    return (
        bool(world.cargo)
        and type(pose) is dict
        and pose.keys() == {"room", "x", "z", "turn"}
        and type(pose["turn"]) is int
        and 0 <= pose["turn"] < 3_600
        and supported(world.wing["rooms"], pose["room"], pose["x"], pose["z"], CASE)
    )


def fixed(world):
    if world.crate is not None:
        raise ValueError("Lift the case")


def place(world, ids, pose):
    wing = world._in_wing()
    fixed(world)
    if ids != world.cargo or not valid(world, pose):
        raise ValueError("Invalid landing")
    rooms = wing["rooms"]
    if pose["room"] != wing["at"] and not adjacent(rooms[wing["at"]], rooms[pose["room"]]):
        raise ValueError("Invalid landing")
    world.crate = pose.copy()
    world._record("place_orders", "Caisse déposée sur les passerelles.", room=pose["room"])


def approach(world, ids, x, z):
    wing = world._in_wing()
    pose = world.crate
    if (
        pose is None
        or ids != world.cargo
        or not supported(wing["rooms"], wing["at"], x, z, KEEPER)
        or (pose["x"] - x) ** 2 + (pose["z"] - z) ** 2 > REACH**2
    ):
        raise ValueError("Out of reach")
    return wing["at"]


def rotate(world, ids, x, z, previous):
    approach(world, ids, x, z)
    if type(previous) is not int or previous != world.crate["turn"]:
        raise ValueError("Invalid landing")
    world.crate["turn"] = (previous + 900) % 3_600


def lift(world, ids, x, z):
    room = approach(world, ids, x, z)
    world.crate = None
    world._record("lift_orders", "Caisse reprise en main.", room=room)
