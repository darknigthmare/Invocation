"""Mechanical stops, shared liquids, transfers and recipe accounting."""

from copy import deepcopy
from collections import Counter
import json
import unittest

from brewing import handle_flask
from retort import recipes, patterns, turn, validate
from tide_trace import sample
from world import World

MIX, FORK, PRESS, PIN = "morphogenic_gel", "spectral_essence", "infernal_ash", "ALC-8-1"


class Workshop(unittest.TestCase):
    def setUp(self):
        self.w = World(dict(Counter(k for r in recipes().values() for k in r["inputs"])))

    def step(self, key, move, amount=None, part=None):
        rev = (self.w.workbench or {}).get("revision", 0)
        out = turn(self.w, key, rev, move, part, amount)
        saved = self.w.dump()
        self.w = World.load(saved)
        self.assertEqual(self.w.dump(), saved)
        self.assertEqual(self.w.workbench["revision"], rev + 1)
        self.reject(key, move, amount, part, rev)
        return out

    def reject(self, key, move, amount=None, part=None, version=None):
        if version is None:
            version = (self.w.workbench or {}).get("revision", 0)
        saved = self.w.dump()
        self.assertRaises(ValueError, turn, self.w, key, version, move, part, amount)
        self.assertEqual(self.w.dump(), saved)

    def inputs(self, key):
        self.step(key, "load")
        self.reject(key, "draw", 1)
        for i in range(len(patterns()[key]["inputs"])):
            self.step(key, "pour", 33, i)
            self.reject(key, "pour", 68, i)
            self.step(key, "pour", 67, i)

    def machine(self, key):
        recipe, p = recipes()[key], patterns()[key]
        station, target = recipe["station"], p["target"]
        self.reject(key, "draw", 1)
        if station == "mixer":
            self.reject(key, "stir", -2)
            for n in (141, 219, -77, -283):
                self.step(key, "stir", n)
        elif station == "resonator":
            for i, pitch in enumerate(target):
                d = pitch - self.w.workbench["active"][station]["gear"][i]
                if d:
                    self.step(key, "tune", d, i)
        elif station == "transmuter":
            for i, n in enumerate(target):
                self.step(key, "pump", n - 4)
                self.reject(key, "release")
                self.step(key, "pump", n + (-3, 0, 3)[i])
                self.step(key, "release")
        elif station == "assembler":
            for part in target:
                self.reject(key, "join", 100, (part + 1) % 4)
                self.step(key, "join", 31, part)
                self.step(key, "join", 69, part)

    def test_all_52_agree_with_quick_bench_and_resume_on_each_gesture(self):
        self.assertNotIn("workbench", json.loads(self.w.dump()))
        quick = World.load(self.w.dump())
        self.assertEqual(len(patterns()), 52)
        self.assertEqual(patterns().keys(), recipes().keys())
        self.assertEqual(
            len(
                {
                    tuple(p["target"])
                    for key, p in patterns().items()
                    if recipes()[key]["station"] == "assembler"
                }
            ),
            6,
        )
        for key in patterns():
            with self.subTest(recipe=key):
                self.inputs(key)
                self.machine(key)
                self.step(key, "draw", 37)
                self.reject(key, "return")
                expected = quick.transform(key, experimental=True)
                self.assertEqual(self.step(key, "draw", 63), expected)
                self.reject(key, "draw", 100)
                self.assertEqual(self.w.inventory, quick.inventory)
                self.assertEqual(self.w.vials, quick.vials)
                self.assertEqual(self.w.events, quick.events)
        self.assertFalse(self.w.workbench["active"])
        self.assertEqual(len(self.w.workbench["products"]), 52)

    def test_four_parallel_receivers_and_return_with_no_change_to_products(self):
        initial = self.w.inventory.copy()
        for key in (MIX, PRESS, PIN, FORK):
            self.inputs(key)
            self.machine(key)
        self.assertEqual(len(self.w.workbench["active"]), 4)
        self.reject("evolving_chitin", "load")
        for key in (FORK, MIX, PIN, PRESS):
            self.reject(key, "load")
            self.assertEqual(self.step(key, "return"), recipes()[key]["inputs"])
            self.reject(key, "return")
        self.assertEqual(self.w.inventory, initial)
        self.assertEqual(self.w.workbench["returns"], self.w.workbench["loads"])
        self.assertEqual(self.w.events, [])

    def test_portable_siphon_treats_the_shared_spill_exactly_once(self):
        self.w = World({"LIQ-001": 2, "ORG-002": 1})
        handle_flask(self.w, "take", "LIQ-001")
        handle_flask(self.w, "pour", ml=41)
        handle_flask(self.w, "drop")
        self.reject(MIX, "siphon")
        handle_flask(self.w, "pick")
        self.step(MIX, "siphon")
        self.assertIsNone(self.w.flask)
        self.assertEqual(self.w.spills, {"LIQ-001": 3})
        self.assertEqual(self.w.vials["LIQ-001"], 97)
        self.assertEqual(self.w.workbench["active"]["mixer"]["fill"], [41, 0])
        self.assertEqual(self.w.inventory["LIQ-001"], 0)
        self.assertRaises(ValueError, self.w.transform, MIX)
        self.step(MIX, "pour", 59, 0)
        self.step(MIX, "return")
        self.assertEqual(self.w.inventory, {"LIQ-001": 1, "ORG-002": 1})
        self.assertEqual(self.w.vials["LIQ-001"], 97)

    def test_failed_siphon_keeps_whole_flask_if_a_single_ml_or_the_second_ingredient_is_missing(
        self,
    ):
        for inventory in ({"LIQ-001": 1, "ORG-002": 1}, {"LIQ-001": 2}):
            self.w = World(inventory.copy())
            handle_flask(self.w, "take", "LIQ-001")
            handle_flask(self.w, "pour", ml=99)
            handle_flask(self.w, "drop")
            handle_flask(self.w, "pick")
            self.reject(MIX, "siphon")
            self.assertNotIn("workbench", json.loads(self.w.dump()))
            self.assertEqual(self.w.flask["lost"], 1)
            handle_flask(self.w, "return")
            self.assertEqual(self.w.vials["LIQ-001"], 99)

    def test_partial_draw_is_immediately_available_to_a_tide_birth(self):
        self.w = World({"MIN-001": 2, "MIN-002": 1, "LIQ-001": 1})
        self.inputs(FORK)
        self.machine(FORK)
        self.step(FORK, "draw", 55)
        self.assertEqual(self.w.vials["LIQ-002"], 55)
        self.w.tide_cast(50, 4, sample("ring"), 42)
        self.assertEqual(self.w.vials["LIQ-002"], 5)
        self.step(FORK, "draw", 45)
        self.assertEqual(self.w.vials, {"LIQ-001": 50, "LIQ-002": 50})
        self.assertEqual(self.w.inventory.get("LIQ-002", 0), 0)

    def test_each_of_the_100_spectral_levels_survives_reload(self):
        self.inputs(FORK)
        self.machine(FORK)
        for n in range(1, 101):
            self.step(FORK, "draw", 1)
            self.assertEqual(self.w.vials["LIQ-002"], n % 100)
        self.assertEqual(self.w.inventory["LIQ-002"], 1)

    def test_invalid_moves_balances_and_intermediate_states(self):
        for key in (None, False, [], "unknown"):
            self.reject(key, "load")
        self.step(MIX, "load")
        self.reject(MIX, "stir", 1)
        for q in (None, 0, -1, 101, True, 0.5, "2"):
            self.reject(MIX, "pour", q, 0)
        self.reject(MIX, "pour", 1, False)
        self.reject(MIX, "pour", 1, 0, True)
        s = self.w.workbench
        for changes in (
            {"out": 1},
            {"fill": [True, 0]},
            {"fill": [1, 1, 1]},
            {"fill": [99, 101]},
            {"cycle": 1},
            {"gear": [42]},
            {"gear": [True]},
            {"gear": [0, 0]},
            {"flask": 1},
            {"recipe": FORK},
            {"extra": 0},
        ):
            bad = deepcopy(s)
            bad["active"]["mixer"].update(changes)
            self.assertRaises(ValueError, validate, bad, 0)
        for changes in (
            {"revision": -1},
            {"revision": 1.0},
            {"returns": {MIX: 1}},
            {"products": {MIX: 1}},
            {"active": {}},
            {"loads": {FORK: 1}},
        ):
            self.assertRaises(ValueError, validate, {**s, **changes}, 0)
