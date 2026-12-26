"""Identity checks reserve an enclosure without moving or copying a resident."""
import unittest
from copy import deepcopy

from cli import G
from mirror import evidence, status
from world import World


class MirrorTests(unittest.TestCase):
    def setUp(self):
        self.w = World({"MIN-001": 9}, credits=0)

    def resident(self, family="INF-3"):
        return self.w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype=family)

    def reject(self, action, *args):
        before = self.w.dump()
        with self.assertRaises(ValueError):
            action(*args)
        self.assertEqual(self.w.dump(), before)

    def identify(self):
        w = self.w
        w.mirror_probe("prism")
        w.mirror_probe("pulse")
        readings = status(w.mirror, w.entities[w.mirror["uid"]].genome.seed)
        self.assertTrue(w.mirror_choose(readings["readings"].index(readings["target"])))

    def test_decoy_differs_on_both_channels_across_full_period(self):
        cases = set()
        for seed in [*range(144), 2**64 - 1]:
            side, target, decoy = evidence(seed)
            for sample in target, decoy:
                self.assertIn(sample["symbol"], range(4))
                self.assertIn(sample["beats"], range(2, 5))
            self.assertNotEqual(target["symbol"], decoy["symbol"])
            self.assertNotEqual(target["beats"], decoy["beats"])
            cases.add((side, *target.values(), *decoy.values()))
        self.assertEqual(len(cases), 144)
        for seed in (-1, 2**64, True, 1.0, "0"):
            with self.assertRaises(ValueError):
                evidence(seed)

    def test_reservation_excludes_only_subject_and_destination(self):
        w = self.w
        uid, other = self.resident(), self.resident()
        w.build_habitat("Atelier", "biped")
        w.build_habitat("Salon", "biped")
        w.transfer(uid, "physical")
        self.reject(w.mirror_open, other, "physical")
        self.reject(w.mirror_open, uid, "spectral")
        w.mirror_open(uid, "Atelier")
        self.reject(w.mirror_open, other, "Salon")
        self.reject(w.transfer, uid, "Salon")
        self.reject(w.transfer, other, "Atelier")
        w.transfer(other, "Salon")
        self.identify()
        for step in (1, 2, 3):
            self.assertEqual(w.mirror_advance(), step)
            self.w = w = World.load(w.dump())
            self.assertEqual(w.entities[uid].habitat, "physical")
            self.assertEqual(w.mirror["stage"], "crossing")
            self.assertEqual(w.reports, {})
            self.reject(w.claim, "mirror")
        self.assertEqual(w.mirror_advance(), 4)
        self.assertEqual(w.entities[uid].habitat, "Atelier")
        self.assertEqual(w.entities[other].habitat, "Salon")
        self.assertIsNone(w.mirror)
        self.assertEqual(set(w.entities), {uid, other})
        self.assertEqual(w.incidents[-1]["type"], "mirror_pass")
        self.reject(w.mirror_advance)
        w.transfer(other, "physical")

    def test_no_guessing_and_wrong_answer_resets_both_probes(self):
        w = self.w
        uid = self.resident()
        for bad in (None, {}, [], "missing", True, 0):
            self.reject(w.mirror_open, bad, "physical")
            self.reject(w.mirror_open, uid, bad)
        w.mirror_open(uid, "physical")
        for bad in (None, {}, [], "other", True, 0):
            self.reject(w.mirror_probe, bad)
        w.mirror_probe("pulse")
        w.mirror_probe("pulse")
        self.reject(w.mirror_choose, 1)
        w.mirror_probe("prism")
        self.reject(w.mirror_advance)
        for bad in (None, {}, [], True, 0.0, "0", -1, 2):
            self.reject(w.mirror_choose, bad)
        side = w.entities[uid].genome.seed % 2
        self.assertFalse(w.mirror_choose(1 - side))
        self.w = w = World.load(w.dump())
        self.assertEqual(w.incidents[-1]["type"], "mirror_miss")
        self.assertEqual((w.mirror["mistakes"], w.mirror["prism"], w.mirror["pulse"]), (1, False, False))
        self.reject(w.mirror_choose, side)
        self.identify()
        self.assertEqual(w.mirror["stage"], "clear")
        self.reject(w.mirror_choose, side)
        self.reject(w.mirror_probe, "prism")
        for _ in range(4):
            w.mirror_advance()
        original = {uid: {"room": "physical", "cycle": 0, "mistakes": 1, "side": side}}
        self.assertEqual(w.reports, original)
        self.assertEqual(w.claim("mirror"), 75)
        w.tick()
        w.interact(uid, "rest")
        before = deepcopy(w.entities[uid])
        w.mirror_open(uid, "physical")
        self.identify()
        for _ in range(4):
            w.mirror_advance()
        self.assertEqual(w.entities[uid], before)
        w.incidents.clear()
        self.w = w = World.load(w.dump())
        self.assertEqual(w.reports, original)
        self.reject(w.claim, "mirror")
        self.assertEqual(w.credits, 75)

    def test_power_loss_and_escape_during_inspection_can_be_recovered(self):
        w = self.w
        uid = self.resident()
        w.transfer(uid, "physical")
        w.set_power("physical", False)
        self.reject(w.mirror_open, uid, "physical")
        w.set_power("physical", True)
        w.mirror_open(uid, "physical")
        self.identify()
        w.mirror_advance()
        w.set_power("physical", False)
        for _ in range(3):
            w.tick()
        self.w = w = World.load(w.dump())
        self.assertTrue(w.entities[uid].escaped)
        self.reject(w.mirror_advance)
        w.set_power("physical", True)
        self.assertEqual([w.mirror_advance() for _ in range(3)], [2, 3, 4])
        self.assertFalse(w.entities[uid].escaped)
        self.assertEqual(w.entities[uid].habitat, "physical")
        self.assertEqual(w.reports[uid]["cycle"], 3)
        self.assertEqual(w.incidents[-2]["type"], "recovery")

    def test_packs_power_and_expedition_pause_or_release_reservation(self):
        w = self.w
        w.set_pack("DLC01", True)
        uid = self.resident("DLC01-A1")
        w.set_pack("DLC01", False)
        self.reject(w.mirror_open, uid, "physical")
        w.set_pack("DLC01", True)
        w.mirror_open(uid, "physical")
        w.depart("void")
        self.reject(w.mirror_cancel)
        self.reject(w.mirror_probe, "prism")
        w.return_home()
        w.set_power("physical", False)
        self.reject(w.mirror_probe, "pulse")
        w.mirror_cancel()
        w.set_power("physical", True)
        w.mirror_open(uid, "physical")
        w.set_pack("DLC01", False)
        self.reject(w.mirror_probe, "pulse")
        w.set_pack("DLC01", True)
        w.mirror_probe("pulse")
        w.mirror_probe("prism")
        w.set_power("physical", False)
        self.reject(w.mirror_choose, 1)
        w.set_power("physical", True)
        self.identify()
        before = deepcopy(w.entities)
        w.mirror_advance()
        w.set_pack("DLC01", False)
        self.w = w = World.load(w.dump())
        self.reject(w.mirror_advance)
        w.mirror_cancel()
        self.assertIsNone(w.mirror)
        self.assertEqual(w.entities, before)
        self.assertEqual(w.reports, {})
        self.reject(w.mirror_cancel)
        self.reject(w.claim, "mirror")
        w.set_pack("DLC01", True)
        w.transfer(uid, "physical")
