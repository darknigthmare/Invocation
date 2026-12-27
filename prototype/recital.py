"""A signed carillon passage and the laurels it can grant to a resident."""

from dataclasses import asdict
from functools import cache
import json
from uuid import UUID, uuid4

from anatomy import resolve_extended
import carillon as bells
from carillon import check, index
from packs import ROOT, active_families
from power_profiles import STUDIES, profile, schools, spellbook
from simulation import Genome


ENERGY, REST = 15, 5


@cache
def rigs():
    return {
        r["id"]: r["rig"]
        for r in json.loads((ROOT / "creatures/rig_profiles.json").read_text("utf-8"))
    }


@cache
def rules():
    return {
        **bells.book(),
        "energy": ENERGY,
        "rest": REST,
        "schoolsById": {
            family: spellbook()[group]["active"][0].split("-")[1]
            for family, group in schools().items()
        },
        "studies": [[int(k[-1]) for k in profile("INF-3", n)] for n in STUDIES],
        "seeds": STUDIES,
        "anatomy": {
            rig: [resolve_extended(Genome("projection", rig, n, 1.0)) for n in STUDIES]
            for rig in sorted(set(rigs().values()))
        },
    }


def blocked(world, uid):
    e = world.entities[uid]
    if (
        world.expedition is not None
        or not world._can_offer(e)
        or e.habitat in world.breaches
        or (world.mirror and uid == world.mirror["uid"])
        or e.behavior == "departed"
    ):
        return "Closed carillon"
    if e.cooldown or e.energy < ENERGY or e.satiety < 20 or e.stress >= 60:
        return "Tired ringer"
    return None


def medals(world, uid):
    return [entry["stage"] for entry in world.laurels.get(uid, [])]


def active(world, family):
    return family in active_families(tuple(world.active_packs))


def configure(world, uid, family, study, stage, live):
    check(type(live) is bool and index(stage, len(bells.SCORES)))
    if uid is not None:
        check(type(uid) is str and uid in world.entities and family is None and study is None)
        genome = world.entities[uid].genome
    else:
        check(not live and type(family) is str and family in rigs() and index(study, len(STUDIES)))
        genome = Genome(family, rigs()[family], STUDIES[study], 1.0)
    powers = tuple(profile(genome.family, genome.seed))
    check(len(powers) == 3)
    return genome, powers


def cast(world, run):
    return configure(world, *(run[k] for k in ("uid", "family", "study", "stage", "live")))


def ready(world, uid, family, stage, live):
    check(active(world, family), "Unavailable archetype")
    if live:
        check(stage not in medals(world, uid), "Laurel earned")
        problem = blocked(world, uid)
        check(not problem, problem)


def open_score(world, uid, family, study, stage, live):
    check(world.recital is None, "Occupied carillon")
    genome, _ = configure(world, uid, family, study, stage, live)
    ready(world, uid, genome.family, stage, live)
    key = str(uuid4())
    world.recital = {
        "uid": uid,
        "family": family,
        "study": study,
        "stage": stage,
        "key": key,
        "live": live,
        "moves": [],
    }
    return key


def act(world, key, turn, move):
    run = world.recital
    check(
        run and key == run["key"] and type(turn) is int and turn == len(run["moves"]),
        "Stale recital",
    )
    if move == "close":
        world.recital = None
        return
    check(index(move, 9) and turn < bells.LENGTH)
    genome, powers = cast(world, run)
    uid, stage, live = run["uid"], run["stage"], run["live"]
    ready(world, uid, genome.family, stage, live)
    line = [*run["moves"], move]
    p = bells.replay(stage, genome.seed % 6, powers, tuple(line))
    run["moves"] = line
    if live and p.won:
        e = world.entities[uid]
        e.energy -= ENERGY
        e.cooldown = REST
        e.stimulation = min(100, e.stimulation + 8)
        e.stress = max(0, e.stress - 6)
        e.trust = min(100, e.trust + 1)
        record = {"stage": stage, "cycle": world.cycles, "moves": line.copy()}
        world.laurels.setdefault(uid, []).append(record)
        name = bells.SCORES[stage][0]
        world._record(
            "recital", f"Carillon · {name}. Les trois cloches brillent ensemble.", entity=uid
        )
    return p.won


def view(world):
    run = world.recital
    genome, powers = cast(world, run)
    if not active(world, genome.family):
        return {"key": run["key"], "moves": run["moves"], "hidden": True}
    data = bells.panel(run["stage"], genome.seed, powers, run["moves"])
    if run["live"] and data["options"]:
        data["blocked"] = blocked(world, run["uid"])
    if run["uid"] is None:
        data["model"] = {
            "genome": {**asdict(genome), "seed": str(genome.seed)},
            "anatomy": resolve_extended(genome),
        }
    return {**run, **data}


def valid_moves(moves):
    return type(moves) is list and len(moves) <= bells.LENGTH and all(index(m, 9) for m in moves)


def validate(world):
    check(type(world.laurels) is dict)
    for uid, entries in world.laurels.items():
        check(
            uid in world.entities
            and type(entries) is list
            and 0 < len(entries) <= len(bells.SCORES)
        )
        genome = world.entities[uid].genome
        powers = tuple(profile(genome.family, genome.seed))
        check(len(powers) == 3)
        seen = set()
        last = -REST
        for line in entries:
            check(type(line) is dict and line.keys() == {"stage", "cycle", "moves"})
            stage, cycle = line["stage"], line["cycle"]
            check(index(stage, len(bells.SCORES)) and stage not in seen)
            check(type(cycle) is int and last + REST <= cycle <= world.cycles)
            check(valid_moves(line["moves"]))
            check(bells.replay(stage, genome.seed % 6, powers, tuple(line["moves"])).won)
            seen.add(stage)
            last = cycle
        check(world.entities[uid].cooldown >= last + REST - world.cycles)

    run = world.recital
    if run is None:
        return
    keys = {"key", "stage", "live", "uid", "family", "study", "moves"}
    check(type(run) is dict and run.keys() == keys)
    key = run["key"]
    check(type(key) is str and key == str(UUID(key, version=4)))
    genome, powers = cast(world, run)
    check(valid_moves(run["moves"]))
    p = bells.replay(run["stage"], genome.seed % 6, powers, tuple(run["moves"]))
    if run["live"]:
        found = [
            line for line in world.laurels.get(run["uid"], []) if line["stage"] == run["stage"]
        ]
        check((p.won and found and found[0]["moves"] == run["moves"]) or (not p.won and not found))
