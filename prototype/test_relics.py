"""One-off relic crafting, mutually exclusive effects and persistent ownership."""
import unittest

from estate import RELICS, plot_status
from world import World


class RelicTests(unittest.TestCase):
    def test_invalid_transactions_leave_every_resource_untouched(self):
        world = World({"MIN-001": 2}, credits=25)

        def rejected(operation, value):
            before = world.dump()
            with self.assertRaises(ValueError):
                operation(value)
            self.assertEqual(world.dump(), before)

        for value in (False, [], "unlisted", "hourglass"):
            rejected(world.craft_relic, value)
            rejected(world.equip_relic, value)
        rejected(world.craft_relic, None)
        world.inventory["POU-004"] = 1
        world.credits = 24
        rejected(world.craft_relic, "hourglass")
        world.credits = 50
        world.inventory = {"MIN-001": 4, "POU-004": 2}
        self.assertEqual(world.craft_relic("hourglass"), 25)
        self.assertEqual(world.credits, 25)
        self.assertEqual(world.inventory, {"MIN-001": 2, "POU-004": 1})
        self.assertIsNone(world.equipped)
        rejected(world.craft_relic, "hourglass")
        world.equip_relic("hourglass")
        world.equip_relic("hourglass")
        rejected(world.equip_relic, "ring")
        self.assertEqual(world.equipped, "hourglass")
        world.equip_relic(None)
        world.equip_relic(None)
        self.assertEqual(len(world.incidents), 3)
        self.assertFalse(world.incidents[-1]["enabled"])

    def test_all_recipes_accessible_from_garden_and_rifts(self):
        world = World(credits=100)
        for index, kind in enumerate(("moon", "ember", "star")):
            world.sow(index, kind)
        for _ in range(12):
            world.tick()
        for index in range(3):
            world.reap(index)
        world.craft_relic("hourglass")
        world.equip_relic("hourglass")
        world.sow(0, "moon")
        for theme in ("void", "frost"):
            world.depart(theme)
            for index in range(3):
                world.tick()
                world.collect(index)
            world.return_home()
        world.reap(0)
        world.craft_relic("ring")
        world.craft_relic("mirror")
        world = World.load(world.dump())
        self.assertEqual(set(world.relics), set(RELICS))
        self.assertEqual(world.equipped, "hourglass")
        self.assertEqual(world.credits, 100 - 3 - 5 - 25 - 40 - 30 + 2 * 60)

    def test_hourglass_only_affects_new_plots_even_after_removal(self):
        world = World({"MIN-001": 2, "POU-004": 1})
        world.craft_relic("hourglass")
        world.sow(0, "moon")
        world.equip_relic("hourglass")
        world.sow(1, "moon")
        world.sow(2, "ember")
        world.tick()
        world.equip_relic(None)
        world = World.load(world.dump())
        world.tick()
        normal, night, day = [plot_status(plot, world.cycles) for plot in world.plots]
        self.assertEqual(normal["growth"], 4 / 8)
        self.assertEqual(night["growth"], 6 / 8)
        self.assertEqual(day["growth"], 4 / 10)
        world.tick()
        self.assertEqual(world.reap(1)["quantity"], 2)
        self.assertFalse(plot_status(world.plots[0], world.cycles)["ready"])
        self.assertEqual([e["index"] for e in world.incidents if e["type"] == "ripe"], [1])

    def test_ring_only_rewards_complete_expeditions_while_equipped(self):
        world = World({"MIN-002": 2, "POU-001": 1, "MIN-001": 1, "POU-017": 1})
        world.craft_relic("ring")
        world.craft_relic("mirror")
        for equipped, count, bonus in [("ring", 2, 0), ("ring", 3, 90), ("mirror", 3, 60), (None, 3, 60)]:
            world.equip_relic(equipped)
            credits = world.credits
            world.depart("inferno")
            for index in range(count):
                world.collect(index)
            world = World.load(world.dump())
            self.assertEqual(world.return_home()["bonus"], bonus)
            self.assertEqual(world.credits, credits + bonus)
            with self.assertRaises(ValueError):
                world.return_home()
        self.assertEqual(world.expeditions["inferno"], 3)

    def test_mirror_only_improves_manual_care_and_preserves_genome(self):
        world = World({"MIN-001": 1, "POU-017": 1, "POU-004": 2})
        args = (["origin", "form", "stability"], {"POU-004": 1}, 42)
        uid = world.summon(*args)
        world.transfer(uid, "physical")
        entity = world.entities[uid]
        world.craft_relic("mirror")
        world.care(uid)
        self.assertEqual(entity.trust, 52)
        world.equip_relic("mirror")
        world.care(uid)
        self.assertEqual(entity.trust, 57)
        other = world.entities[world.summon(*args)]
        self.assertEqual(other.genome, entity.genome)
        self.assertEqual(other.anatomy, entity.anatomy)
        world.interact(uid, "feed")
        self.assertEqual(entity.trust, 61)
        world.equip_relic(None)
        world = World.load(world.dump())
        world.care(uid)
        self.assertEqual(world.entities[uid].trust, 63)
        world.equip_relic("mirror")
        world.entities[uid].trust = 98
        world.care(uid)
        self.assertEqual(world.entities[uid].trust, 100)
