"""One portable save with a pending ceremony, a score, two retorts and two parents."""

import server  # registers the prototype directory on the test host
from test_rose import trace


def leaving(send, source):
    send("new")
    ids = []
    for i, (family, n) in enumerate([("REP-110", 12), ("INS-103", 3)]):
        u = send("summon", archetype=family, seed=n, ingredients={"MIN-001": 1})
        room = "Aile " + str(i)
        send("build_habitat", name=room, rig="flying")
        send("transfer", uid=u, habitat=room)
        ids.append(u)
    state = source.evaluate("game.state")
    first, second = ids
    a, b = [state["entities"][u] for u in ids]
    traits = [
        k
        for k in (*server.MODULES["flying"], *server.loom.EXTRA)
        if k in a["anatomy"] and k in b["anatomy"] and a["anatomy"][k] != b["anatomy"][k]
    ]
    assert len(traits) >= 2
    weft = dict(
        first=first,
        second=second,
        seed="311",
        root=second,
        choices={k: ids[i % 2] for i, k in enumerate(traits)},
        cuts={first: 0, second: 0},
    )
    rev = 0

    def step(key, move, amount=None, part=None):
        nonlocal rev
        send("retort", recipe=key, revision=rev, move=move, part=part, amount=amount)
        rev += 1

    mix, fork = "morphogenic_gel", "spectral_essence"
    send("handle_flask", move="take", liquid="LIQ-001")
    send("handle_flask", move="pour", ml=41)
    send("handle_flask", move="drop")
    send("handle_flask", move="pick")
    step(mix, "siphon")
    step(mix, "pour", 59, 0)
    step(mix, "pour", 100, 1)
    step(mix, "stir", 253)
    step(fork, "load")
    for j in (0, 1):
        step(fork, "pour", 100, j)
    for j, d in enumerate((5, 2, -1)):
        step(fork, "tune", d, j)
    step(fork, "draw", 26)
    plan = trace()
    plan["bowls"][-1] = ["MIN-002", 1]
    token = send("rose_arm", plan=plan)
    send("rose_step", token=token, position=0, move="cool")
    score = send("chime_begin", family="INF-3", study=0, stage=0, live=False)
    send("chime_step", key=score, turn=0, move=4)
    return dict(
        place="hall",
        uid=first,
        time=123456,
        weft=weft,
        rosette=dict(plan=plan, tool="bind", slot=5, snap=True, stroke=[]),
    )


def arriving(other, resumed, meta):
    def send(action, **args):
        return other.evaluate("([key,args])=>game.act(key,args)", [action, args])

    check = resumed["workbench"]
    assert check["active"]["mixer"]["gear"] == [253]
    assert check["active"]["resonator"]["out"] == 26
    assert resumed["vials"] == {"LIQ-001": 97, "LIQ-002": 26}
    assert resumed["spills"] == {"LIQ-001": 3}
    steps = [
        ("spectral_essence", "draw", 74),
        ("morphogenic_gel", "stir", 107),
        ("morphogenic_gel", "stir", -360),
        ("morphogenic_gel", "draw", 100),
    ]
    for i, (recipe, move, n) in enumerate(steps):
        send("retort", recipe=recipe, revision=check["revision"] + i, move=move, amount=n)
    token = resumed["rose"]["token"]
    send("rose_step", token=token, position=1, move="flare")
    born = send("rose_step", token=token, position=2, move="finish")
    child = send("weave", **meta["weft"])
    score = resumed["recital"]["key"]
    for i, move in enumerate((6, 0, 2, 3, 0), 1):
        send("chime_step", key=score, turn=i, move=move)
    final = other.evaluate("game.state")
    assert len(final["recital"]["moves"]) == 6
    assert born in final["figures"] and child in final["transmissions"]
    assert final["workbench"]["products"] == {"morphogenic_gel": 1, "spectral_essence": 1}
    assert final["vials"] == {"LIQ-001": 97, "LIQ-002": 0}
    assert final["inventory"]["LIQ-002"] == resumed["inventory"]["LIQ-002"] + 1
    assert final["inventory"]["LIQ-003"] == resumed["inventory"]["LIQ-003"] + 1 - server.loom.GEL
    assert not final["workbench"]["active"]
    print("Siphon, spectral charge, ritual, lineage and carillon resumed after handoff")
