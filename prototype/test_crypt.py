"""Echo seals, resource accounting, progression and independent identities."""
import unittest
from copy import deepcopy

from estate import CRYPT
from world import Entity, World


class CryptTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"MIN-001": 8, "LIQ-002": 3, "LIQ-003": 6, "POU-004": 2})

    def summon(self, archetype="INF-3", seed=42):
        return self.world.summon(["origin", "form", "stability"], {"MIN-001": 1}, seed,
                                 experimental=True, archetype=archetype)

    def seal(self, uid, room="physical"):
        self.world.transfer(uid, room)
        self.world.attune(uid)
        for ring, count in enumerate(self.world.crypt["target"]):
            for _ in range(count):
                self.world.turn_ring(ring, 1)
        self.assertTrue(self.world.seal_ready)

    def rejected(self, operation, *args):
        before = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), before)

    def test_alignment_is_persistent_deterministic_and_free_to_cancel(self):
        uid = self.summon()
        self.world.transfer(uid, "physical")
        before = deepcopy(self.world)
        self.world.attune(uid)
        target = self.world.crypt["target"]
        self.assertEqual(len(set(target)), 3)
        self.assertTrue(all(0 < index < len(CRYPT["symbols"]) for index in target))
        self.world.turn_ring(1, -1)
        self.assertEqual(self.world.crypt["rings"], [0, 5, 0])
        self.world = World.load(self.world.dump())
        self.world.turn_ring(1, 1)
        self.assertEqual(self.world.crypt["rings"], [0, 0, 0])
        self.assertEqual(self.world.crypt["target"], target)
        self.world.release_seal()
        self.assertIsNone(self.world.crypt)
        self.assertEqual(self.world.inventory, before.inventory)
        self.assertEqual(self.world.entities, before.entities)
        self.assertEqual(self.world.credits, before.credits)
        self.assertEqual([e["type"] for e in self.world.incidents], ["attune", "release_seal"])
        self.world.attune(uid)
        self.assertEqual(self.world.crypt["target"], target)

    def test_invalid_requests_are_atomic(self):
        uid = self.summon()
        for key in ("missing", [], None, uid):
            self.rejected(self.world.attune, key)
        self.rejected(self.world.turn_ring, 0, 1)
        self.rejected(self.world.release_seal)
        self.rejected(self.world.restore_echo)
        self.world.transfer(uid, "physical")
        self.world.attune(uid)
        self.rejected(self.world.attune, uid)
        for ring in (-1, 3, False, 1.0, [], "0"):
            self.rejected(self.world.turn_ring, ring, 1)
        for step in (0, 2, -2, True, 1.0, [], "1"):
            self.rejected(self.world.turn_ring, 0, step)
        self.rejected(self.world.restore_echo)
        self.rejected(self.world.claim, "echo")

    def test_recheck_source_and_permit_release_even_after_escape(self):
        uid = self.summon()
        self.seal(uid)
        self.world.set_power("physical", False)
        self.rejected(self.world.restore_echo)
        for _ in range(3):
            self.world.tick()
        self.assertTrue(self.world.entities[uid].escaped)
        self.world.set_power("physical", True)
        self.rejected(self.world.restore_echo)
        self.world.release_seal()
        self.rejected(self.world.attune, uid)
        self.seal(uid)
        self.assertIsNotNone(self.world.restore_echo())

    def test_disabling_pack_preserves_seal_and_blocks_generation(self):
        self.world.set_pack("DLC01", True)
        uid = self.summon("DLC01-A1")
        self.seal(uid)
        self.world.set_pack("DLC01", False)
        self.world = World.load(self.world.dump())
        self.rejected(self.world.restore_echo)
        self.assertTrue(self.world.seal_ready)
        self.world.release_seal()
        self.rejected(self.world.attune, uid)
        self.world.set_pack("DLC01", True)
        self.seal(uid)
        echo = self.world.restore_echo()
        self.assertEqual(self.world.entities[echo].genome.family, "DLC01-A1")

    def test_only_appearance_is_restored_and_future_changes_are_independent(self):
        uid = self.summon()
        self.seal(uid)
        self.world.rename(uid, "Iris")
        self.world.annotate(uid, "Souvenir de l’atelier")
        self.world.interact(uid, "feed")
        for _ in range(10):
            self.world.tick()
        original = self.world.entities[uid]
        self.assertGreater(original.products, 0)
        eyes = original.anatomy["eyes"]
        self.world.mutate(uid, "eyes", 4 if eyes == 2 else 2)
        before = deepcopy(original)
        stock = self.world.inventory.copy()
        echo = self.world.restore_echo()
        self.assertNotEqual(uid, echo)
        self.assertEqual(original, before)
        expected = Entity(original.genome, anatomy=original.anatomy, personality=original.personality, echo_of=uid)
        self.assertEqual(self.world.entities[echo], expected)
        self.assertIsNot(self.world.entities[echo].anatomy, original.anatomy)
        for key, amount in CRYPT["ingredients"].items():
            stock[key] -= amount
        self.assertEqual(self.world.inventory, stock)
        self.rejected(self.world.restore_echo)
        self.rejected(self.world.transfer, echo, "spectral")
        self.rejected(self.world.transfer, echo, "physical")
        self.world.build_habitat("Galerie", "biped")
        self.world.transfer(echo, "Galerie")
        self.world.mutate(echo, "eyes", eyes)
        self.assertEqual(original, before)
        self.world.incidents.clear()
        self.world = World.load(self.world.dump())
        self.rejected(self.world.attune, echo)
        self.rejected(self.world.attune, uid)
        self.assertEqual(self.world.claim("echo"), 50)
        self.world = World.load(self.world.dump())
        self.rejected(self.world.claim, "echo")

    def test_insufficient_components_leave_aligned_seal_retryable(self):
        uid = self.summon()
        self.seal(uid)
        self.world.inventory["LIQ-002"] = 0
        self.rejected(self.world.restore_echo)
        self.world.inventory["LIQ-002"] = 1
        self.world.turn_ring(2, 1)
        self.rejected(self.world.restore_echo)
        self.world.turn_ring(2, -1)
        echo = self.world.restore_echo()
        self.assertEqual(self.world.inventory["LIQ-002"], 0)
        event = self.world.incidents[-1]
        self.assertEqual((event["type"], event["source"], event["entity"]), ("restore_echo", uid, echo))

    def test_echo_of_hatched_or_hybrid_resident_has_its_own_origin(self):
        self.world.incubate("INF-3", 42)
        for _ in range(15):
            self.world.tick()
        first = self.world.hatch()
        self.seal(first)
        echo = self.world.restore_echo()
        self.assertEqual(self.world.hatches, 1)
        self.assertIsNone(self.world.entities[echo].egg_seed)
        second = self.summon(seed=43)
        self.world.build_habitat("A", "biped")
        self.world.transfer(second, "A")
        child = self.world.hybridize(first, second, 18)
        self.world.build_habitat("B", "biped")
        self.seal(child, "B")
        restored = self.world.restore_echo()
        self.assertEqual(self.world.entities[restored].echo_of, child)
        self.assertEqual(self.world.entities[restored].parents, [])
        self.assertEqual(self.world.entities[child].parents, sorted([first, second]))
