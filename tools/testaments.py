"""Play all forty letters against paid game mechanics, reimporting between chapters."""

from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "prototype"), str(ROOT)]
from anatomy import resolve_extended
from astral import ASTRAL
import chapters
import companions
from knotwork import RIGS
import mirror
from portable import import_world
import recital
import retort
from simulation import Genome
from test_rose import trace, finish
from tide_trace import sample
from tools.carillon import search
from web import server


def hours(w, n):
    for _ in range(n):
        w.tick()


def call(w, family, room=None):
    uid = w.summon(server.G, {"MIN-001": 1}, 42, experimental=True, archetype=family)
    if room:
        w.transfer(uid, room)
    return uid


def cast(w, rig):
    family = next(f for f, r in recital.rigs().items() if r == rig and f in w.visible_families)
    genome = Genome(family, rig, 2**64 - 1, 1, chapters.VERSION)
    return chapters.imprint(
        w,
        dict(
            family=family,
            seed=str(genome.seed),
            number=len(chapters.models(w)),
            temper="curious",
            anatomy=resolve_extended(genome),
        ),
    )


def extract(w, key):
    def turn(op, amount=None, part=None):
        retort.turn(w, key, (w.workbench or {}).get("revision", 0), op, part, amount)

    pattern = retort.patterns()[key]
    turn("load")
    for i in range(len(pattern["inputs"])):
        turn("pour", 100, i)
    for n in pattern["target"]:
        if key == "morphogenic_gel":
            turn("stir", n)
        else:
            turn("pump", n)
            turn("release")
    turn("draw", 100)


