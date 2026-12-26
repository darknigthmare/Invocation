"""Prism timing, independent nests and the INS-105 birth record."""
from itertools import combinations, product
from random import Random
import unittest

from cli import G
from dream import DREAM, advance, validate
from estate import EGGS
from simulation import Genome
from world import World


class DreamTests(unittest.TestCase):
    def setUp(self):
        self.w = World({"ORG-002": 3, "LIQ-003": 6, "MIN-001": 2, "LIQ-002": 1})

    def assert_rejected(self, method, *args):
        previous = self.w.dump()
        with self.assertRaises(ValueError):
            method(*args)
        self.assertEqual(self.w.dump(), previous)

    def test_invalid_actions_never_reserve_a_nest_or_take_a_partial_payment(self):
        w = self.w
        for bad in (None, True, 0.0, -1, 3, "0", {}):
            self.assert_rejected(w.dream_turn, bad)
            self.assert_rejected(w.dream_hatch, bad)
            self.assert_rejected(w.dream_weave, bad, "sun", 42)
            self.assert_rejected(w.dream_weave, 0, bad, 42)
        for seed in (None, False, 0.0, "0", -(2**63) - 1, 2**64):
            self.assert_rejected(w.dream_weave, 0, "moon", seed)
        for key in DREAM["ingredients"]:
            amount = w.inventory.pop(key)
            self.assert_rejected(w.dream_weave, 1, "sun", 42)
            w.inventory[key] = amount
        self.assert_rejected(w.dream_weave, 1, "other", 42)
        self.assert_rejected(w.dream_hatch, 0)
        w.dream_weave(0, "moon", 42)
        self.assert_rejected(w.dream_weave, 0, "star", 42)
        self.assert_rejected(w.dream_hatch, 0)
        self.assert_rejected(w.claim, "dream")
        w.depart("inferno")
        self.assert_rejected(w.dream_weave, 1, "sun", 42)
        self.assert_rejected(w.dream_turn, 1)
        self.assert_rejected(w.dream_hatch, 0)
        w.tick()
        self.assertEqual(w.dream["nests"][0]["step"], 1)

    def test_three_nests_advance_with_the_astral_egg_and_wait_for_manual_hatching(self):
        w = self.w
        w.inventory.update(EGGS["SPE-1"]["ingredients"])
        w.incubate("SPE-1", 42)
        for i, kind in enumerate(("moon", "sun", "star")):
            w.dream_weave(i, kind, 42)
        self.assertEqual((w.inventory["ORG-002"], w.inventory["LIQ-003"]), (0, 3))
        for i, (prism, steps) in enumerate(((0, [1, 1, 1]), (0, [1, 1, 2]), (2, [2, 2, 2]), (1, [3, 3, 3]))):
            w.dream_turn(prism)
            self.assertEqual(w.cycles, i)
            w.tick()
            self.assertEqual([n["step"] for n in w.dream["nests"]], steps)
            w = World.load(w.dump())
        for _ in range(24):
            w.tick()
        self.assertEqual(sum(log["type"] == "dream_ready" for log in w.incidents), 3)
        self.assertEqual(w.entities, {})
        self.assertTrue(w.egg.status(w.cycles)["ready"])
        self.assert_rejected(w.dream_weave, 0, "moon", 42)
        self.assert_rejected(w.claim, "dream")
        for i in [2, 0, 1]:
            uid = w.dream_hatch(i)
            e = w.entities[uid]
            self.assertEqual(e.dream["hours"], [1, 2, 4] if i == 2 else [1, 3, 4])
            self.assertEqual(e.dream["hatched"], 28)
            self.assertEqual(w.hatches, 0)
            self.assert_rejected(w.dream_hatch, i)
        self.assertEqual(w.claim("dream"), 95)
        self.assert_rejected(w.claim, "dream")
        w.hatch()
        self.assertEqual((len(w.entities), w.hatches), (4, 1))
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_only_kind_and_seed_affect_the_genome(self):
        for kind, palette, expected in (("moon", "verdigris", 16627230300744122268),
                                        ("sun", "ember", 5513532629970751004),
                                        ("star", "violet", 633581401151759349)):
            w = World({"ORG-002": 3, "LIQ-003": 3})
            for index in range(3):
                w.dream_weave(index, kind, 42)
                for light in DREAM["routes"][kind]:
                    w.dream_turn((light - index) % 3)
                    w.tick()
                e = w.entities[w.dream_hatch(index)]
                self.assertEqual(e.genome, Genome("INS-105", "flying", expected, 1.0, 8))
                self.assertEqual(e.anatomy, dict(head="smooth", arms=2, legs=2, wings=4, eyes=2,
                                                 tail="feathered", surface="crystal", scale_percent=100,
                                                 palette=palette))
                w.tick()
                w = World.load(w.dump())
        self.assertEqual(len(set(w.entities)), 3)

    def test_every_prism_sequence_can_be_restored_midway_and_takes_one_step_per_hour(self):
        cases = product(range(3), repeat=5)
        for settings in cases:
            w = World({"ORG-002": 3, "LIQ-003": 3})
            for i, kind in enumerate(("sun", "star", "moon")):
                w.dream_weave(i, kind, -(2**63))
            for prism in settings:
                w.dream_turn(prism)
                w.tick()
            previous = w.dump()
            self.assertEqual(World.load(previous).dump(), previous)

    def test_random_reuse_after_hatching_and_long_wait_without_a_clock_replay(self):
        rng = Random(13)
        w = World({"ORG-002": 200, "LIQ-003": 200}, cycles=10**8)
        for _ in range(100):
            for i, n in enumerate(w.dream["nests"]):
                if n is not None and n["step"] == 3 and rng.randrange(3):
                    w.dream_hatch(i)
                if w.dream["nests"][i] is None and rng.randrange(2):
                    w.dream_weave(i, rng.choice(list(DREAM["routes"])), 2**64 - 1)
            w.dream_turn(rng.randrange(3))
            w.tick()
            w = World.load(w.dump())
        self.assertGreater(len(w.entities), 10)

    def test_classic_invocation_echo_mutation_and_hybrid_keep_their_own_origins(self):
        w = self.w
        classic = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="INS-105")
        self.assertEqual(w.entities[classic].genome.version, 5)
        self.assert_rejected(w.claim, "dream")
        w.dream_weave(1, "star", 2**64 - 1)
        for prism in (1, 1, 2):
            w.dream_turn(prism)
            w.tick()
        uid = w.dream_hatch(1)
        w.build_habitat("Volière", "flying")
        w.transfer(uid, "Volière")
        w.mutate(uid, "wings", 2)
        w.attune(uid)
        for ring, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        w.mutate(uid, "wings", 4)
        w.build_habitat("Toit", "flying")
        w.transfer(echo, "Toit")
        child = w.hybridize(uid, echo, 4)
        w.incidents.clear()
        w = World.load(w.dump())
        self.assertEqual([k for k, e in w.entities.items() if e.dream], [uid])
        self.assertEqual(w.entities[child].genome.version, 3)
        self.assertEqual(w.entities[echo].anatomy["wings"], 2)
        self.assertEqual(w.claim("dream"), 95)


    def test_four_hour_histories_require_a_single_shared_prism(self):
        # Exhaust the small four-hour case independently of the interval
        # validator. A locally plausible timetable can starve another nest
        # at a time when no other prism orientation was available.
        w = self.w
        w.cycles = 4
        schedules = [hours for count in range(4) for hours in combinations(range(1, 5), count)]
        for kinds in product(DREAM["routes"], repeat=3):
            reachable = set()
            for sequence in product(range(3), repeat=4):
                nests = [dict(kind=kind, step=0, hours=[]) for kind in kinds]
                for clock, prism in enumerate(sequence, 1):
                    advance(dict(nests=nests, prism=prism), clock)
                reachable.add(tuple(tuple(n["hours"]) for n in nests))
            w.dream["nests"] = [
                dict(kind=kind, seed="42", started=0, step=0, hours=[]) for kind in kinds
            ]
            for history in product(schedules, repeat=3):
                for nest, hours in zip(w.dream["nests"], history):
                    nest.update(step=len(hours), hours=list(hours))
                try:
                    validate(w)
                except ValueError:
                    accepted = False
                else:
                    accepted = True
                self.assertEqual(accepted, history in reachable, (kinds, history))
