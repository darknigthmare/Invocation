"""Recognise closed tidal seals by winding, not proximity to fixed landmarks."""
import math


PROBES = tuple((round(500 + 300 * math.cos(i * math.pi / 12)),
                round(500 + 300 * math.sin(i * math.pi / 12))) for i in range(24))


def sample(motif):
    """An accessible single stroke for each seal, also used in tests."""
    if motif == "trefoil":
        points = []
        for i in range(97):
            t = i * math.pi / 96
            r = 400 * math.cos(3 * t)
            points.append([round(500 + r * math.cos(t)), round(500 + r * math.sin(t))])
        return points
    if motif not in ("ring", "eight"):
        raise ValueError("Invalid tide trace")
    return [[round(500 + 400 * math.cos(i * math.pi / 32)),
             round(500 + 350 * math.sin(i * math.pi / (16 if motif == "eight" else 32)))]
            for i in range(65)]


def _winding(path, x, y):
    turns = 0
    for i, (bx, by) in enumerate(path):
        ax, ay = path[i - 1]
        cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
        if ay <= y < by and cross > 0:
            turns += 1
        if by <= y < ay and cross < 0:
            turns -= 1
    return turns


def recognise(path):
    """Match web/src/tide-rules.js exactly, including integer normalisation.

    Wrap four probes once for a ring, or the two opposing pairs in opposite
    directions for a figure eight. Bound perimeter and area to reject scribbles,
    repeated loops and backtracking. The seam may be anywhere on the drawing.
    """
    if (type(path) is not list or not 7 <= len(path) <= 256
            or any(type(p) is not list or len(p) != 2 or any(
                type(n) is not int or not 0 <= n <= 1000 for n in p) for p in path)):
        raise ValueError("Invalid tide trace")
    xs, ys = zip(*path)
    x0, y0 = min(xs), min(ys)
    w, h = max(xs) - x0, max(ys) - y0
    span = max(w, h)
    if span < 220 or min(w, h) * 7 < span * 2:
        raise ValueError("Invalid tide trace")
    if 10000 * ((xs[-1] - xs[0])**2 + (ys[-1] - ys[0])**2) > (26 * span)**2:
        raise ValueError("Invalid tide trace")
    pts = [((x - x0) * 1000 // w, (y - y0) * 1000 // h) for x, y in path]
    length = area = 0
    for i, (x, y) in enumerate(pts):
        a, b = pts[i - 1]
        length += abs(x - a) + abs(y - b)
        area += a * y - b * x
    # Twice the signed area and the Manhattan perimeter of the closed path.
    if 3900 <= length <= 5500 and 1120000 <= abs(area) <= 1890000:
        direction = 1 if area > 0 else -1
        if all(_winding(pts, *p) == direction for p in
               [(500, 500), (230, 500), (770, 500), (500, 230), (500, 770)]):
            return "ring"
    if 5650 <= length <= 7950 and abs(area) <= 745000:
        for route in (pts, [(y, x) for x, y in pts]):
            left = _winding(route, 220, 500)
            if abs(left) != 1 or _winding(route, 780, 500) != -left:
                continue
            if (all(_winding(route, 220, y) == left and _winding(route, 780, y) == -left
                    for y in (335, 665)) and any(320 <= x <= 680 and 320 <= y <= 680 for x, y in route)):
                return "eight"
    # Keep both previous recognisers first. Three separate lobes wrap in
    # the same direction. Circular probes allow any seam and orientation.
    if 4500 <= length <= 7200 and 350000 <= abs(area) <= 900000:
        direction = 1 if area > 0 else -1
        hits = [_winding(pts, *p) * direction for p in PROBES]
        starts = [i for i, hit in enumerate(hits) if hit and not hits[i - 1]]
        if (all(v in (0, 1) for v in hits) and 5 <= sum(hits) <= 13 and len(starts) == 3
                and all(5 <= (start - starts[i - 1]) % 24 <= 11 for i, start in enumerate(starts))):
            return "trefoil"
    return _petals(pts, length, area)


def _petals(pts, length, area):
    """Recover sparse or rotated seals after all historic recipes have passed.

    Cross the two rings in alternation. Hysteresis prevents noise near a
    single circle from manufacturing a new lobe. Work on a closed path so
    the choice of seam cannot add a visit.
    """
    rings = []
    for x, y in pts:
        r2 = (x - 500) ** 2 + (y - 500) ** 2
        ring = -1 if r2 <= 235**2 else 1 if r2 >= 340**2 else 0
        if ring and (not rings or ring != rings[-1]):
            rings.append(ring)
    if rings and rings[0] == rings[-1]:
        rings.pop()
    lobes = len(rings) // 2
    eight = lobes == 2 and 4000 <= length <= 8500 and abs(area) <= 440000
    trefoil = lobes == 3 and 4500 <= length <= 7650 and 280000 <= abs(area) <= 920000
    if eight or trefoil:
        hits = [_winding(pts, *p) for p in PROBES]
        if _petal_arcs(hits, lobes, area):
            return "eight" if eight else "trefoil"
    raise ValueError("Invalid tide trace")


def _petal_arcs(hits, lobes, area):
    # A probe exactly on the start of a loop can move by one sector.
    # Measure centres in half sectors, rather than only the leading edge.
    total = sum(map(abs, hits))
    if any(abs(h) > 1 for h in hits):
        return False
    if lobes == 2:
        if not (6 <= total <= 20 and 1 in hits and -1 in hits):
            return False
        low, high = 18, 30
    else:
        if not (4 <= total <= 14 and all(area * h >= 0 for h in hits)):
            return False
        low, high = 7, 24
    centres = []
    for i, h in enumerate(hits):
        if not h or h == hits[i - 1]:
            continue
        width = 1
        while hits[(i + width) % 24] == h:
            width += 1
        if (lobes == 2 and width < 2) or (lobes == 3 and width > 6):
            return False
        centres.append(2 * i + width - 1)
    return len(centres) == lobes and all(
        low <= (c - centres[i - 1]) % 48 <= high for i, c in enumerate(centres))
