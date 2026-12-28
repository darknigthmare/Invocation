"""One reversible puzzle on the tide table. Only a confirmed result is paid."""

from dataclasses import asdict
from uuid import uuid4

import currents
from brewing import rewind_traits
from metamorphosis import (
    VERSION,
    KINDS,
    COST,
    PAIRS,
    FIELDS,
    count,
    require,
    predict,
    validate_birth,
    mascots,
)

PERIOD = 4


def rules():
    return dict(
        plates=currents.TABLES,
        limit=currents.LIMIT,
        version=VERSION,
        pairs=PAIRS,
        fields=FIELDS,
        cost=COST,
        period=PERIOD,
        mascots=sorted(mascots()),
    )


def blank():
    return dict(revision=0, trial=None, history=[], practice={})


def _require_revision(world, revision):
    data = world.nacre or blank()
    require(
        world.expedition is None and count(revision, 10**9 - 1) and revision == data["revision"],
        "Stale tide",
    )
    return data


def _save(world, data):
    data["revision"] += 1
    world.nacre = data


def _awake(world, uid, allowed):
    e = world.entities[uid]
    return (
        e.genome.family in allowed
        and not e.escaped
        and e.habitat is not None
        and world.power.get(e.habitat, True)
        and e.habitat not in world.breaches
        and not (world.mirror and uid == world.mirror["uid"])
    )


def _ready(world, uid, allowed):
    if not _awake(world, uid, allowed):
        return "shelter"
    e = world.entities[uid]
    if e.energy < 50 or e.stress >= 40:
        return "rest"
    return ""


def active(data):
    for i, r in enumerate(data["history"]):
        if r["plan"]["kind"] == "link" and r["tie"]["until"] is None:
            yield i, r


def _available(world, data, plan, allowed):
    ids = plan["members"]
    if not ids:
        return ""
    if any(world.entities[uid].genome.family not in allowed for uid in ids) or (
        plan["kind"] == "fuse" and plan["choice"] not in allowed
    ):
        return "hidden"
    if any(n != len(world.entities[uid].mutations) for uid, n in zip(ids, plan["edits"])):
        return "changed"
    for uid in ids:
        why = _ready(world, uid, allowed)
        if why:
            return why
    if plan["kind"] == "link" and any(
        set(ids) & set(r["plan"]["members"]) for _, r in active(data)
    ):
        return "linked"
    return ""


def _board(plan):
    return KINDS.index(plan["kind"]) * 8 + plan["course"]


def start(world, revision, kind, members, choice, course):
    data = _require_revision(world, revision)
    require(not data["trial"], "Tide table busy")
    require(kind in KINDS and type(members) is list and type(choice) is str and count(course, 7))
    require(len(members) <= 2 and all(type(k) is str and k in world.entities for k in members))
    plan = dict(
        kind=kind,
        members=list(members),
        edits=[len(world.entities[k].mutations) for k in members],
        choice=choice,
        course=course,
    )
    if members:
        predict(world, plan)
        require(not _available(world, data, plan, world.visible_families), "Still waters")
    else:
        require(choice == "practice")
    data["trial"] = dict(plan=plan, path=[])
    _save(world, data)
    return _board(plan)


def _resolve(world, data, trial):
    from world import Entity

    plan = trial["plan"]
    ids, kind = plan["members"], plan["kind"]
    table = currents.TABLES[_board(plan)]
    require(currents.replay(table, trial["path"]) == table["goal"], "Pearl gates closed")
    if not ids:
        index = str(_board(plan))
        if index not in data["practice"] or len(trial["path"]) < len(data["practice"][index]):
            data["practice"][index] = trial["path"]
        return []
    people, bodies, issue = predict(world, plan)
    fee = COST[kind]
    require(all(world.inventory.get(k, 0) >= n for k, n in fee.items()), "Pearl fee")
    children = [
        (str(uuid4()), Entity(g, anatomy=form, personality=mood, parents=list(ids), memory=[kind]))
        for g, form, mood in issue
    ]
    record = dict(
        plan=plan, cycle=world.cycles, path=trial["path"], children=[uid for uid, _ in children]
    )
    if kind == "borrow":
        # The ordinary mutation applies its own single charge and creates
        # the reversible trait change, including the age and previous value.
        field = plan["choice"]
        world.mutate(ids[0], field, bodies[1][field])
    else:
        for k, n in fee.items():
            world.inventory[k] -= n
        if kind == "link":
            record["tie"] = dict(hours=0, flow=0, pulses=0, until=None, last=None)
        else:
            for e in people:
                e.energy -= 20
                e.stress += 10
    for e in people:
        e.memory = (e.memory + [kind])[-32:]
    for uid, child in children:
        world.entities[uid] = child
    data["history"].append(record)
    text = {
        "fuse": "Une nouvelle colonie vient de la rencontre de deux formes.",
        "split": "Deux descendants de la même colonie ont pris des chemins différents.",
        "borrow": "La colonie a assimilé un trait de son voisin.",
        "link": "Deux cellules partagent un courant de nacre.",
    }
    world._record("nacre", "Chambre de nacre · " + text[kind], entity=ids[0], source=ids[-1])
    return list(record["children"])


