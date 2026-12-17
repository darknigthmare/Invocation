import unittest
from world import World
class EconomyTests(unittest.TestCase):
    def test_trade(self):
        w=World()
        self.assertEqual(w.trade("POU-004",2),12)
        self.assertEqual(w.credits,88)
        self.assertEqual(w.market_stock["POU-004"],8)
        self.assertEqual(w.trade("POU-004",1,False),3)
        self.assertEqual(w.credits,91)
        self.assertEqual(w.inventory["POU-004"],1)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_reject(self):
        w=World()
        before=w.dump()
        for args in [("LIQ-003",10),("POU-004",11),("POU-004",0),("POU-004",True),("POU-004",1,False),("UNKNOWN",1)]:
            with self.assertRaises(ValueError): w.trade(*args)
            self.assertEqual(before,w.dump())
    def test_production_sale(self):
        w=World()
        w.trade("POU-004",1)
        uid=w.summon(["origin","form","stability"],{"POU-004":1},1)
        w.transfer(uid,"physical")
        for _ in range(20): w.tick()
        ingredient,quantity=w.harvest(uid)
        w.trade(ingredient,quantity,False)
        self.assertEqual(w.credits,100)
