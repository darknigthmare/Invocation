"""Game starts, permanent evidence, authority and scheduled incidents."""

import json
from itertools import product
import unittest

from anatomy import resolve_extended
import chapters
from cli import new_world
from packs import PRESETS
from recital import rigs
from simulation import Genome
from world import World


def start(mode, **kw):
    w = new_world()
    w.scenario = "journey"
    w.inventory = {"MIN-001": 5, "MIN-002": 3, "LIQ-003": 5}
    chapters.begin(w, mode, **kw)
    return w


def design(w, family):
    seed = 2**64 - 1
    g = Genome(family, rigs()[family], seed, 1, chapters.VERSION)
    return dict(
        seed=str(seed),
        family=family,
        anatomy=resolve_extended(g),
        temper="solitary",
        number=len(chapters.models(w)),
    )


class Wills(unittest.TestCase):
    def test_story_table_and_all_custom_rules(self):
        book = chapters.library()
        self.assertEqual(len(book["modes"]), 11)
        self.assertEqual(len(book["stories"]), 10)
        self.assertEqual(
            len(book["tasks"]),
            len(set(t for row in book["stories"].values() for t in row["tasks"])),
        )
        for key in book["stories"]:
            w = start(key)
            self.assertEqual(w.dump(), World.load(w.dump()).dump())
            self.assertEqual(chapters.report(w)["letters"], [])
            self.assertEqual(len(book["stories"][key]["tasks"]), 4)
        stories = set(chapters.STORIES) - {"creative", "sandbox"}
        kits = set(chapters.KITS) - {"free"}
        trials = 0
        for o, k, p, s in product(chapters.ORIGINS, kits, chapters.PERIODS, stories):
            custom = dict(origin=o, kit=k, period=p, story=s)
            w = start("custom", custom=custom)
            restored = World.load(w.dump())
            self.assertEqual(restored.journey, dict(**custom, mode="custom", stamps=[]))
            self.assertEqual(w.credits, chapters.KITS[k][1] - book["origins"][o]["cost"])
            self.assertEqual(len(w.entities), len(book["origins"][o]["residents"]))
            self.assertEqual(chapters.report(w)["next"], p or None)
            trials += 1
        self.assertEqual(trials, 360)
        for key in PRESETS:
            w = start("revival", collection=key)
            self.assertTrue(w.plates[w.crypt["source"]]["departed"] == 0)
            self.assertEqual(w.inventory["MIN-001"], 4)

    def test_custom_constructor_is_strict(self):
        valid = dict(origin="memory", kit="lean", period=12, story="collector")
        for spec in (
            None,
            {},
            "sky",
            {**valid, "stock": 1000},
            {**valid, "origin": None},
            {**valid, "kit": "free"},
            {**valid, "story": "creative"},
            {**valid, "story": "sandbox"},
            {**valid, "period": False},
            {**valid, "period": 6.0},
            {**valid, "period": 24},
        ):
            self.assertRaises(ValueError, start, "custom", custom=spec)
        self.assertRaises(ValueError, start, "collector", custom=valid)
        self.assertRaises(ValueError, start, "collector", collection="adventure")

    def test_hours_across_loads_quiet_hidden_cells_and_patrol(self):
        w = start("nightmare")
        self.assertEqual(w.credits, 150)
        for _ in range(5):
            w.tick()
        self.assertEqual(chapters.report(w)["next"], 1)
        w = World.load(w.dump())
        w.tick()
        self.assertEqual(w.breaches[chapters.BRAZIER]["started"], 6)
        self.assertEqual(chapters.report(w)["next"], 6)
        for _ in range(6):
            w.tick()
        self.assertEqual(len(w.breaches), 3)
        self.assertEqual(w.incidents[-1]["type"], "quiet")
        w = start("custom", custom=dict(origin="well", kit="rich", period=6, story="collector"))
        w.mask_family("COS-1", True)
        for _ in range(6):
            w.tick()
        self.assertEqual(w.breaches, {})
        w.mask_family("COS-1", False)
        w.depart("inferno")
        for _ in range(6):
            w.tick()
        self.assertEqual(w.breaches["spectral"]["started"], 12)
        restored = World.load(w.dump())
        self.assertEqual(restored.breaches, w.breaches)
        w = start("containment")
        for _ in range(11):
            w.tick()
        self.assertNotIn(chapters.BRAZIER, w.breaches)
        w.tick()
        self.assertEqual(w.breaches[chapters.BRAZIER]["started"], 12)

    def test_prize_uses_permanent_data_and_is_not_replayed(self):
        w = start("nightmare")
        for wrong in (True, 1, -1, 0, "0"):
            self.assertRaises(ValueError, chapters.claim, w, wrong)
        w.isolate_breach("spectral")
        for n in w.breaches["spectral"]["target"]:
            w.press_symbol("spectral", n)
        for _ in range(100):
            w._record("quiet", "Silence")
        w = World.load(w.dump())
        self.assertEqual(chapters.claim(w, 0), 45)
        for _ in range(2):
            w = World.load(w.dump())
            self.assertRaises(ValueError, chapters.claim, w, 0)
        self.assertEqual(w.credits, 195)
        self.assertEqual(len(chapters.report(w)["letters"]), 1)

    def test_import_mismatches_and_classic_unchanged(self):
        classic = new_world()
        self.assertNotIn("journey", json.loads(classic.dump()))
        initial = start("career")
        raw = json.loads(initial.dump())
        for wrong in (
            None,
            {},
            [],
            {"kit": "free"},
            {"period": False},
            {"period": 6},
            {"story": "sandbox"},
            {"stamps": [0]},
            {"stamps": [False]},
            {"stamps": [1]},
            {"stamps": [0, 0, 0, 0, 0]},
            {"next": 0},
        ):
            state = json.loads(initial.dump())
            state["journey"] = (
                {**state["journey"], **wrong} if type(wrong) is dict and wrong else wrong
            )
            self.assertRaises(ValueError, World.load, json.dumps(state))
        for scenario in ("watch", "classic"):
            self.assertRaises(ValueError, World.load, json.dumps({**raw, "scenario": scenario}))
        self.assertRaises(ValueError, chapters.replenish, classic)
        self.assertRaises(ValueError, chapters.replenish, initial)
        self.assertRaises(ValueError, chapters.claim, classic, 0)

    def test_free_warehouse_is_a_floor_not_an_additive_grant(self):
        for key in ("creative", "sandbox"):
            w = start(key)
            self.assertEqual(len(w.inventory), 384)
            w.inventory["MIN-002"] = 52
            w.inventory["MIN-001"] = 1
            w.credits = 1
            chapters.replenish(w)
            restored = World.load(w.dump())
            chapters.replenish(restored)
            self.assertEqual(restored.dump(), w.dump())
            self.assertEqual(w.credits, 5000)
            self.assertEqual(w.inventory["MIN-002"], 52)
            self.assertEqual(w.inventory["MIN-001"], 20)

    def test_designs_from_all_families_only_in_creative(self):
        w = start("creative", collection="chaos")
        first = None
        for family in rigs():
            args = design(w, family)
            uid = chapters.imprint(w, args)
            self.assertRaises(ValueError, chapters.imprint, w, args)
            if family == "INF-3":
                first = uid
            self.assertEqual(w.entities[uid].anatomy, args["anatomy"])
        self.assertEqual(chapters.report(w)["casts"], 358)
        self.assertEqual(len(chapters.report(w)["shapes"]), 8)
        w.transfer(first, "physical")
        w.mutate(first, "eyes", 2 if w.entities[first].anatomy["eyes"] != 2 else 4)
        w.attune(first)
        for i, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(i, 1)
        echo = w.restore_echo()
        w = World.load(w.dump())
        self.assertEqual(chapters.report(w)["casts"], 358)
        self.assertEqual(w.entities[echo].genome, w.entities[first].genome)
        self.assertEqual(w.entities[echo].anatomy, w.entities[first].anatomy)

    def test_invalid_and_filtered_model_cannot_partially_commit(self):
        w = start("creative")
        ok = design(w, "INF-3")
        body = ok["anatomy"]
        before = w.dump()
        for patch in (
            {"seed": "-1"},
            {"seed": str(2**64)},
            {"seed": "４"},
            {"seed": 4},
            {"number": False},
            {"family": "CHI-1"},
            {"family": {}},
            {"temper": "unknown"},
            {"unknown": 1},
            {"anatomy": {**body, "legs": True}},
            {"anatomy": {**body, "scale_percent": 999}},
            {"anatomy": {**body, "palette": "illegal"}},
            {"anatomy": {**body, "wings": 4}},
        ):
            self.assertRaises(ValueError, chapters.imprint, w, {**ok, **patch})
            self.assertEqual(w.dump(), before)
        w.mask_family("INF-3", True)
        self.assertRaises(ValueError, chapters.imprint, w, ok)
        self.assertRaises(ValueError, chapters.imprint, start("sandbox"), ok)
        w.mask_family("INF-3", False)
        chapters.imprint(w, ok)
        w.journey = start("sandbox").journey
        self.assertRaises(ValueError, World.load, w.dump())
