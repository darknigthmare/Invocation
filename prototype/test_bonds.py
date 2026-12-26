"""Conversations follow an individual across care, outages and recalls."""
import unittest
from copy import deepcopy

from bonds import CHARMS
from cli import G
from world import World


class BondTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"MIN-001": 8, "LIQ-002": 3, "LIQ-003": 3}, credits=0)

    def resident(self, family="INF-3", room="physical", seed=42):
        uid = self.world.summon(G, {"MIN-001": 1}, seed, experimental=True, archetype=family)
        if room is not None:
            self.world.transfer(uid, room)
        return uid

    def advance(self, hours):
        for _ in range(hours):
            self.world.tick()

    def reload(self):
        saved = self.world.dump()
        self.world = World.load(saved)
        self.assertEqual(self.world.dump(), saved)

    def reject(self, operation, *args):
        saved = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), saved)

    def answer(self, uid):
        status = self.world.bond_status(uid)
        self.assertIn(status["request"], CHARMS)
        return self.world.offer(uid, status["request"], status["step"])

    def charge(self, uid):
        chosen = []
        for n in range(3):
            status = self.world.bond_status(uid)
            self.assertEqual(status["progress"], n)
            chosen.append(status["request"])
            self.assertEqual(self.answer(uid), "bonded" if n == 2 else "correct")
        self.assertEqual(set(chosen), set(CHARMS))
        self.assertTrue(self.world.bond_status(uid)["ready"])

    def test_needs_can_override_every_temperament_and_clues_are_explicit(self):
        uid = self.resident()
        e = self.world.entities[uid]
        seen = set()
        for temperament in ("curious", "solitary", "docile", "territorial"):
            e.personality = temperament
            for energy, stimulation, stress, charm, word in (
                (0, 100, 0, "moon", "lune"), (100, 0, 0, "feather", "plume"), (100, 100, 100, "sun", "soleil"),
            ):
                e.energy, e.stimulation, e.stress = energy, stimulation, stress
                status = self.world.bond_status(uid)
                self.assertEqual(status["request"], charm)
                self.assertIn(word, status["clue"])
                self.assertEqual(status, World.load(self.world.dump()).bond_status(uid))
                seen.add(status["clue"])
        self.assertEqual(len(seen), 12)
        self.assertEqual(self.world.bonds, {})

    def test_error_preserves_progress_and_pins_request_through_an_interruption(self):
        uid = self.resident()
        w = self.world
        self.assertEqual(self.answer(uid), "correct")
        status = w.bond_status(uid)
        before = deepcopy(w.entities[uid])
        wrong = status["last"]
        self.assertEqual(w.offer(uid, wrong, 1), "wrong")
        self.assertEqual(w.entities[uid], before)
        self.assertFalse(w.bond_status(uid)["accepted"])
        self.assertTrue(w.bond_status(uid)["reaction"])
        self.assertEqual(w.bond_status(uid)["progress"], 1)
        saved = w.dump()
        self.assertEqual(w.offer(uid, wrong, 1), "wrong")
        self.assertEqual(w.dump(), saved)
        self.reload()
        self.advance(25)
        after = self.world.bond_status(uid)
        self.assertEqual(after["clue"], status["clue"])
        self.assertEqual(after["last"], wrong)
        self.assertEqual(self.answer(uid), "correct")
        self.assertTrue(self.world.bond_status(uid)["accepted"])

    def test_three_distinct_care_effects_once_without_spending_or_sealing(self):
        uid = self.resident()
        w = self.world
        w.start_breach("physical")
        w.isolate_breach("physical")
        w.press_symbol("physical", w.breaches["physical"]["target"][0])
        before = deepcopy(w.breaches)
        e = w.entities[uid]
        e.energy, e.stimulation, e.stress, e.trust = 30, 40, 35, 44
        w.inventory.clear()
        self.charge(uid)
        self.assertEqual((e.energy, e.stimulation, e.stress, e.trust), (50, 65, 20, 53))
        self.assertEqual(set(e.memory), {"slept", "played", "care_received"})
        self.assertEqual((w.credits, w.inventory, w.cycles, w.sealed), (0, {}, 0, 0))
        self.assertEqual(before, w.breaches)
        self.assertEqual([ev["type"] for ev in w.incidents[-3:]], ["offer", "offer", "bond"])
        self.reject(w.offer, uid, "moon", 3)
        self.reject(w.recall, uid)
        self.reject(w.claim, "warden")

    def test_limits_and_repeat_clicks_include_boolean_steps(self):
        uid = self.resident(room=None)
        w = self.world
        self.assertIsNone(w.bond_status(uid)["request"])
        self.reject(w.offer, uid, "sun", 0)
        w.transfer(uid, "physical")
        for value in (None, {}, [], "unknown", True):
            self.reject(w.offer, value, "moon", 0)
            self.reject(w.recall, value)
            self.reject(w.offer, uid, value, 0)
        for value in (False, True, 0.0, "0", -1, 1, None, {}):
            self.reject(w.offer, uid, "moon", value)
        w.set_power("physical", False)
        self.reject(w.offer, uid, "sun", 0)
        w.set_power("physical", True)
        e = w.entities[uid]
        e.stimulation, e.energy, e.stress, e.trust = 99, 99, 1, 99
        e.memory = ["fed"] * 32
        first = w.bond_status(uid)["request"]
        self.answer(uid)
        self.reject(w.offer, uid, first, 0)
        self.reject(w.offer, uid, "sun", True)
        self.answer(uid)
        self.answer(uid)
        self.assertEqual((e.stimulation, e.energy, e.stress, e.trust), (100, 100, 0, 100))
        self.assertEqual(len(e.memory), 32)

    def test_recall_returns_only_the_fugitive_and_requires_a_new_series(self):
        uid = self.resident()
        other = self.resident("SPE-1", "spectral")
        self.charge(uid)
        self.answer(other)
        self.world.start_breach("physical")
        self.world.set_power("physical", False)
        self.world.set_power("spectral", False)
        self.advance(3)
        self.reload()
        w = self.world
        escaped = deepcopy(w.entities[other])
        before = deepcopy(w.breaches)
        self.reject(w.recall, other)
        self.reject(w.offer, other, "moon", 1)
        w.depart("inferno")
        self.reject(w.recall, uid)
        w.return_home()
        self.assertEqual(w.recall(uid), uid)
        self.assertFalse(w.entities[uid].escaped)
        self.assertIsNone(w.entities[uid].habitat)
        self.assertEqual(w.entities[uid].behavior, "awaiting_transfer")
        self.assertEqual(w.entities[other], escaped)
        self.assertEqual(w.bond_status(other)["progress"], 1)
        self.assertEqual(w.breaches, before)
        self.assertFalse(w.power["physical"])
        self.assertEqual(w.incidents[-1]["type"], "recall")
        self.reject(w.recall, uid)
        w.incidents.clear()
        self.reload()
        w = self.world
        bond = w.bond_status(uid)
        self.assertTrue(bond["bonded"])
        self.assertFalse(bond["ready"])
        self.assertEqual((bond["step"], bond["progress"], bond["recalls"]), (3, 0, 1))
        self.assertEqual(w.claim("bond"), 55)
        w.set_power("physical", True)
        w.transfer(uid, "physical")
        self.reject(w.offer, uid, w.bond_status(uid)["request"], 0)
        self.charge(uid)
        self.assertEqual(w.bond_status(uid)["step"], 6)
        w.set_power("physical", False)
        self.advance(3)
        w.recall(uid)
        self.reload()
        self.assertEqual(self.world.bond_status(uid)["recalls"], 2)
        self.reject(self.world.claim, "bond")
        self.assertEqual(self.world.credits, 55)

    def test_pack_filter_hides_dialogue_and_prevents_offers_or_recall(self):
        self.world.set_pack("DLC01", True)
        uid = self.resident("DLC01-A1")
        self.answer(uid)
        status = self.world.bond_status(uid)
        self.world.set_pack("DLC01", False)
        self.reload()
        w = self.world
        hidden = w.bond_status(uid)
        self.assertEqual((hidden["request"], hidden["clue"], hidden["reaction"]), (None, "", ""))
        self.reject(w.offer, uid, status["request"], 1)
        w.set_pack("DLC01", True)
        self.assertEqual(w.bond_status(uid), status)
        self.answer(uid)
        self.answer(uid)
        w.set_power("physical", False)
        self.advance(3)
        w.set_pack("DLC01", False)
        self.reject(w.recall, uid)
        w.set_pack("DLC01", True)
        self.assertEqual(w.recall(uid), uid)

    def test_transfer_keeps_the_link_but_echo_and_hybrid_start_anew(self):
        w = self.world
        source = self.resident()
        self.charge(source)
        w.build_habitat("Atelier", "biped")
        w.transfer(source, "Atelier")
        w.attune(source)
        for i, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(i, 1)
        echo = w.restore_echo()
        w.transfer(echo, "physical")
        child = w.hybridize(source, echo, 2)
        self.assertTrue(w.bond_status(source)["ready"])
        for uid in (echo, child):
            self.assertEqual(w.bond_status(uid)["step"], 0)
            self.assertFalse(w.bond_status(uid)["bonded"])
