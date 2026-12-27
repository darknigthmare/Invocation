"""Independent, synthetic stroke shapes. Never counted as player observations."""
from math import cos, sin, tau
from random import Random


def trials(n=400):
    """Free orientation, non-uniform speeds and unequal, individually joined petals."""
    rng = Random(97731)
    for motif in ("ring", "eight", "trefoil", "four", "open", "repeated"):
        for i in range(n):
            angle = rng.uniform(-tau/2, tau/2)
            aspect = rng.uniform(.72, 1)
            offset = rng.uniform(-53, 53), rng.uniform(-53, 53)
            radius = rng.uniform(278, 412)
            wobble = rng.uniform(0, .093)
            path = []

            def put(x, y):
                def to_grid(value, shift):
                    return max(0, min(1000, round(500 + shift + radius*value + rng.gauss(0, 3.2))))
                path.append([to_grid(x*cos(angle) - y*sin(angle), offset[0]),
                             to_grid(aspect * (x*sin(angle) + y*cos(angle)), offset[1])])

            if motif in ("ring", "eight", "open", "repeated"):
                count = rng.randint(18, 83)
                for j in range(count):
                    t = tau*(j + rng.uniform(-.25, .25))/count
                    if motif == "eight":
                        put(sin(t)*(1+wobble*cos(t)), .62*sin(2*t)*(1+wobble*sin(t)))
                    else:
                        r = 1+wobble*sin(3*t) + .043*cos(5*t)
                        put(cos(t)*r, sin(t)*r)
            else:
                petals = 3 if motif == "trefoil" else 4
                for lobe in range(petals):
                    axis = tau*lobe/petals + rng.uniform(-.07, .07)
                    count = rng.randint(7, 27)
                    half = rng.uniform(.423, .52)
                    width = rng.uniform(.128, .215)
                    for j in range(count):
                        t = tau * (j + rng.uniform(-.16, .16))/count
                        x, y = half*(1-cos(t)), width*sin(t)*(1-wobble*cos(2*t))
                        put(x*cos(axis)-y*sin(axis), x*sin(axis)+y*cos(axis))
            seam = rng.randrange(len(path))
            path = path[seam:] + path[:seam]
            if i % 2:
                path.reverse()
            if motif == "open":
                path = path[:len(path)//2]
            else:
                if motif == "repeated":
                    path = path*2
                path = path + [path[0].copy()]
            yield motif if motif in ("ring", "eight", "trefoil") else None, path


def gestures():
    """Deterministic variations in sampling, start, handedness and wobble."""
    from tide_trace import sample
    rng = Random(998)

    def jitter(value):
        return max(0, min(1000, int(value + rng.uniform(-13, 13))))

    for motif in ("ring", "eight", "trefoil"):
        for i in range(1500):
            points = sample(motif)[::rng.choice([1, 2, 4, 8])][:-1]
            seam = rng.randrange(len(points))
            points = points[seam:] + points[:seam+1]
            if i % 2:
                points.reverse()
            if i % 3 == 0:
                points = [[y, x] for x, y in points]
            dx, dy = rng.randint(0, 40), rng.randint(0, 120)
            scale, skew = rng.uniform(.41, .89), rng.uniform(-.13, .13)
            yield motif, [[jitter(x + dx + skew * (y - 500)), jitter(y * scale + dy)]
                          for x, y in points]
    for _ in range(2000):
        yield None, [[rng.randint(0, 1000), rng.randint(0, 1000)] for _ in range(rng.randint(0, 97))]
