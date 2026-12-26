"""Reproducible dragon crowns, finite flasks and independent individuals."""
from copy import deepcopy
import unittest

from astral import ASTRAL, crown, distill
from cli import G
from simulation import Genome
from world import World

POINTS = ASTRAL["points"]


def shifted(distance):
    return [[x + distance, y] for x, y in POINTS]


class AstralTests(unittest.TestCase):
    def setUp(self):
        self.w = World({"MIN-001": 2, "MIN-002": 5, "LIQ-001": 2, "LIQ-002": 2, "LIQ-003": 6})
        self.request = dict(liquid="LIQ-001", dose=60, path=POINTS, seed=42)

    def rejected(self, **changes):
        previous = self.w.dump()
        with self.assertRaises(ValueError):
            self.w.distill(**{**self.request, **changes})
        self.assertEqual(self.w.dump(), previous)

    def test_exact_direction_radius_order_best_hit_and_integer_boundaries(self):
        for delta, score, grade in (
            (0, 100, 3), (13, 90, 3), (14, 89, 2), (37, 70, 2), (38, 69, 1), (120, 0, 1),
        ):
            path = shifted(delta)
            self.assertEqual(crown(path), ("forward", score, grade))
            self.assertEqual(crown(path[::-1]), ("reverse", score, grade))
        # floor(sqrt(13² + 5²)) = 13, even at the 90-point threshold.
        self.assertEqual(crown([[x+13, y+5] for x, y in POINTS]), ("forward", 90, 3))
        samples = []
        for x, y in POINTS:
            samples.extend([[x+90, y], [0, 0], [x, y], [x-60, y]])
        self.assertEqual(crown(samples + [[1000, 1000]] * 280), ("forward", 100, 3))
        self.rejected(path=[[0, 264]] + POINTS[1:])  # d² = 14401 is outside.
        self.rejected(path=POINTS[:3] + POINTS[1:])
        self.rejected(path=POINTS + [POINTS[0]])
        self.rejected(path=POINTS[1:] + POINTS[:1])
        self.rejected(path=POINTS[:1] * 5)

    def test_malformed_inputs_never_change_inventory_or_recipe(self):
        for value in (True, None, [], {}, "60", 60.0, 0, 1, 19, 101):
            self.rejected(dose=value)
        for value in ([], {}, 1, False, None, "MIN-002", "LIQ-003"):
            self.rejected(liquid=value)
        for value in (1.0, False, True, None, "42", 2**64, -(2**63)-1):
            self.rejected(seed=value)
        for value in (None, {}, "rune", POINTS[:4], POINTS + [[0, 0]] * 296):
            self.rejected(path=value)
        for pair in ([0], [2, 1, 2], [False, 50], [10, 0.0], [1001, 5], [-1, 0], ["1", 3], None):
            self.rejected(path=POINTS + [pair])
        self.w.depart("inferno")
        self.rejected()
        self.w.return_home()
        self.w.enabled_packs.clear()
        self.rejected()

    def test_reference_genome_profile_and_replay_near_the_same_crown(self):
        w = self.w
        path = deepcopy(POINTS)
        first = w.distill("LIQ-001", 60, path, 42)
        path[0][0] = 0
        e = w.entities[first]
        self.assertEqual(e.astral["path"], POINTS)
        self.assertEqual(e.genome, Genome("REP-110", "flying", 17391622491408317143, 1.0, 6))
        self.assertEqual(w.power_profile(first), ["ABL-REP-2", "ABL-REP-3", "ABL-REP-4"])
        self.assertEqual(e.anatomy, dict(head="horned", arms=2, legs=2, eyes=4, tail="spined",
                                        wings=4, surface="scaled", palette="ember", scale_percent=100))
        self.assertEqual(e.personality, "solitary")
        second = w.distill("LIQ-001", 60, shifted(13), 42)
        self.assertNotEqual(first, second)
        other = w.entities[second]
        self.assertNotEqual(e.astral["score"], other.astral["score"])
        self.assertEqual((e.genome, e.anatomy, e.personality), (other.genome, other.anatomy, other.personality))
        self.assertEqual(w.power_profile(first), w.power_profile(second))
        reverse = w.distill("LIQ-002", 60, POINTS[::-1], 42)
        self.assertEqual(w.entities[reverse].genome.seed, 7851464777217392138)
        self.assertEqual(w.entities[reverse].anatomy["palette"], "verdigris")
        self.assertEqual(w.entities[reverse].anatomy["tail"], "feathered")
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_effects_of_dose_liquid_seed_direction_and_precision_are_independent(self):
        generated = set()
        for delta, dose, stability, wings, size in (
            (0, 60, 1, 4, 100), (14, 60, .9, 2, 100), (38, 60, .8, 2, 100),
            (0, 49, .89, 4, 75), (0, 50, .90, 4, 100), (0, 70, .90, 4, 100),
            (0, 71, .89, 4, 125), (120, 20, .40, 2, 75), (120, 100, .40, 2, 125),
        ):
            g, a, _, _ = distill("LIQ-001", dose, shifted(delta), 42)
            self.assertEqual((g.stability, a["wings"], a["scale_percent"]), (stability, wings, size))
            self.assertNotIn(g.seed, generated)
            generated.add(g.seed)
        for override in (dict(liquid="LIQ-002"), dict(seed=43), dict(path=POINTS[::-1])):
            g, *_ = distill(**{**self.request, **override})
            self.assertNotIn(g.seed, generated)
            generated.add(g.seed)

    def test_vials_conserve_liquid_across_partial_refills_and_refusals(self):
        w = self.w
        w.distill(**self.request)
        self.assertEqual(w.vials, {"LIQ-001": 40, "LIQ-002": 0})
        self.assertEqual(w.inventory["LIQ-001"], 1)
        w.distill("LIQ-002", 20, POINTS, 42)
        w.distill("LIQ-001", 41, POINTS, 42)
        self.assertEqual(w.vials, {"LIQ-001": 99, "LIQ-002": 80})
        self.assertEqual(w.inventory["LIQ-001"], 0)
        self.rejected(dose=100)
        self.w = w = World.load(w.dump())
        w.distill("LIQ-001", 99, POINTS, 42)
        w.distill("LIQ-002", 80, POINTS, 42)
        self.assertEqual(w.vials, {"LIQ-001": 0, "LIQ-002": 0})
        self.assertEqual(w.inventory["LIQ-002"], 1)
        self.assertEqual(w.inventory["MIN-002"], 0)
        self.rejected(liquid="LIQ-002")
        self.assertEqual([ev["type"] for ev in w.incidents], ["distill"]*5)

    def test_legacy_dragon_retains_v5_and_does_not_unlock_the_creuset_reward(self):
        w = self.w
        uid = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="REP-110")
        self.assertEqual(w.entities[uid].genome, Genome("REP-110", "flying", 4677092847900419350, .807, 5))
        self.assertIsNone(w.entities[uid].astral)
        with self.assertRaises(ValueError):
            w.claim("dragon")
        w.distill(**self.request)
        w.incidents.clear()
        self.assertEqual(w.claim("dragon"), 65)
        revived = World.load(w.dump())
        revived.distill(**self.request)
        with self.assertRaises(ValueError):
            revived.claim("dragon")

    def test_mutated_dragon_echo_and_hybrid_do_not_copy_the_ritual(self):
        w = self.w
        uid = w.distill(**self.request)
        w.build_habitat("Tour", "flying")
        w.build_habitat("Dôme", "flying")
        w.transfer(uid, "Tour")
        w.mutate(uid, "eyes", 2)
        w.attune(uid)
        for ring, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        self.assertEqual(w.entities[echo].anatomy, w.entities[uid].anatomy)
        w.transfer(echo, "Dôme")
        w.mutate(echo, "wings", 2)
        w.mutate(uid, "eyes", 4)
        child = w.hybridize(uid, echo, 3)
        w = World.load(w.dump())
        self.assertEqual(w.entities[uid].anatomy["eyes"], 4)
        self.assertEqual(w.entities[echo].anatomy["eyes"], 2)
        self.assertEqual(w.entities[echo].genome, w.entities[uid].genome)
        self.assertEqual(w.entities[child].genome.version, 3)
        self.assertEqual(w.vials["LIQ-001"], 40)
        self.assertEqual([k for k,e in w.entities.items() if e.astral], [uid])
