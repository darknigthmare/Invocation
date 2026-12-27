import itertools
import json
import unittest

import gantry
from wing import connected
from world import World


def carrying():
    w = World()
    ids = w.order_group({"MIN-001": 2, "LIQ-001": 1})
    for _ in range(10):
        w.tick()
    w.carry_orders(ids)
    return w, ids


def layouts():
    for length in (2, 3):
        for slots in itertools.permutations([i for i in range(9) if i != 7], length):
            rooms = {"gate": 7, **dict(zip(("store", "dome", "lab"), slots))}
            if connected(rooms):
                yield rooms


class WalkableWing(unittest.TestCase):
    def test_platforms_and_every_half_bridge_match_the_124_layouts(self):
        count = 0
        for plan in layouts():
            count += 1
            for name, pos in plan.items():
                x, z = gantry.center(pos)
                for radius in (gantry.CASE, gantry.KEEPER):
                    supported = gantry.supported
                    self.assertTrue(supported(plan, name, x, z, radius))
                    for a, b in ((-1, 0), (0, 1), (0, -1), (1, 0)):
                        linked = (x + a * 10000, z + b * 10000) in map(gantry.center, plan.values())
                        for t in (3200, 4500, 5000):
                            u, v = x + a * t, z + b * t
                            self.assertEqual(supported(plan, name, u, v, radius), linked)
                            w = gantry.RAIL - radius
                            self.assertEqual(
                                supported(plan, name, u + b * w, v + a * w, radius), linked
                            )
                            self.assertFalse(
                                supported(plan, name, u + b * (w + 1), v + a * (w + 1), radius)
                            )
                        self.assertFalse(supported(plan, name, x + a * 5001, z + b * 5001, radius))
        self.assertEqual(count, 124)

    def test_put_down_freezes_floor_plan_and_prevents_remote_delivery(self):
        w, ids = carrying()
        pose = dict(room="store", x=-901, z=4923, turn=3499)
        gantry.place(w, ids, pose)
        pose["room"] = "gate"
        self.assertEqual(w.crate["room"], "store")
        w.wing_walk("store")
        name = w.dump()
        w = World.load(name)
        for action in (
            lambda: gantry.place(w, ids, w.crate),
            lambda: gantry.lift(w, ids[:-1], 0, 4125),
            lambda: gantry.lift(w, ids, 0, 0),
            lambda: gantry.lift(w, ids, False, 4114),
            lambda: gantry.lift(w, ids, 0, 5123),
            lambda: w.wing_move("lab", 1),
            lambda: w.wing_remove_lab(),
            lambda: w.unload_orders(True),
        ):
            with self.assertRaises(ValueError):
                action()
            self.assertEqual(w.dump(), name)
        gantry.lift(w, ids, 0, 4068)
        self.assertNotIn("crate", json.loads(w.dump()))
        with self.assertRaises(ValueError):
            gantry.lift(w, ids, 0, 4068)
        self.assertEqual(w.unload_orders(True), {"MIN-001": 2, "LIQ-001": 1})
        self.assertEqual(w.deliveries, 2)

    def test_four_quarter_turns_do_not_change_the_shipment(self):
        w, ids = carrying()
        original = dict(room="gate", x=127, z=9007, turn=3443)
        gantry.place(w, ids, original)
        before = w.dump()
        for i in range(4):
            previous = w.crate["turn"]
            gantry.rotate(w, ids, 0, 10000, previous)
            self.assertEqual(w.crate["turn"], (previous + 900) % 3600)
            with self.assertRaises(ValueError):
                gantry.rotate(w, ids, 0, 10000, previous)
            w = World.load(w.dump())
        self.assertEqual(w.dump(), before)

    def test_return_never_loses_or_opens_a_stationary_shipment(self):
        w, ids = carrying()
        before = w.inventory.copy()
        gantry.place(w, ids, dict(room="gate", x=0, z=8900, turn=0))
        w.wing_walk("store")
        w.wing_walk("dome")
        w.unload_orders(False)
        self.assertEqual(w.inventory, before)
        self.assertNotIn("crate", json.loads(w.dump()))
        self.assertEqual(w.deliveries, 0)
        w.carry_orders(ids)
        w.wing_walk("store")
        w.unload_orders(True)
        self.assertEqual(w.deliveries, 2)

    def test_reject_foreign_coordinates_air_and_non_integral_poses(self):
        w, ids = carrying()
        valid = dict(room="gate", x=0, z=10000, turn=3127)
        snapshot = w.dump()
        for bad in (
            [],
            None,
            {},
            dict(valid, room="dome"),
            dict(valid, room=[]),
            dict(valid, y=0),
            dict(valid, turn=-1),
            dict(valid, turn=3600),
            dict(valid, x=True),
            dict(valid, z=10000.0),
            dict(valid, x=0, z=500),
            dict(valid, x=1001, z=6130),
            dict(valid, z=12600),
            dict(valid, room="lab"),
        ):
            with self.assertRaises(ValueError):
                gantry.place(w, ids, bad)
            self.assertEqual(w.dump(), snapshot)
            if bad is not None:
                with self.assertRaises(ValueError):
                    World.load(json.dumps(dict(json.loads(snapshot), crate=bad)))
        with self.assertRaises(ValueError):
            gantry.place(w, ids, dict(room="dome", x=-10000, z=0, turn=0))
        with self.assertRaises(ValueError):
            World.load(json.dumps(dict(json.loads(snapshot), crate=valid, cargo=[])))