def act(world, revision, move, value=None):
    data = _require_revision(world, revision)
    trial = data["trial"]
    result = None
    if move == "untie":
        require(not trial and count(value, len(data["history"]) - 1))
        record = data["history"][value]
        require(record["plan"]["kind"] == "link" and record["tie"]["until"] is None)
        record["tie"]["until"] = world.cycles
        world._record("nacre", "Le courant entre les deux cellules est coupé.")
    elif move == "cancel":
        require(trial is not None)
        data["trial"] = None
    else:
        require(trial is not None)
        plan = trial["plan"]
        require(not _available(world, data, plan, world.visible_families), "Still waters")
        path = trial["path"]
        if move == "surge":
            result = currents.replay(currents.TABLES[_board(plan)], path + [value])
            path.append(value)
        elif move == "undo":
            require(path, "Invalid surge")
            path.pop()
        elif move == "reset":
            require(path, "Invalid surge")
            path.clear()
        elif move == "finish":
            result = _resolve(world, data, trial)
            data["trial"] = None
        else:
            raise ValueError("Invalid surge")
    _save(world, data)
    return result


def pulse(world):
    if not world.nacre:
        return
    allowed = world.visible_families
    for _, record in active(world.nacre):
        ids = record["plan"]["members"]
        if not all(_awake(world, k, allowed) for k in ids):
            continue
        tie = record["tie"]
        tie["hours"] += 1
        if tie["hours"] % PERIOD:
            continue
        a, b = [world.entities[k] for k in ids]
        # Never draw from a tired neighbour or create charge from nothing.
        hi, lo = (a, b) if a.energy >= b.energy else (b, a)
        n = min(6, (hi.energy - lo.energy) // 2, max(0, hi.energy - 35))
        hi.energy -= n
        lo.energy += n
        for e in (a, b):
            e.stimulation = min(100, e.stimulation + 2)
            e.stress = max(0, e.stress - 3)
            e.memory = (e.memory + ["symbiosis"])[-32:]
        tie["pulses"] += 1
        tie["flow"] += n
        tie["last"] = dict(cycle=world.cycles, delta=n if lo is a else -n)
        if tie["pulses"] == 1:
            world._record(
                "nacre",
                "Symbiose · Première pulsation entre les deux cellules.",
                entity=ids[0],
                source=ids[1],
            )


def _preview(world, plan):
    people, bodies, issue = predict(world, plan, True)
    result = []
    if plan["kind"] == "borrow":
        field = plan["choice"]
        issue = [(people[0].genome, {**bodies[0], field: bodies[1][field]}, people[0].personality)]
    for genome, anatomy, mood in issue:
        result.append(
            dict(
                genome={**asdict(genome), "seed": str(genome.seed)},
                anatomy=anatomy,
                personality=mood,
            )
        )
    return result


def view(world):
    data = world.nacre or blank()
    allowed = world.visible_families

    def visible(uid):
        return world.entities[uid].genome.family in allowed

    best = [None] * len(currents.TABLES)
    for k, path in data["practice"].items():
        best[int(k)] = len(path)
    history = []
    for index, row in enumerate(data["history"]):
        ids = row["plan"]["members"]
        if all(map(visible, ids + row["children"])):
            key = _board(row["plan"])
            best[key] = min(best[key] or currents.LIMIT, len(row["path"]))
            summary = dict(
                index=index,
                plan=row["plan"],
                cycle=row["cycle"],
                children=row["children"],
                moves=len(row["path"]),
            )
            if "tie" in row:
                summary.update(tie=row["tie"], awake=all(_awake(world, k, allowed) for k in ids))
            history.append(summary)
    available = {k: _ready(world, k, allowed) for k in world.entities if visible(k)}
    paired = [k for _, r in active(data) for k in r["plan"]["members"] if visible(k)]
    state = dict(
        revision=data["revision"],
        history=history,
        available=available,
        paired=paired,
        trial=None,
        best=best,
    )
    trial = data["trial"]
    if trial:
        plan = trial["plan"]
        blocked = _available(world, data, plan, allowed)
        if blocked == "hidden":
            state["trial"] = dict(blocked=blocked)
        else:
            state["trial"] = dict(
                plan=plan,
                blocked=blocked,
                **currents.show(_board(plan), trial["path"]),
                preview=_preview(world, plan) if plan["members"] else [],
            )
    return state


def _validate_tie(tie, cycle, now):
    require(type(tie) is dict and tie.keys() == {"hours", "flow", "pulses", "until", "last"})
    require(tie["until"] is None or count(tie["until"], now) and cycle <= tie["until"])
    end = now if tie["until"] is None else tie["until"]
    require(count(tie["hours"], end - cycle))
    require(count(tie["pulses"]) and tie["hours"] // PERIOD == tie["pulses"])
    require(count(tie["flow"], 6 * tie["pulses"]))
    last = tie["last"]
    if not tie["pulses"]:
        require(last is None)
        return
    require(type(last) is dict and last.keys() == {"cycle", "delta"})
    require(
        count(last["cycle"], end)
        and cycle + PERIOD * tie["pulses"] <= last["cycle"] <= end - tie["hours"] % PERIOD
    )
    require(type(last["delta"]) is int and abs(last["delta"]) <= 6)
    require(0 <= tie["flow"] - abs(last["delta"]) <= 6 * (tie["pulses"] - 1))


def validate(world):
    data = world.nacre
    if world.egg is not None:
        require(world.egg.specimen.genome.version != VERSION)
    expected = {uid for uid, e in world.entities.items() if e.genome.version == VERSION}
    if not expected and data is None:
        return
    require(type(data) is dict and data.keys() == {"revision", "trial", "history", "practice"})
    require(count(data["revision"]) and data["revision"] and type(data["history"]) is list)
    assigned = set()
    last_use = {}
    debts = {}
    cycle = 0
    revisions = 0
    require(type(data["practice"]) is dict and len(data["practice"]) <= len(currents.TABLES))
    for k, path in data["practice"].items():
        require(type(k) is str and k in {str(n) for n in range(len(currents.TABLES))})
        table = currents.TABLES[int(k)]
        require(currents.replay(table, path) == table["goal"])
        revisions += len(path) + 2
    for r in data["history"]:
        require(type(r) is dict and type(r.get("plan")) is dict)
        p = r["plan"]
        fields = {"plan", "children", "cycle", "path"}
        if p.get("kind") == "link":
            fields.add("tie")
        require(r.keys() == fields and count(r["cycle"], world.cycles) and cycle <= r["cycle"])
        cycle = r["cycle"]
        validate_birth(world, p, r["children"], assigned)
        for k, offset in zip(p["members"], p["edits"]):
            e = world.entities[k]
            if e.genome.version == VERSION:
                require((e.echo_of or k) in assigned)
            require(offset >= debts.get(k, 0))
            debts[k] = offset + int(p["kind"] == "borrow" and k == p["members"][0])
            rewind_traits(e)
        if p["kind"] == "link":
            tie = r["tie"]
            _validate_tie(tie, cycle, world.cycles)
            for k in p["members"]:
                require(cycle >= last_use.get(k, 0))
                last_use[k] = world.cycles + 1 if tie["until"] is None else tie["until"]
            revisions += int(tie["until"] is not None)
        table = currents.TABLES[_board(p)]
        require(currents.replay(table, r["path"]) == table["goal"])
        revisions += len(r["path"]) + 2

    trial = data["trial"]
    if trial is not None:
        require(type(trial) is dict and trial.keys() == {"plan", "path"})
        p = trial["plan"]
        require(type(p) is dict)
        if p.get("members") == []:
            require(p.keys() == {"kind", "choice", "course", "members", "edits"})
            require(
                p["choice"] == "practice"
                and p["edits"] == []
                and p["kind"] in KINDS
                and count(p["course"], 7)
            )
        else:
            predict(world, p, True)
            require(all(offset >= debts.get(k, 0) for k, offset in zip(p["members"], p["edits"])))
        currents.replay(currents.TABLES[_board(p)], trial["path"])
        revisions += len(trial["path"]) + 1
    require(revisions <= data["revision"])

    echoes = set()
    for uid in expected:
        e = world.entities[uid]
        require(
            type(e.genome.version) is int and e.egg_seed is None and uid not in world.transmissions
        )
        if e.echo_of is None:
            require(uid in assigned)
            continue
        require(
            not e.parents
            and type(e.echo_of) is str
            and e.echo_of in assigned
            and e.echo_of not in echoes
        )
        source = world.entities[e.echo_of]
        require(source.genome == e.genome and source.personality == e.personality)
        born = rewind_traits(e)
        require(rewind_traits(source, born) == born)
        echoes.add(e.echo_of)
