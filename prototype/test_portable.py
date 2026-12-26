"""Portable save validation is independent of the server signing path."""
import json
import unittest
from pathlib import Path

from cli import G, new_world
from estate import EGGS
from economy import market_catalog
from portable import import_world

DATA = Path(__file__).resolve().parents[1] / "data"
CATALOG = {
    "ingredients": [{"id": key} for key in market_catalog()],
    "rigs": json.loads((DATA / "creatures/rig_profiles.json").read_text("utf-8")),
}


class PortableTests(unittest.TestCase):
    def setUp(self):
        self.world = new_world()
        self.world.inventory = {"MIN-001": 9, "LIQ-002": 4, "LIQ-003": 3}
        self.key = self.world.summon(G, {"MIN-001": 1}, 2**64 - 1, experimental=True, archetype="INF-3")

    def round_trip(self):
        data = self.world.dump()
        result = import_world(data, CATALOG)
        self.assertEqual(result.dump(), data)
        return result

    def reject(self):
        with self.assertRaises((ValueError, KeyError, TypeError)):
            self.round_trip()

    def test_punctuation_and_interrupted_seal(self):
        w = self.world
        name = "L’antre d’Ombre (étage-2)"
        w.build_habitat(name, "biped")
        w.transfer(self.key, name)
        w.rename(self.key, "L'Éclat-d’or")
        w.annotate(self.key, 'Force < 100 %, humeur "joyeuse".\nAtelier & crypte.')
        w.interact(self.key, "feed")
        w.attune(self.key)
        w.turn_ring(1, -1)
        w.set_power(name, False)
        restored = self.round_trip()
        self.assertEqual(restored.crypt["rings"], [0, 5, 0])
        restored.turn_ring(1, 1)
        restored.tick()
        w.crypt["rings"] = [0, 6, 0]
        self.reject()

    def test_empty_inventory_and_expedition(self):
        self.world.inventory = {}
        self.world.depart("frost")
        self.round_trip()
        self.world.collect(1)
        self.round_trip().return_home()
        self.world.expedition["collected"].append(1)
        self.reject()

    def test_echo_and_egg(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.attune(self.key)
        for i, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(i, 1)
        w.restore_echo()
        w.inventory = EGGS["SPE-1"]["ingredients"].copy()
        w.incubate("SPE-1", -(2**63))
        self.round_trip()
        w.egg.schedule["light"] = []
        self.reject()

    def test_order_and_price(self):
        w = self.world
        order = w.order("MIN-001", 2)
        self.round_trip()
        for _ in range(12):
            w.tick()
        w.open_order(order)
        self.round_trip().store_order(order)
        w.orders[0]["total"] = -1
        self.reject()

    def test_breach_transfer_checks_timing_room_pattern_and_progress(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.start_breach("physical")
        w.tick()
        self.round_trip()
        breach = w.breaches["physical"]
        target = breach["target"]
        for field, value in (
            ("started", -1), ("started", True), ("deadline", 4), ("deadline", 3.0),
            ("isolated", -1), ("isolated", False), ("isolated", 2),
            ("progress", True), ("progress", 1), ("progress", -1),
            ("target", target[::-1]), ("target", list(map(float, target))),
        ):
            with self.subTest(field=field, value=value):
                w.breaches["physical"] = {**breach, field: value}
                self.reject()
        w.breaches = {"missing": breach}
        self.reject()
        w.breaches = {"physical": breach}
        w.isolate_breach("physical")
        w.press_symbol("physical", target[0])
        for _ in range(5):
            w.tick()
        restored = self.round_trip()
        self.assertEqual(restored.press_symbol("physical", target[1]), "correct")
        self.assertEqual(restored.press_symbol("physical", target[2]), "sealed")
        self.assertEqual(restored.claim("warden"), 40)
        self.assertEqual(import_world(restored.dump(), CATALOG).sealed, 1)
        breach["progress"] = 3
        self.reject()
        breach["progress"] = 1
        w.sealed = False
        self.reject()
        w.sealed = 0
        w.claimed.append("warden")
        self.reject()

    def test_legacy_06_exports_require_the_complete_original_layout(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.order("MIN-001", 2)
        w.tick()
        previous = json.loads(w.dump())
        del previous["breaches"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)
        del previous["sealed"], previous["scenario"]
        imported = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(imported.dump(), w.dump())
        self.assertEqual(imported.scenario, "classic")
        imported.start_breach("physical")
        self.assertIn("physical", imported.breaches)
        del previous["orders"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)

    def test_scenario_rejects_unknown_variants(self):
        for variant in (None, True, 1, [], "other"):
            self.world.scenario = variant
            self.reject()

    def test_invalid_markups_and_module(self):
        e = self.world.entities[self.key]
        e.name = "<img onerror=alert()>"
        self.reject()
        e.name = ""
        e.anatomy["eyes"] = 9000
        self.reject()
        e.anatomy["eyes"] = 2
        self.world.inventory["__proto__"] = 1
        self.reject()

    def test_cycle_and_size(self):
        second = self.world.summon(G, {"MIN-001": 1}, 0, experimental=True, archetype="INF-3")
        self.world.entities[self.key].parents = [second, self.key]
        self.reject()
        with self.assertRaises(ValueError):
            import_world(" " * 2_000_000, CATALOG)


if __name__ == "__main__":
    unittest.main()