def advance(w, task):
    residents = {e.habitat: uid for uid, e in w.entities.items() if e.habitat}
    first = residents.get("physical") or residents.get("spectral")
    if task == "model":
        w.transfer(cast(w, "biped"), "physical")
    elif task == "gallery":
        for rig in RIGS:
            if rig != "biped":
                cast(w, rig)
    elif task == "seal":
        uid = finish(w, trace(RIGS.index("biped"), "INF-3"))
        w.transfer(uid, "physical")
    elif task == "feeding":
        w.interact(first, "feed")
    elif task == "raising":
        if len(residents) == 1:
            call(w, "SPE-1", "spectral")
        hours(w, 10)
    elif task == "contracts":
        w.install("physical", "feeder")
        w.sow(0, "moon")
        hours(w, 8)
        w.reap(0)
        advance(w, "journey")
        for contract in w.contracts():
            if contract["progress"] == contract["target"]:
                w.claim(contract["id"])
    elif task == "garden":
        for i, crop in enumerate(server.CROPS):
            w.sow(i, crop)
        hours(w, max(p["ready_at"] for p in w.plots if p) - w.cycles)
        for i in range(len(server.CROPS)):
            w.reap(i)
    elif task == "wings":
        w.wing_walk("store")
        w.wing_seed()
        w.wing_walk("dome")
        w.wing_plant()
        hours(w, 3)
        w.wing_harvest()
    elif task == "dream":
        w.dream_weave(0, "moon", 42)
        for p in (0, 0, 2, 1):
            w.dream_turn(p)
            w.tick()
        w.dream_hatch(0)
    elif task == "tide":
        w.tide_cast(50, 0, sample("ring"), 0)
    elif task == "dragon":
        w.distill("LIQ-001", 60, ASTRAL["points"], 42)
    elif task in ("ward", "repel"):
        while w.sealed < chapters.TASKS[task][1]:
            if not w.breaches:
                hours(w, chapters.report(w)["next"])
            cell = next(iter(w.breaches))
            w.isolate_breach(cell)
            for value in w.breaches[cell]["target"]:
                w.press_symbol(cell, value)
    elif task == "auto":
        w.install("physical", "feeder")
        w.set_threshold("physical", "feeder", 50)
        for _ in range(32):
            w.tick()
            if w.devices["physical"]["feeder"]["uses"]:
                break
    elif task == "mirror":
        w.build_habitat("Antichambre", "biped", paid=True)
        w.mirror_open(first, "Antichambre")
        for probe in ("prism", "pulse"):
            w.mirror_probe(probe)
        w.mirror_choose(mirror.evidence(w.entities[first].genome.seed)[0])
        for _ in range(mirror.MIRROR["steps"]):
            w.mirror_advance()
    elif task == "greet":
        paths = companions.paths(w)
        companions.meet(w, list(paths), [p["first"] for p in paths.values()], w.cycles)
    elif task == "lab":
        for key in ("morphogenic_gel", "infernal_ash"):
            extract(w, key)
    elif task == "mutation":
        first = first or call(w, "INF-3", "physical")
        before = w.entities[first].anatomy["eyes"]
        w.mutate(first, "eyes", 2 if before != 2 else 4)
    elif task == "loom":
        w.build_habitat("Réplique", "biped", paid=True)
        second = call(w, "INF-3", "Réplique")
        a, b = [w.entities[k].anatomy for k in (first, second)]
        w.weave(
            first,
            second,
            42,
            first,
            {k: second for k in a if b[k] != a[k]},
            {k: len(w.entities[k].mutations) for k in (first, second)},
        )
    elif task == "echo":
        if not w.crypt:
            w.attune(first)
        for i, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(i, 1)
        uid = w.restore_echo()
        if not residents:
            w.transfer(uid, "spectral")
    elif task == "bond":
        for i in range(3):
            w.offer(first, w.bond_status(first)["request"], i)
    elif task == "delivery":
        w.order("MIN-001", 1)
        order = w.orders[-1]
        hours(w, order["arrival"] - w.cycles)
        w.open_order(order["id"])
        w.store_order(order["id"])
    elif task in ("journey", "atlas"):
        for theme in server.REALMS:
            if not w.expeditions[theme]:
                w.depart(theme)
                for i in range(3):
                    w.collect(i)
                w.return_home()
                if task == "journey":
                    break
    elif task == "hatch":
        w.incubate("INF-3", 42)
        hours(w, 15)
        w.transfer(w.hatch(), "physical")
    elif task in ("forms", "families"):
        known = {e.genome.family for e in w.entities.values()}
        shapes = {e.genome.rig for e in w.entities.values()}
        for family in sorted(w.visible_families - known):
            rig = recital.rigs()[family]
            if task == "forms" and rig in shapes:
                continue
            call(w, family)
            shapes.add(rig)
            if chapters.measures(w)[task] >= chapters.TASKS[task][1]:
                break
    elif task == "school":
        token = recital.open_score(w, first, None, None, 0, True)
        genome, gifts = recital.cast(w, w.recital)
        for i, move in enumerate(search(0, genome.seed % 6, gifts)):
            recital.act(w, token, i, move)
    else:
        raise AssertionError(task)


def play(mode, catalog):
    world = server.start_game({"args": dict(scenario="journey", mode=mode)})
    name, _, _, steps, _ = chapters.STORIES[mode]
    for i, (task, _) in enumerate(steps):
        advance(world, task)
        world = import_world(world.dump(), catalog)
        credits = world.credits
        assert chapters.measures(world)[task] >= chapters.TASKS[task][1], (
            mode,
            task,
            chapters.measures(world)[task],
        )
        chapters.claim(world, i)
        assert world.credits == credits + chapters.REWARDS[i]
        raw = world.dump()
        world = import_world(raw, catalog)
        assert world.dump() == raw
        try:
            chapters.claim(world, i)
        except ValueError:
            assert world.dump() == raw
        else:
            raise AssertionError("Reward duplication")
    return dict(
        name=name,
        stamps=world.journey["stamps"],
        residents=len(world.entities),
        credits=world.credits,
        seals=world.sealed,
    )


if __name__ == "__main__":
    catalog = server.catalog()
    print(json.dumps({mode: play(mode, catalog) for mode in chapters.STORIES}, ensure_ascii=False))
