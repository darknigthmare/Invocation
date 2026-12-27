"""Regression checks for the simulation clock, enchanted garden and habitat devices."""
import unittest

from economy import market_catalog
from estate import CROPS, DEVICES, LOG_LIMIT, clock, plot_status
from world import World


class EstateTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"POU-004": 2}, credits=500)

    def advance(self, count):
        for _ in range(count):
            self.world.tick()

    def resident(self, habitat="physical"):
        uid = self.world.summon(["origin", "form", "stability"], {"POU-004": 1}, 42)
        self.world.transfer(uid, habitat)
        return uid

    def rejected(self, operation, *args):
        before = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), before)

    def test_clock_and_bonus_windows(self):
        self.assertEqual(clock(0), {"day": 1, "hour": 18, "daylight": 0.5})
        self.assertEqual(clock(6), {"day": 2, "hour": 0, "daylight": 0})
        self.assertEqual(clock(12), {"day": 2, "hour": 6, "daylight": 0.5})
        self.assertEqual(clock(18), {"day": 2, "hour": 12, "daylight": 1})
        for start in range(24):
            world = World(cycles=start)
            for index, kind in enumerate(("moon", "ember", "star")):
                world.sow(index, kind)
            expected = [0, 0, 0]
            for tick in range(12):
                hour = (18 + start + tick) % 24
                bonuses = (hour >= 18 or hour < 6, 6 <= hour < 18, hour in (5, 6, 7, 17, 18, 19))
                world.tick()
                for i, plot in enumerate(world.plots):
                    target = CROPS[plot["kind"]]["points"]
                    expected[i] = min(target, expected[i] + 1 + bonuses[i])
                    status = plot_status(plot, world.cycles)
                    self.assertEqual(status["growth"], expected[i] / target)
                    self.assertEqual(status["ready"], expected[i] == target)
                    self.assertEqual(status["remaining"] == 0, status["ready"])
            self.assertEqual(sum(event["type"] == "ripe" for event in world.incidents), 3)

    def test_empty_purse_still_allows_garden_and_trade(self):
        self.world = World(credits=0)
        self.rejected(self.world.sow, 0, "star")
        self.world.sow(0, "moon")
        self.advance(4)
        self.assertEqual(self.world.reap(0), {"kind": "moon", "ingredient": "MIN-001", "quantity": 2})
        self.rejected(self.world.reap, 0)
        self.world.trade("MIN-001", 2, buy=False)
        self.world.sow(0, "star")
        self.world.sow(1, "ember")
        self.assertEqual(self.world.credits, 0)
        self.assertEqual(self.world.inventory["MIN-001"], 0)
        self.assertTrue({c["ingredient"] for c in CROPS.values()} <= market_catalog().keys())

    def test_sow_invalid_or_occupied_plot_is_atomic(self):
        for index in (True, False, 1.0, -1, 3, None, "1", []):
            self.rejected(self.world.sow, index, "moon")
            self.rejected(self.world.reap, index)
        for kind in ([], 1, None, "fake"):
            self.rejected(self.world.sow, 1, kind)
        self.world.sow(1, "ember")
        self.rejected(self.world.sow, 1, "star")
        self.rejected(self.world.reap, 1)
        self.rejected(self.world.claim, "garden")

    def test_harvest_progress_persists_past_log_rollover(self):
        for cycle, kind in enumerate(("moon", "moon", "star", "ember")):
            self.world.sow(2, kind)
            self.advance(2)
            saved = self.world.dump()
            self.world = World.load(saved)
            self.assertEqual(self.world.dump(), saved)
            self.advance(30)
            if cycle < 3:
                self.rejected(self.world.claim, "herbarium")
            self.world.reap(2)
        self.assertEqual(self.world.harvests, {"moon": 2, "ember": 1, "star": 1})
        self.world.install("physical", "backup")
        self.world.set_power("physical", False)
        self.advance(2)
        for i in range(LOG_LIMIT + 10):
            self.world.set_device("physical", "backup", bool(i % 2))
        self.assertEqual(len(self.world.incidents), LOG_LIMIT)
        self.assertTrue(all(entry["type"] == "set_device" for entry in self.world.incidents))
        self.world = World.load(self.world.dump())
        for contract, reward in (("garden", 25), ("herbarium", 75), ("mechanic", 30), ("watch", 45)):
            self.assertEqual(self.world.claim(contract), reward)
            self.world = World.load(self.world.dump())
            self.rejected(self.world.claim, contract)

    def test_equipment_validation_and_single_purchase(self):
        for room, device in [("missing", "backup"), (None, "backup"), ("physical", "bad"), ("spectral", [])]:
            self.rejected(self.world.install, room, device)
        self.rejected(self.world.set_device, "physical", "backup", True)
        self.rejected(self.world.claim, "mechanic")
        self.world.credits = DEVICES["feeder"]["cost"]
        self.assertEqual(self.world.install("physical", "feeder"), DEVICES["feeder"]["cost"])
        self.assertEqual(self.world.credits, 0)
        self.rejected(self.world.install, "physical", "feeder")
        self.rejected(self.world.install, "spectral", "cleaner")
        self.rejected(self.world.set_device, "physical", "feeder", 1)
        self.world.set_device("physical", "feeder", False)
        self.world.set_device("physical", "feeder", True)
        self.assertEqual(self.world.credits, 0)
        self.rejected(self.world.claim, "watch")

    def test_thresholds_are_bounded_and_reset_without_time_or_cost(self):
        w = self.world
        for room, device in [("missing", "backup"), ("physical", "unknown"), ("physical", "feeder")]:
            self.rejected(w.set_threshold, room, device, 35)
        for key in DEVICES:
            w.install("physical", key)
        w.set_device("physical", "feeder", False)
        initial = w.dump()
        for key, spec in DEVICES.items():
            w.set_threshold("physical", key, spec["defaultThreshold"])
            self.assertEqual(w.dump(), initial)
        for key, value in [("backup", True), ("backup", 0), ("backup", 3), ("backup", 1.0),
                           ("cleaner", "35"), ("cleaner", 25), ("feeder", 20),
                           ("feeder", None), ("feeder", []), ("feeder", 35.0)]:
            self.rejected(w.set_threshold, "physical", key, value)
        credits = w.credits
        w.set_threshold("physical", "feeder", 50)
        changed = w.dump()
        w.set_threshold("physical", "feeder", 50)
        self.assertEqual(w.dump(), changed)
        self.assertEqual(w.incidents[-1]["threshold"], 50)
        self.assertEqual(w.incidents[-1]["type"], "set_threshold")
        w.set_threshold("physical", "feeder", 35)
        self.assertEqual(w.devices["physical"]["feeder"], {"enabled": False, "uses": 0, "last": None})
        self.assertEqual((w.cycles, w.credits), (0, credits))
        self.rejected(w.claim, "watch")

    def test_two_outages_and_care_thresholds_resolve_independently_on_the_same_clock(self):
        w = self.world
        w.build_habitat("Galerie", "biped")
        a, b = self.resident(), self.resident("Galerie")
        for room in ("physical", "Galerie"):
            for device in DEVICES:
                w.install(room, device)
            w.set_power(room, False)
        for key, value in (("backup", 1), ("feeder", 50), ("cleaner", 20)):
            w.set_threshold("physical", key, value)
        for entity in w.entities.values():
            entity.satiety, entity.contamination = 51, 19
        w = World.load(w.dump())
        w.tick()
        self.assertTrue(w.power["physical"])
        self.assertFalse(w.power["Galerie"])
        # Exactly 50% is still above the feeding trigger, 20% is already dirty.
        self.assertEqual((w.entities[a].satiety, w.entities[a].contamination), (50, 0))
        self.assertEqual((w.entities[b].satiety, w.entities[b].contamination), (50, 20))
        w.tick()
        self.assertTrue(w.power["Galerie"])
        self.assertEqual((w.entities[a].satiety, w.entities[a].contamination), (99, 1))
        self.assertEqual((w.entities[b].satiety, w.entities[b].contamination), (49, 21))
        actual = [(e["cycle"], e["habitat"], e["type"]) for e in w.incidents[-4:]]
        self.assertEqual(actual, [(1, "physical", "backup"), (1, "physical", "cleaner"),
                                  (2, "Galerie", "backup"), (2, "physical", "feeder")])

    def test_devices_follow_room_and_require_power(self):
        uid = self.resident()
        self.world.build_habitat("Galerie", "biped")
        for device in ("feeder", "cleaner"):
            self.world.install("Galerie", device)
        self.world.entities[uid].satiety = 36
        self.world.entities[uid].contamination = 33
        self.advance(2)
        self.assertEqual(self.world.entities[uid].meals, 0)
        self.assertEqual(self.world.entities[uid].contamination, 35)
        self.world.transfer(uid, "Galerie")
        self.world.set_power("Galerie", False)
        self.advance(1)
        self.assertEqual(self.world.entities[uid].meals, 0)
        self.assertEqual(self.world.entities[uid].contamination, 36)
        self.world.set_power("Galerie", True)
        self.world.depart("frost")
        self.advance(1)
        self.world = World.load(self.world.dump())
        self.assertEqual(self.world.entities[uid].satiety, 82)
        self.assertEqual(self.world.entities[uid].meals, 1)
        self.assertEqual(self.world.entities[uid].contamination, 0)
        for device in ("feeder", "cleaner"):
            self.assertEqual(self.world.devices["Galerie"][device], {"enabled": True, "uses": 1, "last": 4})
        self.advance(1)
        self.assertEqual(self.world.entities[uid].meals, 1)
        self.assertEqual(self.world.entities[uid].contamination, 1)

    def test_backup_prevents_escape_but_disabled_relay_allows_escape(self):
        uid = self.resident()
        self.world.install("physical", "backup")
        self.world.set_power("physical", False)
        self.advance(1)
        self.assertFalse(self.world.power["physical"])
        self.world = World.load(self.world.dump())
        self.advance(2)
        self.assertTrue(self.world.power["physical"])
        self.assertEqual(self.world.outages["physical"], 0)
        self.assertFalse(self.world.entities[uid].escaped)
        self.world.set_device("physical", "backup", False)
        self.world.set_power("physical", False)
        self.world = World.load(self.world.dump())
        self.advance(5)
        self.assertTrue(self.world.entities[uid].escaped)
        self.assertEqual(self.world.devices["physical"]["backup"]["uses"], 1)
        self.world.set_power("physical", True)
        self.world.transfer(uid, "physical")
        types = [entry["type"] for entry in self.world.incidents]
        self.assertEqual(types, ["install", "outage", "backup", "set_device", "outage", "escape", "restored", "recovery"])
        self.assertEqual(self.world.incidents[-1]["entity"], uid)

    def test_contamination_alert_sent_only_on_threshold_crossing(self):
        uid = self.resident()
        self.advance(80)
        self.assertEqual(len(self.world.incidents), 1)
        self.assertEqual(self.world.incidents[0]["cycle"], 60)
        self.assertEqual(self.world.incidents[0]["type"], "contamination")
        self.assertEqual(self.world.incidents[0]["entity"], uid)
        self.world.clean("physical")
        self.advance(20)
        self.assertEqual(self.world.incidents[-1]["cycle"], 100)
