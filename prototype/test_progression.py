"""Persistent companion behaviour, exploration and research rewards."""
import unittest

from world import EXPEDITION_BONUS, REALMS, World


class ProgressionTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"POU-004": 2, "LIQ-002": 1, "LIQ-003": 3})

    def resident(self, ingredient="POU-004", habitat="physical"):
        uid = self.world.summon(["origin", "form", "stability"], {ingredient: 1}, 42)
        self.world.transfer(uid, habitat)
        return uid

    def test_personal_notes_round_trip_and_clear(self):
        uid = self.resident()
        other = self.resident("LIQ-002", "spectral")
        note = "« Éclat d’ombre » — n’aime pas le bruit…\n\tStress < 25 % après le jeu."
        self.world.annotate(uid, note)
        self.world = World.load(self.world.dump())
        self.assertEqual(self.world.entities[uid].note, note)
        self.assertEqual(self.world.entities[other].note, "")
        self.assertEqual(self.world.events, [])
        self.world.annotate(uid, "")
        self.assertEqual(World.load(self.world.dump()).entities[uid].note, "")

    def test_interactions_and_persistent_memory(self):
        uid = self.resident()
        self.world.rename(uid, "Éclat d’ombre")
        self.world.inventory.clear()
        self.world.interact(uid, "feed")
        self.world.interact(uid, "feed")
        e = self.world.entities[uid]
        self.assertEqual((e.trust, e.satiety, e.behavior), (54, 100, "feeding"))
        self.world.interact(uid, "play")
        self.world = World.load(self.world.dump())
        e = self.world.entities[uid]
        self.assertEqual(e.name, "Éclat d’ombre")
        self.assertEqual(e.memory, ["fed", "fed", "played"])
        self.assertEqual((e.trust, e.stimulation, e.behavior), (60, 100, "playing"))
        for _ in range(3):
            self.world.tick()
        self.assertEqual(e.behavior, "friendly")
        for _ in range(40):
            self.world.interact(uid, "rest")
        self.assertEqual(len(e.memory), 32)

    def test_unmet_needs_and_recovery(self):
        uid = self.resident()
        e = self.world.entities[uid]
        e.satiety = 25
        self.world.tick()
        self.assertEqual((e.behavior, e.stress), ("hungry", 3))
        self.world.interact(uid, "feed")
        e.stimulation = 25
        self.world.tick()
        self.world.tick()
        self.assertEqual(e.behavior, "bored")
        e.energy = 9
        with self.assertRaises(ValueError):
            self.world.interact(uid, "play")
        self.world.interact(uid, "rest")
        self.world.tick()
        self.assertEqual((e.energy, e.behavior), (36, "sleeping"))
        self.world.set_power("physical", False)
        before = self.world.dump()
        for action in ("play", "feed", "rest"):
            with self.assertRaises(ValueError):
                self.world.interact(uid, action)
        self.assertEqual(self.world.dump(), before)

    def test_research_tracks_distinct_raised_archetypes(self):
        first = self.resident()
        self.world.build_habitat("cell", "biped")
        second = self.resident(habitat="cell")
        for _ in range(10):
            self.world.tick()
        with self.assertRaises(ValueError):
            self.world.claim("raising")
        self.resident("LIQ-002", "spectral")
        for _ in range(10):
            self.world.tick()
        self.world.interact(first, "feed")
        arms = self.world.entities[first].anatomy["arms"]
        self.world.mutate(first, "arms", 4 if arms == 2 else 2)
        self.world.hybridize(first, second, 2)
        self.world.events.clear()
        self.world = World.load(self.world.dump())
        credits = self.world.credits
        for key in ("feeding", "raising", "mutation", "hybrid"):
            credits += self.world.claim(key)
            self.assertEqual(self.world.credits, credits)
            with self.assertRaises(ValueError):
                self.world.claim(key)

    def test_return_bonus_and_unique_realms(self):
        credits = self.world.credits
        for theme in ("void", "void", "inferno", "frost"):
            with self.assertRaises(ValueError):
                self.world.claim("exploration")
            self.world.depart(theme)
            for index in (2, 0, 1):
                self.assertEqual(self.world.collect(index), REALMS[theme][index])
            credits += EXPEDITION_BONUS
            result = self.world.return_home()
            self.assertEqual(result, {"theme": theme, "count": 3, "bonus": EXPEDITION_BONUS})
            self.assertEqual(self.world.credits, credits)
            with self.assertRaises(ValueError):
                self.world.return_home()
        self.assertEqual(self.world.expeditions, {"void": 2, "inferno": 1, "frost": 1})
        self.assertGreater(self.world.claim("exploration"), 0)
