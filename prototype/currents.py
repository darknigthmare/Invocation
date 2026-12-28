"""Two beads on a seven by seven tide table. A surge ends on contact."""

from collections import deque
from functools import lru_cache

N = 7
ARROWS = ((0, -1), (1, 0), (0, 1), (-1, 0))
LIMIT = 96


def decode(rows):
    field = "".join(rows)

    def pair(a, b, common):
        if common in field:
            return [field.index(common)] * 2
        return [field.index(a), field.index(b)]

    return dict(
        start=pair("a", "b", "*"),
        goal=pair("x", "y", "o"),
        rocks=[n for n, c in enumerate(field) if c == "#"],
    )


def push(table, pos, action):
    """Only the corresponding gate catches a bead. The other bead is solid."""
    if type(action) is not int or not 0 <= action < 8 or list(pos) == table["goal"]:
        return None
    j, d = divmod(action, 4)
    goal = table["goal"][j]
    dx, dy = ARROWS[d]
    x, y = pos[j] % N, pos[j] // N
    nxt = list(pos)
    while True:
        x += dx
        y += dy
        k = y * N + x
        if not (0 <= x < N and 0 <= y < N) or k in table["rocks"]:
            break
        if k == pos[1 - j] and not (k == goal == table["goal"][1 - j]):
            break
        nxt[j] = k
        if k == goal:
            break
    return nxt if nxt[j] != pos[j] else None


def shortest(table, pos):
    """A hint always describes the current board. Undo is free at a dead end."""
    seen = {tuple(pos)}
    queue = deque([(pos, [])])
    while queue:
        p, route = queue.popleft()
        if p == table["goal"]:
            return route
        for direction in range(8):
            nxt = push(table, p, direction)
            if nxt and tuple(nxt) not in seen:
                queue.append((nxt, route + [direction]))
                seen.add(tuple(nxt))
    return None


def replay(table, path):
    if type(path) is not list or len(path) > LIMIT:
        raise ValueError("Invalid surge")
    pos = table["start"]
    for n in path:
        pos = push(table, pos, n)
        if pos is None:
            raise ValueError("Invalid surge")
    return pos


# Amber and blue start at a and b. The gates are x and y. Asterisks
# denote a common source, circles a common sink. Each series starts
# with a three-surge introduction and ends at ten surges.
PLATES = (
    ["..##...", "...##..", "..#....", "b..o...", ".a..#..", ".#.....", "......."],
    [".#.#.#.", "...#...", ".....b.", ".#.o...", ".......", "......#", "#.#a..."],
    ["#a#..#.", ".......", "#...#..", "...o#..", "..#...#", "..#....", "...b..."],
    ["b....#.", ".......", "...#.a.", "...o...", "...##..", "..###..", ".##...#"],
    [".#.....", ".......", "...#.a.", "...o...", "#......", "..#...#", "..#.#.b"],
    ["..a....", "..#..b.", "....#..", "..#o#..", "....#..", "....##.", "......#"],
    ["....#.#", ".......", "..##...", "...o...", ".....b#", "#..#.#.", ".#....a"],
    [".#.#.#.", "#.##...", ".......", "...o...", "....#..", ".#b...#", ".#....a"],
    ["......y", "##..#..", "..#....", "..#*...", "..#....", ".#.....", "...x..."],
    ["y.x....", "......#", ".......", "#..*...", "....##.", ".#..#.#", ".....#."],
    [".#..y.#", "..#..##", "...#...", "...*...", ".......", "##.....", "....x#."],
    [".....#.", "y......", "..#..##", "...*...", "......#", "...##.#", ".#.#x.."],
    [".....#.", ".#.....", ".#....#", "...*##.", ".......", ".yx....", "..#...."],
    [".......", ".#..y..", ".#..#..", "...*.##", ".#.....", "....x..", "..#...#"],
    [".......", "#..#.#.", "#.#.#..", "...*...", ".......", "#x.#...", ".y..#.."],
    [".......", "...#..#", ".....#.", "#..*...", "x.#..#.", "y..#...", "#...##."],
    [".##....", "#...a..", "....b..", ".....#.", "..x....", "...#y..", "#.#...."],
    ["...#...", ".......", "..#..a.", "##x....", "...y.#.", "..##...", ".b.#..."],
    [".#.....", ".......", "#.#b##.", "a#.....", "...#.#.", "...#...", "....x.y"],
    ["....#a.", "......#", "..y...#", "#...b..", "..#x...", ".##..#.", "....##."],
    ["...b#..", "#.#....", "......#", "a......", ".#....y", ".#..x..", "...#..."],
    [".......", "..b.##.", "..a....", ".#..#..", ".#.#x..", "....y..", "#...#.."],
    ["..ba...", "......#", "..##..y", "...#...", ".....#x", "...#...", "..###.."],
    ["..#.a..", ".##....", ".#.....", "#.y....", ".#x#...", "#.#b...", "...#..."],
    [".##....", "....a..", "#.....#", ".....#.", ".#.#...", ".y...b.", ".x....."],
    [".....#.", "..#.#..", "..x...a", ".......", "...y.#.", "..#....", ".#..b##"],
    ["..#..#.", "..#....", "..#...b", ".#.#...", "a#.....", ".......", "##...xy"],
    [".......", ".a.....", "##..##.", "...#.y.", "....x..", ".#.#..b", "#...##."],
    ["..x...b", "..y...a", ".......", "....#..", "..##..#", ".#....#", ".....#."],
    ["..#....", "##...#.", "#......", "....a..", ".....#.", ".y.x#..", "....#.b"],
    ["...#...", ".#.#ab.", ".x.....", ".....##", "#y....#", ".#.#...", "......."],
    ["a#...#.", ".....b.", "..#....", "......#", "..#...y", "####x..", "......#"],
)

TABLES = tuple(decode(rows) for rows in PLATES)


@lru_cache(maxsize=2048)
def service(index, position):
    result = shortest(TABLES[index], list(position))
    return None if result is None else tuple(result)


def show(index, path):
    table = TABLES[index]
    pos = replay(table, path)
    hint = service(index, tuple(pos))
    return dict(
        **table,
        pos=pos,
        index=index,
        hint=hint[0] if hint and len(hint) + len(path) <= LIMIT else None,
        moves=len(path),
        min=len(service(index, tuple(table["start"]))),
        left=None if hint is None else len(hint),
        ready=pos == table["goal"],
        full=len(path) == LIMIT,
    )
