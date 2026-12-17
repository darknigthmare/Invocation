import unittest
from world import World
G=["origin","form","stability"]
class ProductionTests(unittest.TestCase):
    def test_harvest(self):
        w=World({"LIQ-002":1})
        uid=w.summon(G,{"LIQ-002":1},42)
        w.transfer(uid,"spectral")
        for _ in range(20): w.tick()
        w=World.load(w.dump())
        self.assertEqual(w.harvest(uid),("LIQ-002",2))
        self.assertEqual(w.inventory["LIQ-002"],2)
        with self.assertRaises(ValueError): w.harvest(uid)
        self.assertEqual(w.inventory["LIQ-002"],2)
    def test_unhoused(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},42)
        for _ in range(20): w.tick()
        self.assertEqual(w.entities[uid].products,0)
    def test_stressed(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},42)
        w.transfer(uid,"physical")
        w.entities[uid].contamination=100
        for _ in range(20): w.tick()
        self.assertEqual(w.entities[uid].products,0)
