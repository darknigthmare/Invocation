"""Myr can defer a paid assist, but never at the expense of the relief objective."""
from itertools import product
import unittest

from world import World


class ForecastTests(unittest.TestCase):
    def setUp(self):
        w = self.w = World({"POU-004": 2, "LIQ-002": 1, "MIN-002": 1})
        w.build_habitat("wood", "biped")
        self.residents = {}
        for seed, room in enumerate(("wood", "physical", "spectral")):
            item = "LIQ-002" if room == "spectral" else "POU-004"
            uid = w.summon(["origin", "form", "stability"], {item: 1}, seed)
            w.transfer(uid, room)
            self.residents[room] = w.entities[uid]
        w.wing_orders("forecast", True)

    def test_idle_capacity_keeps_crystal_across_reload(self):
        w = self.w
        for room in self.residents:
            w.start_breach(room)
        w.set_power("wood", False)
        w.wing_patrol(True)
        self.assertEqual(w.patrol_plan(0), (["wood", "physical", "spectral"], None))
        w.tick()
        w = World.load(w.dump())
        self.assertEqual(w.wing["scout"]["priority"], "forecast")
        w.tick()
        w.tick()
        self.assertEqual(w.inventory["MIN-002"], 1)
        self.assertEqual(w.wing["scout"]["rescues"], 3)
        self.assertFalse(w.wing["scout"].get("assists"))

    def test_priority_respects_critical_prefix_before_a_later_fragile_cell(self):
        w = self.w
        w.start_breach("physical")
        w.start_breach("wood")
        w.tick()
        w.start_breach("spectral")
        self.residents["spectral"].stress = 97
        self.residents["wood"].energy = 62
        self.assertEqual(w.patrol_plan(w.cycles), (["wood", "physical", "spectral"], None))
        w.wing_patrol(True)
        w.tick()
        self.assertIsNotNone(w.breaches["wood"]["isolated"])
        self.assertEqual(w.patrol_queue(w.cycles)[0], "physical")

    def test_imminent_deadlines_call_assistance_exactly_once(self):
        w = self.w
        for room in self.residents:
            w.start_breach(room)
        w.tick()
        self.assertEqual(w.patrol_plan(1)[1], "pressure")
        w.wing_patrol(True)
        w.tick()
        self.assertEqual(len(w.patrol_queue(2)), 1)
        w.tick()
        self.assertEqual(w.inventory["MIN-002"], 0)
        self.assertEqual(w.wing["scout"]["assists"], 1)
        self.assertTrue(all(b["isolated"] < b["deadline"] for b in w.breaches.values()))

    def test_first_joint_rescue_is_preserved_in_relief(self):
        w = self.w
        for room in ("spectral", "physical"):
            w.start_breach(room)
        w.scenario = "relief"
        w.relief = dict(count=2, outage=False, scarce=True, pending=["spectral", "physical"])
        w.wing_patrol(True)
        self.assertEqual(w.patrol_plan(0)[1], "mission")
        w.tick()
        self.assertEqual(World.load(w.dump()).wing["scout"]["assists"], 1)
        self.assertEqual(w.inventory["MIN-002"], 0)
        self.assertEqual(w.sealed, 0)
        self.assertEqual(len(w.relief["pending"]), 2)

    def test_spending_is_conditional_on_charge_and_authorization(self):
        w = self.w
        w.start_breach("physical")
        w.start_breach("wood")
        w.tick()
        w.tick()
        w.wing_patrol(True)
        self.assertEqual(w.patrol_plan(2)[1], "pressure")
        w.wing_orders("forecast", False)
        self.assertIsNone(w.patrol_plan(2)[1])
        w.wing_orders("forecast", True)
        w.inventory["MIN-002"] = 0
        self.assertIsNone(w.patrol_plan(2)[1])
        w.tick()
        self.assertEqual(w.wing["scout"]["rescues"], 1)
        self.assertEqual(w.inventory["MIN-002"], 0)

    def test_crystal_policy_matches_all_three_cell_deadline_windows(self):
        w = self.w
        for room in self.residents:
            w.start_breach(room)
        for deadlines in product((1, 2, 3), repeat=3):
            for b, deadline in zip(w.breaches.values(), deadlines):
                b["deadline"] = deadline
            queue, reason = w.patrol_plan(0)
            self.assertEqual(len(set(queue)), 3)
            # Distinct free hours can be assigned iff every prefix fits.
            free = all(sum(d <= hour for d in deadlines) <= hour for hour in (1, 2, 3))
            self.assertEqual(reason is None, free)
            if 1 in deadlines:
                self.assertEqual(w.breaches[queue[0]]["deadline"], 1)
            if deadlines.count(1) > 1:
                self.assertEqual(w.breaches[queue[1]]["deadline"], 1)


if __name__ == "__main__":
    unittest.main()
