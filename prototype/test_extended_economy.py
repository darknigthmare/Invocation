import unittest
from world import World
from economy import market_catalog,BUILD_COST
class ExtendedEconomyTests(unittest.TestCase):
    def test_market(self):
        catalog=market_catalog()
        self.assertEqual(len(catalog),384)
        w=World(credits=100000)
        w.unlock_market()
        for key,row in catalog.items():
            before=w.credits
            self.assertEqual(w.trade(key,1,experimental=True),row["price"])
            self.assertEqual(w.trade(key,1,False,experimental=True),row["price"]//2)
            self.assertEqual(w.credits,before-row["price"]+row["price"]//2)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_construction(self):
        for rig,cost in BUILD_COST.items():
            w=World(credits=cost-1)
            before=w.dump()
            with self.assertRaises(ValueError): w.build_habitat("new",rig,paid=True)
            self.assertEqual(before,w.dump())
            w.credits=cost
            w.build_habitat("new",rig,paid=True)
            self.assertEqual(w.credits,0)
