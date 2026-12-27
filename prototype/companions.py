"""The confluence. Remember how each resident received the other."""
from packs import active_families


REST = 4
SIGNS = ("bow", "space")
WALKERS = ("biped", "quadruped")


def require(ok, message="Invalid encounter"):
    if not ok:
        raise ValueError(message)


def open_path(world, uid, families):
    e = world.entities[uid]
    return (e.genome.rig in WALKERS and e.genome.family in families
            and world._can_offer(e) and e.habitat not in world.breaches
            and (not world.mirror or world.mirror["uid"] != uid)
            and not e.escaped and e.behavior != "departed")


def preference(entity, welcomed):
    """Allow a new greeting after gaining the confidence of a wary resident."""
    if entity.energy < 30 or entity.stress >= 35 or entity.satiety < 20:
        return "space"
    cautious = entity.personality in ("territorial", "solitary")
    return "space" if cautious and welcomed < 2 else "bow"


def paths(world):
    families = active_families(tuple(world.enabled_packs))
    rest = {}
    for pair in world.companions.values():
        for uid in pair["members"]:
            rest[uid] = max(rest.get(uid, 0), pair["last"] + REST - world.cycles)
    return {uid: {"rest": rest.get(uid, 0), "first": preference(e, 0), "familiar": preference(e, 2)}
            for uid, e in world.entities.items() if open_path(world, uid, families)}


def meet(world, members, gestures, cycle):
    require(type(members) is list and len(members) == 2 and
            all(type(uid) is str for uid in members) and members[0] != members[1])
    require(type(gestures) is list and len(gestures) == 2 and all(g in SIGNS for g in gestures))
    require(type(cycle) is int and world.cycles == cycle, "Old encounter")
    free = paths(world)
    require(world.expedition is None and all(uid in free for uid in members), "Closed path")
    require(not any(free[uid]["rest"] for uid in members), "Resting companions")
    a, b = sorted(members)
    key = a + "/" + b
    pair = world.companions.setdefault(key, {
        "members": [a, b], "visits": 0, "welcomed": [0, 0],
    })
    accepted = []
    for uid, gesture in zip(members, gestures):
        i = pair["members"].index(uid)
        e = world.entities[uid]
        answer = gesture == preference(e, pair["welcomed"][i])
        accepted.append(answer)
        if answer:
            pair["welcomed"][i] += 1
            e.trust = min(100, e.trust + 1)
            e.stimulation = min(100, e.stimulation + 5)
    pair["visits"] += 1
    pair["last"] = cycle
    pair["answers"] = accepted.copy() if a == members[0] else accepted[::-1]
    result = ("Chacun reprend sa route.", "Un résident répond au salut.",
              "Les deux résidents se répondent.")[sum(accepted)]
    world._record("confluence", "Confluence · " + result, members=pair["members"].copy())
    return accepted


def validate(world):
    require(type(world.companions) is dict)
    visits = {}
    for key, record in world.companions.items():
        require(type(record) is dict and record.keys() == {"members", "visits", "last", "welcomed", "answers"})
        ids = record["members"]
        require(type(ids) is list and len(ids) == 2 and all(type(u) is str and u in world.entities for u in ids))
        require(ids[0] < ids[1] and key == "/".join(ids))
        count, when = record["visits"], record["last"]
        require(type(when) is int and 0 <= when <= world.cycles)
        require(type(count) is int and 1 <= count <= when // REST + 1)
        totals, reply = record["welcomed"], record["answers"]
        require(type(totals) is list and type(reply) is list and len(totals) == len(reply) == 2)
        for uid, yes, value in zip(ids, reply, totals):
            require(world.entities[uid].genome.rig in WALKERS)
            require(type(yes) is bool and type(value) is int and int(yes) <= value <= count-1+int(yes))
            visits.setdefault(uid, []).append((when, count))
    for dates in visits.values():
        previous = -REST
        total = 0
        for when, count in sorted(dates):
            total += count
            require(when - previous >= REST and total <= when // REST + 1)
            previous = when
