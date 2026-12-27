"""Conservation across a dropped vial, a mixed crate and every four-room plan."""
from itertools import permutations
import json
import unittest

from brewing import handle_flask
from tide_trace import sample
from wing import connected, route
from world import World


def reachable(cells, start):
    visited = {start}
    pending = [start]
    for slot in pending:
        for index in cells:
            dx = abs(index % 3 - slot % 3)
            dy = abs(index // 3 - slot // 3)
            if dx + dy == 1 and index not in visited:
                pending.append(index)
                visited.add(index)
    return visited


class Workshop(unittest.TestCase):
    def test_four_rooms_and_safe_removal_on_every_layout(self):
        layouts = removed = 0
        for store, dome, lab in permutations(set(range(9)) - {7}, 3):
            rooms = dict(gate=7, store=store, dome=dome, lab=lab)
            valid = len(reachable(rooms.values(), 7)) == 4
            self.assertEqual(connected(rooms), valid)
            if not valid:
                continue
            layouts += 1
            w = World()
            w.wing["rooms"] = rooms
            w.wing["power"] = False
            for start in rooms:
                w.wing["at"] = start
                for stop in route(rooms, start, "gate")[1:]:
                    w.wing_walk(stop)
                self.assertEqual(w.wing["at"], "gate")
            before = w.dump()
            if len(reachable([store, dome, 7], 7)) == 3:
                w.wing_remove_lab()
                self.assertNotIn("lab", w.wing["rooms"])
                removed += 1
            else:
                with self.assertRaises(ValueError):
                    w.wing_remove_lab()
                self.assertEqual(w.dump(), before)
        self.assertGreater(layouts, removed)
        self.assertGreater(removed, 0)
        print(f"{layouts} connected four-room plans, {removed} permit removing the laboratory.")

    def test_scout_and_player_cannot_be_removed_with_the_lab(self):
        w = World()
        with self.assertRaises(ValueError):
            w.wing_walk("lab")
        w.wing_move("lab", 8)
        w.wing_walk("lab")
        with self.assertRaises(ValueError):
            w.wing_remove_lab()
        w.wing_walk("gate")
        w.wing_move("lab", 1)
        w.wing_move("lab", 4)
        w.wing_patrol(True)
        w.tick()
        self.assertEqual(w.wing["scout"]["at"], "lab")
        w.tick()
        self.assertEqual(w.wing["scout"]["at"], "store")
        w.tick()
        w = World.load(w.dump())
        self.assertEqual(w.wing["scout"]["at"], "lab")
        with self.assertRaises(ValueError):
            w.wing_remove_lab()
        w.tick()
        self.assertEqual(w.wing["scout"]["at"], "dome")

    def test_flask_drop_recovery_and_conservation_across_both_rituals(self):
        w = World({"LIQ-001": 2, "LIQ-002": 1, "MIN-001": 1, "MIN-002": 1})
        handle_flask(w, "take", "LIQ-001")
        handle_flask(w, "pour", ml=40)
        handle_flask(w, "drop")
        w = World.load(w.dump())
        self.assertEqual(w.flask, dict(liquid="LIQ-001", left=57, poured=40, lost=3, dropped=True))
        before = w.dump()
        for move in ("pour", "drop", "return", "take"):
            with self.assertRaises(ValueError):
                handle_flask(w, move, "LIQ-001", 5)
            self.assertEqual(w.dump(), before)
        handle_flask(w, "pick")
        handle_flask(w, "pour", ml=20)
        self.assertEqual(handle_flask(w, "return")["poured"], 60)
        uid = w.tide_cast(60, 4, sample("trefoil"), 42)
        self.assertEqual(w.entities[uid].anatomy["scale_percent"], 150)
        from astral import ASTRAL
        w.distill("LIQ-001", 40, ASTRAL["points"], 42)
        w = World.load(w.dump())
        self.assertEqual(100 * w.inventory["LIQ-001"] + w.vials["LIQ-001"] + w.spills["LIQ-001"], 100)
        self.assertEqual(w.vials["LIQ-002"], 60)

    def test_every_dose_and_short_spill_is_conserved(self):
        for amount in range(1, 101):
            w = World({"LIQ-002": 1})
            handle_flask(w, "take", "LIQ-002")
            handle_flask(w, "pour", ml=amount)
            if amount < 100:
                handle_flask(w, "drop")
                handle_flask(w, "pick")
            handle_flask(w, "return")
            w = World.load(w.dump())
            self.assertEqual(w.inventory["LIQ-002"]*100 + w.vials["LIQ-002"], 100 - min(3, 100-amount))

    def test_no_negative_fractional_or_forged_dose(self):
        w = World({"LIQ-001": 1})
        handle_flask(w, "take", "LIQ-001")
        before = w.dump()
        for invalid in (-1, True, 0, "50", [], 101, 2.5):
            with self.assertRaises(ValueError):
                handle_flask(w, "pour", ml=invalid)
            self.assertEqual(w.dump(), before)
        for key, bad in (("liquid", "MIN-001"), ("poured", 1), ("lost", False), ("left", 99), ("dropped", 1)):
            tree = json.loads(before)
            tree["flask"][key] = bad
            with self.assertRaises(ValueError):
                World.load(json.dumps(tree))

    def test_mixed_purchase_is_atomic_and_cargo_cannot_be_claimed_twice(self):
        w = World(credits=10)
        before = w.dump()
        for group in ({"MIN-001": 1, "MIN-002": 1}, {"MIN-001": 1, "x": 1}, {"MIN-001": True}, []):
            with self.assertRaises(ValueError):
                w.order_group(group)
            self.assertEqual(w.dump(), before)
        w.credits = 500
        ids = w.order_group({"MIN-001": 2, "LIQ-001": 3})
        with self.assertRaises(ValueError):
            w.carry_orders(ids)
        for _ in range(10):
            w.tick()
        for wrong in (ids[:1], ids[:1]*2, ids + ["bad"], {}, None):
            with self.assertRaises(ValueError):
                w.carry_orders(wrong)
        w.carry_orders(ids)
        w = World.load(w.dump())
        with self.assertRaises(ValueError):
            w.open_order(ids[0])
        with self.assertRaises(ValueError):
            w.unload_orders(True)
        w.unload_orders(False)
        self.assertFalse(w.inventory)
        w.carry_orders(ids)
        w.wing_walk("store")
        w = World.load(w.dump())
        self.assertEqual(w.unload_orders(True), {"MIN-001": 2, "LIQ-001": 3})
        with self.assertRaises(ValueError):
            w.unload_orders(True)
        self.assertEqual(w.inventory, {"MIN-001": 2, "LIQ-001": 3})
        self.assertEqual(w.deliveries, 2)
