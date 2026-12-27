"""Fitting and testing the copper assembler, including incomplete and tampered saves."""

import json
from itertools import product, permutations
import unittest

import armature as a
from cli import new_world
from world import World


def workshop():
    w = new_world()
    w.set_pack("DLC09", True)
    w.inventory = {"BIO-002": 45, **{item: 15 for item in a.WINDINGS}}
    return w


def fit(world, move, *parts):
    return a.operate(world, a.view(world)["revision"], move, list(parts))


def wind(world, family="CYB-1", motor=0):
    b = a.bench(family, motor)
    if a.view(world)["board"] != b:
        fit(world, "plan", family, motor)
    p = a.plan(family, motor)
    for n, (part, slot, angle) in enumerate(zip(p["order"], p["path"], p["inlets"])):
        turn = (angle - p["start"][part] + 2) % 4 - 2
        if turn:
            fit(world, "turn", part, turn)
        assert fit(world, "seat", part, slot) == n + 1


def cast(world):
    return a.ignite(world, a.view(world)["revision"])


class Machine(unittest.TestCase):
    def test_exactly_one_complete_arrangement_per_profile(self):
        full = checked = 0
        self.assertEqual(len(set(p[0] for p in a.BLUEPRINTS.values())), 15)
        for family in a.BLUEPRINTS:
            for motor in range(3):
                b = a.bench(family, motor)
                first = True
                for seats in permutations(range(4)):
                    b["seats"] = seats
                    for turns in product(range(4), repeat=4):
                        b["turns"] = turns
                        if a.connected(b) == 4:
                            self.assertTrue(first)
                            first = False
                            full += 1
                        checked += 1
        self.assertEqual((checked, full), (276480, 45))

    def test_geometry_reproduces_the_catalogue_after_ignition_and_transfer(self):
        w = workshop()
        seeds = set()
        for f, rows in a.rules()["profiles"].items():
            for m, p in enumerate(rows):
                wind(w, f, m)
                rev = w.armature["revision"]
                w = World.load(w.dump())
                uid = cast(w)
                e = w.entities[uid]
                self.assertEqual(e.anatomy, p["anatomy"])
                self.assertEqual(str(e.genome.seed), p["genome"])
                seeds.add(e.genome.seed)
                if e.genome.rig == "articulated_object":
                    self.assertEqual(e.anatomy["legs"], 2 * m)
                    self.assertEqual(e.anatomy["arms"], 2 * int(m > 0))
                elif f == "DLC09-B2":
                    self.assertEqual(e.anatomy["eyes"], [2, 6, 8][m])
                else:
                    self.assertEqual(e.anatomy["tail"], ["whip", "whip", "spined"][m])
                w = World.load(w.dump())
                self.assertEqual(a.view(w)["records"][uid], dict(family=f, motor=m, cycle=0))
                before = w.dump()
                with self.assertRaises(ValueError):
                    a.ignite(w, rev)
                with self.assertRaises(ValueError):
                    cast(w)
                self.assertEqual(w.dump(), before)
        self.assertEqual(len(seeds), 45)
        self.assertFalse(any(w.inventory.values()))

    def test_swapping_racking_and_cancel_preserve_parts_and_inventory(self):
        w = workshop()
        stock = w.inventory.copy()
        fit(w, "seat", 0, 3)
        fit(w, "seat", 1, 1)
        fit(w, "seat", 0, 1)
        self.assertEqual(w.armature["board"]["seats"], [None, 0, None, 1])
        fit(w, "seat", 3, 1)
        self.assertEqual(w.armature["board"]["seats"], [None, 3, None, 1])
        fit(w, "seat", 3, -1)
        self.assertEqual(w.armature["board"]["seats"], [None, None, None, 1])
        fit(w, "plan", "CYB-2", 1)
        self.assertEqual(w.armature["board"], a.bench("CYB-2", 1))
        self.assertEqual(w.inventory, stock)
        with self.assertRaises(ValueError):
            cast(w)
        wind(w)
        w.inventory["BIO-002"] = 0
        before = w.dump()
        with self.assertRaises(ValueError):
            cast(w)
        self.assertEqual(before, w.dump())

    def test_hidden_suspended_or_replaced(self):
        w = workshop()
        wind(w)
        ready = a.view(w)
        w.set_pack("DLC09", False)
        self.assertIsNone(a.view(w))
        w = World.load(w.dump())
        with self.assertRaises(ValueError):
            a.ignite(w, ready["revision"])
        w.set_pack("DLC09", True)
        self.assertEqual(ready, a.view(w))
        w.mask_family("CYB-1", True)
        self.assertTrue(a.view(w)["held"])
        with self.assertRaises(ValueError):
            fit(w, "turn", 3, 1)
        fit(w, "plan", "CYB-2", 1)
        w.mask_family("CYB-1", False)
        self.assertEqual(a.view(w)["board"], a.bench("CYB-2", 1))
        self.assertFalse(w.entities)

    def test_unavailable_invalid_and_stale_inputs_do_not_install_a_draft(self):
        w = workshop()
        before = w.dump()
        for args in [
            (False, "turn", [0, 1]),
            (0, "seat", [True, 1]),
            (0, "seat", [0, 4]),
            (0, "seat", [0, -1]),
            (1, "seat", [0, 1]),
            (0, "turn", [0, -3]),
            (0, "turn", [3, True]),
            (0, "turn", [3, 0]),
            (0, "plan", ["INF-3", 1]),
            (0, "plan", ["CYB-1", 1.0]),
            (0, "seat", None),
            (0, "x", [0, 1]),
        ]:
            with self.assertRaises(ValueError):
                a.operate(w, *args)
            self.assertEqual(before, w.dump())

    def test_invalid_forge_state_does_not_load(self):
        w = workshop()
        wind(w)
        uid = cast(w)
        for key, bad in [
            ("turns", [0] * 3),
            ("turns", [True] * 4),
            ("seats", [2, 0, None, 2]),
            ("family", "ART-101"),
            ("motor", True),
            ("motor", 3),
            ("extra", {}),
        ]:
            row = json.loads(w.dump())
            row["armature"]["board"][key] = bad
            with self.assertRaises(ValueError):
                World.load(json.dumps(row))
        for key, bad in [("cycle", 1), ("family", "CYB-2"), ("motor", 2), ("seed", "12")]:
            row = json.loads(w.dump())
            row["armature"]["records"][uid][key] = bad
            with self.assertRaises(ValueError):
                World.load(json.dumps(row))
