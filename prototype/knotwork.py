"""Geometry shared with rose-rules.js. Distances use integer ticks of the dial."""

from itertools import combinations
from math import isqrt


RIGS = [
    "biped",
    "flying",
    "quadruped",
    "serpentine",
    "floating",
    "amorphous",
    "articulated_object",
    "arachnid",
]
DIRECTIONS = [
    (0, -1000),
    (707, -707),
    (1000, 0),
    (707, 707),
    (0, 1000),
    (-707, 707),
    (-1000, 0),
    (-707, -707),
]
ROSE = {
    "rigs": RIGS,
    "center": 500,
    "radius": 325,
    "min": 127,
    "max": 417,
    "spacing": 148,
    "hit": 60,
    "samples": 32,
    "capacity": 3,
    "pulses": 2,
    "version": 10,
}
CENTER = [500, 500]
N = 6


def require(test, error="Invalid rose"):
    if not test:
        raise ValueError(error)


def integer(n, low, high):
    return type(n) is int and low <= n <= high


def distance2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2


def distance(a, b):
    return isqrt(distance2(a, b))


def bearing(a, b):
    x, y = b[0] - a[0], b[1] - a[1]
    return max(range(8), key=lambda k: x * DIRECTIONS[k][0] + y * DIRECTIONS[k][1])


def hits(a, b, point):
    """The middle of a fast straight drag can cross an unvisited stone."""
    x, y = b[0] - a[0], b[1] - a[1]
    u, v = point[0] - a[0], point[1] - a[1]
    dot = x * u + y * v
    r2 = ROSE["hit"] ** 2
    if dot <= 0:
        return distance2(a, point) <= r2
    length = x * x + y * y
    if dot >= length:
        return distance2(b, point) <= r2
    return (x * v - y * u) ** 2 <= r2 * length


def geometry(nodes, edges):
    """A closed six-stone circuit. Every link owns only its free intermediate points."""
    require(type(nodes) is list and len(nodes) == N)
    radial = 0
    for node in nodes:
        require(type(node) is list and len(node) == 3)
        require(all(integer(x, 0, 1000) for x in node[:2]) and integer(node[2], 0, 7))
        d2 = distance2(node, CENTER)
        require(ROSE["min"] ** 2 <= d2 <= ROSE["max"] ** 2, "Off rose")
        radial += max(0, 100 - abs(isqrt(d2) - ROSE["radius"]))
    for a, b in combinations(nodes, 2):
        require(distance2(a, b) >= ROSE["spacing"] ** 2, "Rose overlap")

    require(type(edges) is list and len(edges) == N, "Open rose")
    order = [0]
    facing = neat = 0
    for i, edge in enumerate(edges):
        require(type(edge) is list and len(edge) == 2)
        dest, points = edge
        require(integer(dest, 0, 5))
        require(
            dest not in order and dest != 5 if i < 4 else dest == (5 if i == 4 else 0), "Rose order"
        )
        start = order[-1]
        a, b = nodes[start], nodes[dest]
        require(type(points) is list and len(points) <= ROSE["samples"])
        for p in points:
            require(type(p) is list and len(p) == 2 and all(integer(x, 0, 1000) for x in p))
            require(distance2(CENTER, p) <= 480**2, "Off rose")
        length = 0
        for u, v in zip([a, *points], [*points, b]):
            for k, other in enumerate(nodes):
                if k not in (start, dest):
                    require(not hits(u, v, other), "Crossed stone")
            length += distance(u, v)
        direct = distance(a, b)
        require(length <= direct * 3, "Long rose")
        neat += min(100, 100 * direct // max(1, length))
        delta = abs(bearing(a, b) - a[2])
        facing += max(0, 100 - 50 * min(delta, 8 - delta))
        order.append(dest)
    return {
        "sector": bearing(CENTER, nodes[1]),
        "order": order,
        "accuracy": (radial + 2 * facing + neat) // (4 * N),
        "focus": facing // N,
        "ink": neat // N,
        "orbit": radial // N,
    }
