"""A saved partial stroke cannot be repeated, refunded twice or spent in a parallel recipe."""
import json
import unittest

from mortar import turn, SOURCE, PRODUCT, RECIPE
from world import World


class TestMortar(unittest.TestCase):
    def setUp(self):
        self.w = World({SOURCE: 3, PRODUCT: 1})

    def reload(self):
        payload = self.w.dump()
        self.w = World.load(payload)
        self.assertEqual(self.w.dump(), payload)
        self.assertEqual(self.w.inventory[SOURCE] + self.w.inventory[PRODUCT] + self.w.mortar["tray"], 4)

    def move(self, move, amount=None):
        output = turn(self.w, move, (self.w.mortar or {}).get("version", 0), amount)
        self.reload()
        return output

    def reject(self, move, amount=None, version=None):
        version = (self.w.mortar or {}).get("version", 0) if version is None else version
        old = self.w.dump()
        self.assertRaises(ValueError, turn, self.w, move, version, amount)
        self.assertEqual(self.w.dump(), old)

    def test_partial_refund_and_second_batch(self):
        self.assertNotIn("mortar", json.loads(self.w.dump()))
        self.move("load", 2)
        self.move("press", 100)
        self.move("press", 47)
        self.reject("collect")
        self.reject("press", 54)
        self.assertEqual(self.move("return"), {SOURCE: 2})
        self.assertEqual(self.w.inventory, {SOURCE: 3, PRODUCT: 1})
        self.reject("return")
        self.move("load", 3)
        cache = self.w.mortar["version"]
        self.assertRaises(ValueError, self.w.transform, RECIPE)
        for stroke in range(4):
            self.assertEqual(self.move("press", 50), 100 * stroke + 50)
            self.reject("press", 50, version=cache)
            self.move("press", 50)
        self.reject("press", 1)
        self.assertEqual(self.move("collect"), {PRODUCT: 3})
        self.reject("collect")
        self.reject("return")
        self.reject("load", 1)
        self.assertEqual((self.w.inventory, self.w.mortar["loaded"]), ({SOURCE: 0, PRODUCT: 4}, 5))
        self.assertEqual(self.w.events[-1]["inputs"], {SOURCE: 3})
        self.assertEqual(self.w.events[-1]["outputs"], {PRODUCT: 3})

    def test_one_of_each_batch_size_matches_quick_recipe(self):
        for size in (1, 2, 3):
            self.setUp()
            quick = World.load(self.w.dump())
            expected = quick.transform(RECIPE, size)
            self.move("load", size)
            for _ in range(4):
                self.move("press", 100)
            self.assertEqual(expected, self.move("collect"))
            self.assertEqual((quick.inventory, quick.events), (self.w.inventory, self.w.events))

    def test_invalid_load_and_transfer(self):
        for size in (0, 4, True, 1.0, "1", None, -1):
            self.reject("load", size)
        self.move("load", 2)
        self.reject("press", True)
        self.reject("load", 1)
        self.reject("press", 1, version=True)
        for key, n in (("tray", 4), ("travel", 401), ("version", False), ("loaded", 3),
                       ("milled", -1), ("returned", 1), ("travel", 4.1)):
            tree = json.loads(self.w.dump())
            tree["mortar"][key] = n
            self.assertRaises(ValueError, World.load, json.dumps(tree))

    def test_all_interruption_points(self):
        self.move("load", 1)
        for step in range(1, 401):
            self.assertEqual(self.move("press", 1), step)
        self.move("return")
        self.assertEqual(self.w.inventory, {SOURCE: 3, PRODUCT: 1})
