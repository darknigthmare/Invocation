"""The second automaton uses real doors. A tandem intervention uses one hour and one crystal."""
from copy import deepcopy
from itertools import permutations
import json
import unittest

from wing import adjacent, connected
from world import World


def examples():
    for rooms in (["store", "dome"], ["store", "dome", "lab"]):
        for slots in permutations(range(9), len(rooms)):
            plan = {"gate": 7, **dict(zip(rooms, slots))}
            if connected(plan):
                yield plan


def patrol():
    w = World({"MIN-002": 3, "MIN-001": 2})
    w.wing_patrol(True)
    w.wing_orders("forecast", True)
    return w


class SparkTests(unittest.TestCase):
    def test_reverse_path_on_all_plans_and_no_teleport(self):
        for plan in examples():
            w = patrol()
            w.wing["rooms"] = plan
            old = "gate"
            leg = 0
            seen = []
            for _ in range(12):
                w.tick()
                w = World.load(w.dump())
                pilot = w.wing["scout"]["spark"]
                self.assertTrue(adjacent(plan[old], plan[pilot["at"]]))
                old = pilot["at"]
                if pilot["leg"] != leg:
                    leg = pilot["leg"]
                    seen.append(old)
                if pilot["rounds"]:
                    break
            self.assertEqual(seen, ["dome", "store", "gate"], plan)
            self.assertEqual(w.inventory["MIN-002"], 3)

    def test_bridge_occupied_during_outage_or_paused(self):
        w = patrol()
        w.wing["rooms"] = {"gate": 7, "lab": 4, "store": 6, "dome": 1}
        w.tick()
        scout = w.wing["scout"]
        self.assertEqual((scout["at"], scout["spark"]["at"]), ("store", "lab"))
        snapshot = deepcopy(scout["spark"])
        w.wing_power()
        w.tick()
        w.wing_power()
        w.wing_orders("forecast", False)
        w.tick()
        self.assertEqual(scout["spark"], snapshot)
        self.assertRaisesRegex(ValueError, "Occupied", w.wing_remove_lab)
        w.wing_move("lab", 1)
        w.wing_orders("forecast", True)
        w.tick()
        self.assertEqual(scout["spark"]["at"], "dome")
        World.load(w.dump())

    def test_solo_myr_and_joint_alert_after_transfer(self):
        w = patrol()
        uid = w.summon(["origin", "form", "stability"], {"MIN-001": 1}, 42, experimental=True, archetype="INF-3")
        w.transfer(uid, "physical")
        w.start_breach("physical")
        w.tick()
        self.assertEqual(w.wing["scout"]["at"], "gate")
        self.assertEqual(w.wing["scout"]["spark"]["at"], "store")
        for mark in w.breaches["physical"]["target"]:
            w.press_symbol("physical", mark)
        w.start_breach("physical")
        deadline = w.breaches["physical"]["deadline"]
        w.entities[uid].contamination = 32
        w.entities[uid].stress = 27
        w = World.load(w.dump())
        w.wing_duet("physical", deadline)
        self.assertEqual(w.cycles, 2)
        self.assertLess(w.entities[uid].contamination, 16)
        self.assertLess(w.entities[uid].stress, 15)
        self.assertEqual(w.breaches["physical"]["isolated"], 1)
        self.assertEqual(w.breaches["physical"]["progress"], 0)
        scout = w.wing["scout"]
        self.assertEqual((scout["rescues"], scout["spark"]["duets"], scout["spark"]["leg"]), (2, 1, 0))
        self.assertEqual(w.inventory["MIN-002"], 2)
        self.assertEqual([e["type"] for e in w.incidents if e["cycle"] == 2], ["wing_duet"])
        w = World.load(w.dump())
        before = w.dump()
        self.assertRaisesRegex(ValueError, "Changed", w.wing_duet, "physical", deadline)
        self.assertEqual(w.dump(), before)

    def test_stale_disabled_unpaid_or_ambiguous_never_spend(self):
        w = patrol()
        for room, family in (("spectral", "SPE-1"), ("physical", "INF-3")):
            uid = w.summon(["origin", "form", "stability"], {"MIN-001": 1}, 42,
                           experimental=True, archetype=family)
            w.transfer(uid, room)
        w.start_breach("physical")
        for switch, stamp in ((lambda: None, True), (lambda: None, 2), (lambda: w.wing_power(), 3),
                              (lambda: w.wing_orders("forecast", False), 3),
                              (lambda: w.wing_patrol(False), 3), (lambda: w.inventory.clear(), 3),
                              (lambda: w.start_breach("spectral"), 3), (lambda: w.isolate_breach("physical"), 3)):
            backup = w.dump()
            switch()
            before = w.dump()
            self.assertRaises(ValueError, w.wing_duet, "physical", stamp)
            self.assertEqual(w.dump(), before)
            w = World.load(backup)

    def test_reject_invalid_trip_and_inflated_records(self):
        w = patrol()
        w.tick()
        for key, value in (("at", "lab"), ("at", "dome"), ("leg", True), ("leg", 3),
                           ("rounds", 1), ("duets", 1), ("duets", False)):
            save = json.loads(w.dump())
            save["wing"]["scout"]["spark"][key] = value
            self.assertRaises(ValueError, World.load, json.dumps(save))
