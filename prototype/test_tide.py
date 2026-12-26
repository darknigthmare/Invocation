"""Glass Tides shares sealed stock and open vials with the Creuset."""
import unittest

from astral import ASTRAL
from cli import G
from simulation import Genome
from tide import cast, preview
from tide_trace import sample
from world import World


class TideTests(unittest.TestCase):
    def setUp(self):
        self.w = World({"MIN-001": 4, "MIN-002": 5, "LIQ-001": 2, "LIQ-002": 2, "LIQ-003": 6})
        self.request = dict(ichor=50, turns=4, path=sample("ring"), seed=42)

    def rejected(self, **changes):
        previous = self.w.dump()
        with self.assertRaises(ValueError):
            self.w.tide_cast(**{**self.request, **changes})
        self.assertEqual(self.w.dump(), previous)

    def test_ring_replay_uses_the_motif_but_keeps_an_independent_path(self):
        uid = self.w.tide_cast(**self.request)
        e = self.w.entities[uid]
        self.request["path"][0][0] = 0
        self.assertEqual(e.tide["path"], sample("ring"))
        self.assertEqual(e.genome, Genome("AQU-105", "serpentine", 4996158004835170179, 1.0, 7))
        self.assertEqual(e.anatomy, dict(head="hooded", arms=0, legs=0, eyes=2, tail="long",
                                         surface="spectral", palette="violet", scale_percent=100))
        self.assertEqual(e.personality, "solitary")
        self.assertEqual(self.w.power_profile(uid), ["ABL-AQU-1", "ABL-AQU-5", "ABL-AQU-4"])
        reverse = self.w.tide_cast(50, 4, sample("ring")[::-1], 42)
        self.assertNotEqual(uid, reverse)
        self.assertEqual(e.genome, self.w.entities[reverse].genome)
        self.assertNotEqual(e.tide["path"], self.w.entities[reverse].tide["path"])
        for field, value in (("seed", -42), ("path", sample("eight")), ("turns", 3), ("ichor", 51)):
            genome, *_ = cast(**{**self.request, "path": sample("ring"), field: value})
            self.assertNotEqual(genome.seed, e.genome.seed)

    def test_palette_scale_eyes_and_first_immersion_penalty(self):
        for ichor, palette in ((20, "verdigris"), (44, "verdigris"), (45, "violet"),
                               (55, "violet"), (56, "ember"), (80, "ember")):
            for n in range(9):
                for motif, scale, eyes in (("ring", 100, 2), ("eight", 125, 4)):
                    a, p = preview(ichor, n, motif)
                    self.assertEqual(p, abs(n - 4) * 10)
                    self.assertEqual((a["palette"], a["scale_percent"], a["eyes"]), (palette, scale, eyes))
                    self.assertEqual(a["tail"], "long" if 3 <= n <= 5 else "spined")
        for seed in (-(2**63), 2**64 - 1):
            genome, _, _, recipe = cast(80, 8, sample("eight"), seed)
            self.assertEqual((genome.stability, recipe["pollution"], recipe["seed"]), (.6, 40, str(seed)))

    def test_invalid_or_incomplete_recipe_cannot_open_one_of_two_vials(self):
        for value in (None, True, 50.0, "50", [], 19, 81):
            self.rejected(ichor=value)
        for value in (None, False, 4.0, "4", [], -1, 9):
            self.rejected(turns=value)
        for value in (None, False, 42.0, "42", 2**64, -(2**63)-1):
            self.rejected(seed=value)
        for path in (None, [], sample("ring")[:30], [[1, 2]]*9, sample("eight")*4):
            self.rejected(path=path)
        for key in ("MIN-001", "LIQ-001", "LIQ-002"):
            amount = self.w.inventory.pop(key)
            self.rejected()
            self.w.inventory[key] = amount
        self.w.depart("inferno")
        self.rejected()
        self.w.return_home()
        self.w.enabled_packs.clear()
        self.rejected()

    def test_creuset_and_tide_can_share_both_remnants_to_the_last_ml(self):
        w = self.w
        for liquid, dose in (("LIQ-001", 60), ("LIQ-002", 40)):
            w.distill(liquid, dose, ASTRAL["points"], 42)
        self.assertEqual(w.vials, {"LIQ-001": 40, "LIQ-002": 60})
        w.tide_cast(41, 5, sample("eight"), 0)
        self.assertEqual(w.vials, {"LIQ-001": 99, "LIQ-002": 1})
        self.assertEqual((w.inventory["LIQ-001"], w.inventory["LIQ-002"]), (0, 1))
        w.tide_cast(79, 4, sample("ring"), 1)
        self.assertEqual(w.vials, {"LIQ-001": 20, "LIQ-002": 80})
        self.rejected(ichor=21)
        w.incidents.clear()
        w = World.load(w.dump())
        w.tide_cast(20, 0, sample("eight"), 2)
        self.assertEqual(w.vials, {"LIQ-001": 0, "LIQ-002": 0})
        self.assertEqual((w.inventory["LIQ-001"], w.inventory["LIQ-002"]), (0, 0))
        self.assertEqual((w.inventory["MIN-001"], w.inventory["MIN-002"]), (1, 3))
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_airlock_reserves_but_does_not_apply_pollution_before_the_commit(self):
        w = self.w
        uid = w.tide_cast(70, 1, sample("eight"), 42)
        w.build_habitat("Bassin", "serpentine")
        w.build_habitat("Lagon", "serpentine")
        for attempt in range(2):
            w.mirror_open(uid, "Bassin")
            for probe in ("pulse", "prism"):
                w.mirror_probe(probe)
            self.assertTrue(w.mirror_choose(w.entities[uid].genome.seed % 2))
            for step in (1, 2, 3):
                self.assertEqual(w.mirror_advance(), step)
                w = World.load(w.dump())
                self.assertFalse(w.tide_placed(uid))
                self.assertEqual(w.entities[uid].contamination, 0)
            if attempt == 0:
                w.mirror_cancel()
        w.set_power("Bassin", False)
        with self.assertRaises(ValueError):
            w.mirror_advance()
        w.set_power("Bassin", True)
        self.assertEqual(w.mirror_advance(), 4)
        self.assertTrue(w.tide_placed(uid))
        self.assertEqual(w.entities[uid].contamination, 30)
        w.entities[uid].clean()
        w.transfer(uid, "Lagon")
        self.assertEqual(w.entities[uid].contamination, 0)
        self.assertEqual(sum(r["type"] == "tide_pollution" for r in w.incidents), 1)

    def test_contamination_cap_and_no_recharge_after_escape_or_recall(self):
        w = self.w
        uid = w.tide_cast(50, 0, sample("ring"), 0)
        w.entities[uid].contamination = 75
        with self.assertRaises(ValueError):
            w.transfer(uid, "physical")
        self.assertFalse(w.tide_placed(uid))
        w.build_habitat("Bassin", "serpentine")
        w.transfer(uid, "Bassin")
        self.assertEqual(w.entities[uid].contamination, 100)
        self.assertEqual(w.incidents[-1]["contamination"], 25)
        for _ in range(3):
            w.entities[uid].clean()
            bond = w.bond_status(uid)
            w.offer(uid, bond["request"], bond["step"])
        w.set_power("Bassin", False)
        for _ in range(3):
            w.tick()
        self.assertTrue(w.entities[uid].escaped)
        self.assertTrue(w.tide_placed(uid))
        w.recall(uid)
        w.incidents.clear()
        w = World.load(w.dump())
        self.assertTrue(w.tide_placed(uid))
        w.set_power("Bassin", True)
        w.transfer(uid, "Bassin")
        self.assertEqual(w.entities[uid].contamination, 2)

    def test_only_brewed_rays_unlock_the_single_reward(self):
        w = self.w
        classic = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="AQU-105")
        self.assertEqual(w.entities[classic].genome.version, 5)
        self.assertIsNone(w.entities[classic].tide)
        with self.assertRaises(ValueError):
            w.claim("tide")
        uid = w.tide_cast(55, 2, sample("ring"), 100)
        w.build_habitat("Bassin", "serpentine")
        w.transfer(uid, "Bassin")
        w.mutate(uid, "eyes", 4)
        w.attune(uid)
        for ring, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        w.build_habitat("Lagon", "serpentine")
        w.transfer(echo, "Lagon")
        w.mutate(echo, "tail", "long")
        w.mutate(uid, "eyes", 2)
        child = w.hybridize(uid, echo, 9)
        w.incidents.clear()
        revived = World.load(w.dump())
        self.assertEqual([u for u, e in revived.entities.items() if e.tide], [uid])
        self.assertEqual(revived.entities[echo].contamination, 0)
        self.assertEqual(revived.entities[child].genome.version, 3)
        self.assertEqual(revived.vials, {"LIQ-001": 45, "LIQ-002": 55})
        self.assertEqual(revived.claim("tide"), 85)
        with self.assertRaises(ValueError):
            World.load(revived.dump()).claim("tide")
