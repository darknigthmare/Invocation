"""Simultaneous incident dispatch and post-birth history in the same world."""
import json
import unittest

from anatomy import MODULES
from world import World


class ReliefTests(unittest.TestCase):
    def setUp(self):
        w = self.w = World({"POU-004": 2, "LIQ-002": 1, "LIQ-003": 6, "MIN-002": 2})
        w.build_habitat("wood", "biped")
        self.ids = {}
        for seed, room in enumerate(("wood", "physical", "spectral")):
            item = "LIQ-002" if room == "spectral" else "POU-004"
            uid = w.summon(["origin", "form", "stability"], {item: 1}, seed)
            w.transfer(uid, room)
            self.ids[room] = uid

    def test_orders_do_not_override_the_final_hour(self):
        w = self.w
        w.start_breach("wood")
        w.tick()
        w.start_breach("spectral")
        w.entities[self.ids["spectral"]].stress = 55
        w.wing_orders("frail", False)
        self.assertEqual(w.patrol_queue(w.cycles), ["spectral", "wood"])
        w.tick()
        self.assertEqual(w.patrol_queue(w.cycles), ["wood", "spectral"])
        w.wing_patrol(True)
        w.tick()
        self.assertIsNotNone(w.breaches["wood"]["isolated"])
        self.assertIsNone(w.breaches["spectral"]["isolated"])

    def test_joint_response_does_not_consume_twice_or_sign(self):
        for room in self.ids:
            self.w.start_breach(room)
        self.w.set_power("wood", False)
        self.w.wing_orders("outage", True)
        self.w.wing_patrol(True)
        w = World.load(self.w.dump())
        self.assertEqual(w.patrol_queue(0), ["wood", "physical", "spectral"])
        w.tick()
        self.assertEqual([w.breaches[x]["isolated"] for x in ("wood", "physical", "spectral")], [0, 0, None])
        w.tick()
        w.tick()
        self.assertEqual(w.wing["scout"]["rescues"], 2)
        self.assertEqual(w.wing["scout"]["assists"], 1)
        self.assertEqual(w.inventory["MIN-002"], 1)
        self.assertEqual(w.sealed, 0)
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_no_fuel_power_or_duty(self):
        w = self.w
        w.inventory["MIN-002"] = 0
        w.start_breach("physical")
        w.start_breach("wood")
        w.wing_orders("deadline", True)
        w.tick()
        w.wing_patrol(True)
        w.wing_power()
        w.tick()
        self.assertEqual(w.patrol_queue(w.cycles), ["physical", "wood"])
        w.wing_power()
        w.tick()
        self.assertEqual(w.breaches["physical"]["isolated"], 2)
        self.assertIsNone(w.breaches["wood"]["isolated"])
        self.assertEqual(w.inventory["MIN-002"], 0)

    def test_corrupt_orders_and_counters(self):
        w = self.w
        original = w.dump()
        for mode, extra in (("x", True), ("frail", 1), ([], True)):
            with self.assertRaises(ValueError):
                w.wing_orders(mode, extra)
            self.assertEqual(w.dump(), original)
        for key, bad in (("priority", []), ("support", 1), ("assists", 1), ("assists", True)):
            tree = json.loads(original)
            tree["wing"]["scout"][key] = bad
            with self.assertRaises(ValueError):
                World.load(json.dumps(tree))

    def test_birth_record_survives_parent_mutation(self):
        w = self.w
        w.tick()
        uid = w.hybridize(self.ids["wood"], self.ids["physical"], 71)
        e = w.entities[uid]
        note = w.transmissions[uid]
        self.assertEqual(note["cycle"], 1)
        for key, value in e.anatomy.items():
            mask = sum(1 << i for i, p in enumerate(e.parents) if w.entities[p].anatomy[key] == value)
            self.assertEqual(note["traits"][key], mask)
        i = e.parents[0]
        old = w.entities[i].anatomy["eyes"]
        w.mutate(i, "eyes", next(k for k in MODULES[e.genome.rig]["eyes"] if k != old))
        self.assertEqual(World.load(w.dump()).transmissions[uid], note)
        legacy = json.loads(w.dump())
        del legacy["transmissions"]
        self.assertEqual(World.load(json.dumps(legacy)).transmissions, {})

    def test_invalid_claims_rejected(self):
        w = self.w
        uid = w.hybridize(self.ids["wood"], self.ids["physical"], 123)
        for bad in (0, True, 4, "3", []):
            tree = json.loads(w.dump())
            tree["transmissions"][uid]["traits"]["eyes"] = bad
            with self.assertRaises(ValueError):
                World.load(json.dumps(tree))
