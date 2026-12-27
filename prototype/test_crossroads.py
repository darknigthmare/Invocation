"""Both branches and the three worlds. Re-enter with a partial puzzle or a claimed prize."""
from functools import reduce
from itertools import combinations
import json
from operator import xor
import unittest

from crossroads import panel, touch, FULL, LINKS
from world import World, REALMS


def steps(initial, links):
    for n in range(6):
        for order in combinations(range(5), n):
            if reduce(xor, (links[i] for i in order), initial) == FULL:
                return order
    raise AssertionError("Unreachable constellation")


class TestPassage(unittest.TestCase):
    def reload(self):
        save = self.w.dump()
        self.w = World.load(save)
        self.assertEqual(self.w.dump(), save)

    def rejected(self, action, *args):
        save = self.w.dump()
        self.assertRaises(ValueError, action, *args)
        self.assertEqual(self.w.dump(), save)

    def test_all_constellations_are_reachable_in_five_or_fewer(self):
        for links in LINKS.values():
            for lit in range(32):
                self.assertLessEqual(len(steps(lit, links)), 5)

    def test_each_of_six_paths_all_presets_reload_step_by_step_and_one_prize(self):
        self.w = World()
        for theme, resources in REALMS.items():
            for side in (1, 2):
                first = set()
                for run in range(6):
                    self.w.depart(theme, forks=True)
                    self.reload()
                    self.rejected(self.w.collect, 0)
                    self.rejected(touch, self.w, "lever", 1, 0)
                    touch(self.w, "vow", side, 0)
                    self.reload()
                    start = panel(self.w)
                    first.add(start["lit"])
                    self.rejected(touch, self.w, "vow", 3-side, 0)
                    order = steps(start["lit"], start["links"])
                    self.assertGreaterEqual(len(order), 3)
                    for turn, key in enumerate(order):
                        self.rejected(self.w.collect, side)
                        touch(self.w, "lever", key, turn)
                        self.reload()
                        self.rejected(touch, self.w, "lever", key, turn)
                    self.assertTrue(panel(self.w)["open"])
                    self.rejected(touch, self.w, "lever", 2, len(order))
                    self.rejected(self.w.collect, 3-side)
                    before = self.w.inventory.copy()
                    loot = self.w.collect(side)
                    self.reload()
                    self.assertEqual(loot, resources[side])
                    for index in range(3):
                        self.rejected(self.w.collect, index)
                    self.assertEqual(self.w.return_home(), {"theme": theme, "count": 1, "bonus": 0})
                    self.reload()
                    before[loot] = before.get(loot, 0)+1
                    self.assertEqual(self.w.inventory, before)
                    self.assertEqual(self.w.passages[theme][str(side)], run+1)
                    self.assertEqual(self.w.expeditions[theme], 0)
                self.assertEqual(len(first), 6)

    def test_early_return_and_classic_three_shards(self):
        w = self.w = World()
        w.depart("inferno", forks=True)
        touch(w, "vow", 1, 0)
        touch(w, "lever", 2, 0)
        self.assertEqual(w.return_home()["count"], 0)
        self.assertFalse(w.passages)
        w.depart("inferno")
        self.rejected(touch, w, "vow", 1, 0)
        for i in range(3):
            w.collect(i)
        self.assertEqual(w.return_home()["bonus"], w.expedition_bonus)
        self.assertFalse(w.passages)

    def test_unreachable_and_duplicate_state_rejected(self):
        w = self.w = World()
        w.depart("void", forks=True)
        touch(w, "vow", 2, 0)
        for k, v in (("turns", True), ("turns", 1), ("side", 3), ("keys", 1), ("keys", 33)):
            tree = json.loads(w.dump())
            tree["expedition"]["fork"][k] = v
            self.assertRaises(ValueError, World.load, json.dumps(tree))
        for value in ([1], [1, 2], [2], [2, 2], ["2"]):
            tree = json.loads(w.dump())
            tree["expedition"]["collected"] = value
            self.assertRaises(ValueError, World.load, json.dumps(tree))
