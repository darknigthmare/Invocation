import unittest
from world import World
from alchemy import experimental_recipes
class ExperimentalAlchemyTests(unittest.TestCase):
    def test_all_recipes(self):
        for key,r in experimental_recipes().items():
            with self.subTest(recipe=key):
                w=World({k:v*2 for k,v in r["inputs"].items()})
                before=w.dump()
                with self.assertRaises(ValueError): w.transform(key,2)
                self.assertEqual(before,w.dump())
                expected={k:v*2 for k,v in r["outputs"].items()}
                self.assertEqual(w.transform(key,2,experimental=True),expected)
                for k in r["inputs"]: self.assertEqual(w.inventory[k],0)
                for k,v in expected.items(): self.assertEqual(w.inventory[k],v)
                self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_insufficient(self):
        for key in experimental_recipes():
            w=World()
            before=w.dump()
            with self.assertRaises(ValueError): w.transform(key,experimental=True)
            self.assertEqual(before,w.dump())
