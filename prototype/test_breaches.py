"""Voluntary incidents are tied to rooms. No creature or pack can block recovery."""
import unittest

from estate import BREACH, LOG_LIMIT, breach_status, breach_target
from world import World

ROOM = "physical"


class BreachTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"MIN-001": 3}, credits=0)

    def resident(self, habitat=ROOM, family="INF-3"):
        uid = self.world.summon(["origin", "form", "stability"], {"MIN-001": 1}, 42,
                                experimental=True, archetype=family)
        self.world.transfer(uid, habitat)
        return uid

    def advance(self, hours):
        for _ in range(hours):
            self.world.tick()

    def status(self, room=ROOM):
        return breach_status(self.world.breaches[room], self.world.cycles)

    def reload(self):
        saved = self.world.dump()
        self.world = World.load(saved)
        self.assertEqual(self.world.dump(), saved)

    def rejected(self, operation, *args):
        before = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), before)

    def finish(self, room=ROOM):
        pattern = self.status(room)["target"]
        for index in range(self.status(room)["progress"], 3):
            result = self.world.press_symbol(room, pattern[index])
            self.assertEqual(result, "sealed" if index == 2 else "correct")
        self.assertNotIn(room, self.world.breaches)

    def test_isolation_at_hour_zero_prevents_opening_even_when_power_fails(self):
        uid = self.resident()
        self.world.inventory.clear()
        self.world.start_breach(ROOM)
        self.assertEqual(self.status()["remaining"], 3)
        self.world.set_power(ROOM, False)
        self.world.isolate_breach(ROOM)
        self.assertEqual(self.status()["remaining"], 0)
        self.assertEqual(self.world.press_symbol(ROOM, self.status()["target"][0]), "correct")
        self.reload()
        self.advance(12)
        self.assertTrue(self.world.entities[uid].escaped)
        self.assertEqual(self.world.entities[uid].contamination, 2)
        self.assertFalse(self.status()["aggravated"])
        self.assertEqual(self.status()["progress"], 1)
        self.finish()
        self.assertEqual(self.world.credits, 0)
        self.assertEqual(self.world.inventory, {})
        self.assertEqual([e["type"] for e in self.world.incidents], [
            "breach_warning", "outage", "breach_isolated", "escape", "breach_sealed",
        ])
        self.assertFalse(self.world.power[ROOM])

    def test_deadline_crosses_midnight_once_and_manual_cleaning_does_not_seal(self):
        uid = self.resident()
        self.advance(4)
        self.assertEqual(self.world.breaches, {})
        self.world.start_breach(ROOM)
        self.assertEqual(self.status()["deadline"], 7)
        self.advance(2)
        self.reload()
        self.assertEqual((self.status()["phase"], self.status()["remaining"]), ("warning", 1))
        self.assertEqual(self.world.entities[uid].contamination, 6)
        self.advance(1)
        self.assertEqual(self.world.entities[uid].contamination, 27)
        self.assertEqual((self.status()["phase"], self.status()["remaining"]), ("open", 0))
        self.assertTrue(self.status()["aggravated"])
        self.assertEqual(self.world.incidents[-1]["cycle"], 7)
        self.assertEqual(self.world.incidents[-1]["contamination"], 20)
        self.reload()
        self.advance(8)
        self.assertEqual(self.world.entities[uid].contamination, 35)
        self.world.clean(ROOM)
        self.assertEqual(self.status()["phase"], "open")
        self.world.isolate_breach(ROOM)
        self.reload()
        self.assertTrue(self.status()["aggravated"])
        self.finish()
        self.assertEqual(self.world.entities[uid].contamination, 0)
        self.assertEqual([e["type"] for e in self.world.incidents],
                         ["breach_warning", "breach_open", "breach_isolated", "breach_sealed"])

    def test_failures_are_atomic_and_wrong_symbol_resets_only_the_current_puzzle(self):
        w = self.world
        for room in (None, [], {}, True, "unknown", ROOM):
            self.rejected(w.start_breach, room)
            self.rejected(w.isolate_breach, room)
            self.rejected(w.press_symbol, room, 1)
        self.resident()
        w.set_power(ROOM, False)
        self.rejected(w.start_breach, ROOM)
        w.set_power(ROOM, True)
        w.start_breach(ROOM)
        self.rejected(w.start_breach, ROOM)
        self.rejected(w.press_symbol, ROOM, 1)
        w.isolate_breach(ROOM)
        self.rejected(w.isolate_breach, ROOM)
        self.rejected(w.start_breach, ROOM)
        target = self.status()["target"]
        w.press_symbol(ROOM, target[0])
        w.press_symbol(ROOM, target[1])
        self.assertEqual(self.status()["progress"], 2)
        for symbol in (-1, 6, True, 1.0, "0", None, [], {}):
            self.rejected(w.press_symbol, ROOM, symbol)
        self.rejected(w.claim, "warden")
        self.assertEqual(w.press_symbol(ROOM, target[0]), "wrong")
        self.assertEqual(w.incidents[-1]["type"], "breach_wrong")
        self.assertEqual(self.status()["progress"], 0)
        self.assertEqual(self.status()["phase"], "isolated")
        self.assertEqual(self.status()["target"], target)
        self.finish()
        self.rejected(w.press_symbol, ROOM, target[2])
        self.assertEqual((w.sealed, w.cycles, w.credits), (1, 0, 0))

    def test_simultaneous_incidents_follow_rooms_after_transfers(self):
        gallery = "Galerie d’Été"
        w = self.world
        original = self.resident()
        phantom = self.resident("spectral", "SPE-1")
        w.build_habitat(gallery, "biped")
        w.start_breach(ROOM)
        w.start_breach("spectral")
        w.transfer(original, gallery)
        replacement = self.resident()
        w.start_breach(gallery)
        w.transfer(phantom, "spectral")
        w.isolate_breach("spectral")
        w.press_symbol("spectral", self.status("spectral")["target"][0])
        self.advance(3)
        self.assertEqual(w.entities[original].contamination, 23)
        self.assertEqual(w.entities[replacement].contamination, 23)
        self.assertEqual(w.entities[phantom].contamination, 3)
        self.assertEqual(self.status("spectral")["progress"], 1)
        self.assertEqual(self.status(ROOM)["progress"], 0)
        self.finish("spectral")
        w.isolate_breach(ROOM)
        self.finish()
        self.assertEqual(list(w.breaches), [gallery])
        w.start_breach(ROOM)
        w.build_habitat("Refuge", "biped")
        w.transfer(replacement, "Refuge")
        self.advance(3)
        self.assertNotIn("entity", w.incidents[-1])
        self.assertEqual(w.entities[replacement].contamination, 26)
        w.isolate_breach(ROOM)
        self.finish()
        self.assertEqual(w.sealed, 3)

    def test_pack_deactivation_never_blocks_recovery_after_simultaneous_escape(self):
        self.world.set_pack("DLC01", True)
        uid = self.resident(family="DLC01-A1")
        self.world.set_pack("DLC01", False)
        self.rejected(self.world.start_breach, ROOM)
        self.world.set_pack("DLC01", True)
        self.world.start_breach(ROOM)
        self.world.set_pack("DLC01", False)
        self.world.set_power(ROOM, False)
        self.reload()
        self.advance(3)
        self.assertEqual([e["type"] for e in self.world.incidents[-2:]], ["breach_open", "escape"])
        self.assertEqual(self.world.entities[uid].contamination, 22)
        self.world.isolate_breach(ROOM)
        self.finish()
        self.assertFalse(any("DLC01" in e["message"] for e in self.world.incidents))
        self.world.set_power(ROOM, True)
        self.world.set_pack("DLC01", True)
        self.world.transfer(uid, ROOM)
        self.world.start_breach(ROOM)
        self.assertEqual(self.status()["phase"], "warning")

    def test_pulse_respects_contamination_ceiling_alerts_and_automatic_purification(self):
        w = self.world
        uid = self.resident()
        e = w.entities[uid]
        e.contamination = 44
        w.start_breach(ROOM)
        self.advance(3)
        self.assertEqual(e.contamination, 67)
        self.assertEqual(w.incidents[-1]["type"], "contamination")
        w.isolate_breach(ROOM)
        self.finish()
        e.contamination = 96
        w.start_breach(ROOM)
        self.advance(3)
        self.assertEqual(e.contamination, 100)
        self.assertEqual(w.incidents[-1]["contamination"], 2)
        w.isolate_breach(ROOM)
        self.finish()
        w.credits = 65
        w.install(ROOM, "cleaner")
        e.contamination = 12
        w.start_breach(ROOM)
        self.advance(3)
        self.assertEqual(w.incidents[-1]["type"], "cleaner")
        self.assertEqual(e.contamination, 0)
        self.assertEqual(self.status()["phase"], "open")

    def test_determinism_and_single_reward_survive_register_rollover(self):
        patterns = {tuple(breach_target(ROOM, cycle)) for cycle in range(120)}
        self.assertEqual(len(patterns), 120)
        self.assertTrue(all(len(set(p)) == 3 and set(p) <= set(range(len(BREACH["symbols"]))) for p in patterns))
        self.resident()
        for _ in range(2):
            self.world.start_breach(ROOM)
            self.assertEqual(self.status()["target"], breach_target(ROOM, 0))
            self.world.isolate_breach(ROOM)
            self.finish()
        for i in range(LOG_LIMIT):
            self.world.set_power(ROOM, bool(i % 2))
        self.assertTrue(all("breach" not in e["type"] for e in self.world.incidents))
        self.reload()
        self.assertEqual(self.world.sealed, 2)
        self.assertEqual(self.world.claim("warden"), 40)
        self.reload()
        self.rejected(self.world.claim, "warden")
        self.assertEqual(self.world.credits, 40)
