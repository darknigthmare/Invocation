"""Astral eggs follow the estate clock and join the population on manual hatching."""
import unittest

from estate import EGGS
from world import World


class NurseryTests(unittest.TestCase):
    def rejected(self, world, operation, *args):
        before = world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(world.dump(), before)

    def test_day_and_night_requirements_for_every_start_hour(self):
        for archetype, recipe in EGGS.items():
            for start in range(24):
                with self.subTest(archetype=archetype, start=start):
                    world = World(recipe["ingredients"].copy(), cycles=start)
                    world.incubate(archetype, 0)
                    expected = {"light": 0, "dark": 0}
                    delay = world.egg.status(start)["remaining"]
                    self.assertGreaterEqual(delay, recipe["light"] + recipe["dark"])
                    self.assertLessEqual(delay, 24)
                    for elapsed in range(24):
                        status = world.egg.status(world.cycles)
                        self.assertEqual(status["light"], expected["light"])
                        self.assertEqual(status["dark"], expected["dark"])
                        self.assertEqual(status["growth"], sum(expected.values()) / 6)
                        self.assertEqual(status["remaining"], max(0, delay - elapsed))
                        self.assertEqual(status["ready"], sum(expected.values()) == 6)
                        hour = (18 + start + elapsed) % 24
                        phase = "light" if 6 <= hour < 18 else "dark"
                        expected[phase] = min(recipe[phase], expected[phase] + 1)
                        world.tick()
                    self.assertFalse(world.entities)
                    self.assertEqual([e["type"] for e in world.incidents], ["incubate", "egg_ready"])
                    self.assertEqual(world.incidents[-1]["cycle"], start + delay)

    def test_reservation_is_atomic_and_hatching_never_charges_twice(self):
        world = World({"MIN-001": 2})
        self.rejected(world, world.hatch)
        self.rejected(world, world.incubate, "INF-3", 42)
        world.inventory["POU-004"] = 1
        for archetype in (None, [], 1, "INF-1"):
            self.rejected(world, world.incubate, archetype, 42)
        for seed in (None, True, 1.5, "42", 2**64, -(2**63) - 1):
            self.rejected(world, world.incubate, "INF-3", seed)
        world.incubate("INF-3", 42)
        self.assertEqual(world.inventory, {"MIN-001": 1, "POU-004": 0})
        self.rejected(world, world.incubate, "SPE-1", 43)
        self.rejected(world, world.hatch)
        world.inventory.clear()
        for _ in range(15):
            world.tick()
        self.rejected(world, world.claim, "hatching")
        self.rejected(world, world.incubate, "INF-3", 44)
        uid = world.hatch()
        self.assertEqual(world.incidents[-1]["entity"], uid)
        self.assertEqual(world.inventory, {})
        self.assertIsNone(world.egg)
        self.assertEqual(world.hatches, 1)
        self.rejected(world, world.hatch)
        self.assertEqual(world.claim("hatching"), 45)
        world = World.load(world.dump())
        self.rejected(world, world.claim, "hatching")

    def test_resumed_egg_preserves_the_same_identity_across_timelines(self):
        world = World(EGGS["INF-4"]["ingredients"].copy())
        world.incubate("INF-4", -(2**63))
        for _ in range(8):
            world.tick()
        save = world.dump()
        restored = World.load(save)
        self.assertEqual(restored.dump(), save)
        for _ in range(8):
            world.tick()
        for _ in range(80):
            restored.tick()
        uid = world.hatch()
        self.assertEqual(restored.hatch(), uid)
        self.assertEqual(restored.entities[uid], world.entities[uid])
        self.assertEqual(restored.entities[uid].age, 0)
        self.assertEqual(restored.entities[uid].egg_seed, str(-(2**63)))
        self.assertEqual([e["type"] for e in restored.incidents], ["incubate", "egg_ready", "hatch"])

    def test_hatched_specimens_match_catalog_and_can_live_in_habitats(self):
        for archetype, habitat in (("INF-3", "physical"), ("INF-4", "physical"), ("SPE-1", "spectral")):
            with self.subTest(archetype=archetype):
                ingredients = EGGS[archetype]["ingredients"]
                world = World({key: count * 2 for key, count in ingredients.items()})
                other = world.summon(["origin", "form", "stability"], ingredients, 5,
                                     experimental=True, archetype=archetype)
                world.incubate(archetype, 5)
                for _ in range(24):
                    world.tick()
                uid = world.hatch()
                self.assertNotEqual(uid, other)
                self.assertEqual(world.entities[uid].genome, world.entities[other].genome)
                self.assertEqual(world.entities[uid].anatomy, world.entities[other].anatomy)
                self.assertEqual(world.ability(uid), world.ability(other))
                self.assertIsNone(world.entities[uid].habitat)
                world.transfer(uid, habitat)
                world.interact(uid, "feed")
                world.tick()
                self.assertEqual(world.entities[uid].resident_cycles, 1)
                self.assertEqual(world.entities[uid].meals, 1)
                self.assertEqual(World.load(world.dump()).hatches, 1)

    def test_repeated_eggs_are_distinct_and_reward_is_not_repeatable(self):
        world = World({"MIN-001": 2, "POU-004": 2})
        for _ in range(2):
            world.incubate("INF-3", 42)
            for _ in range(24):
                world.tick()
            world.hatch()
            if world.hatches == 1:
                self.assertEqual(world.claim("hatching"), 45)
        self.assertEqual(len(world.entities), 2)
        world.incidents.clear()
        world = World.load(world.dump())
        self.assertEqual(world.hatches, 2)
        self.rejected(world, world.claim, "hatching")
