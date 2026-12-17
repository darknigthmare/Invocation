import unittest
from world import World
from affinity import invoke_affinity
G = ["origin","form","stability"]

class WorldTests(unittest.TestCase):
    def test_affinity(self):
        for ingredient,family in [("POU-004","INF-3"),("ANA-001","INF-4"),("LIQ-002","SPE-1")]:
            self.assertEqual(invoke_affinity(G,{ingredient:1},42).family,family)
    def test_transaction(self):
        w = World({"POU-004":2})
        uid = w.summon(G,{"POU-004":1},1)
        before = w.dump()
        with self.assertRaises(ValueError):
            w.summon(G,{"POU-004":2},1)
        self.assertEqual(before,w.dump())
        self.assertIn(uid,w.entities)
    def test_lifecycle(self):
        w = World({"LIQ-002":1})
        uid = w.summon(G,{"LIQ-002":1},1)
        with self.assertRaises(ValueError):
            w.transfer(uid,"physical")
        w.transfer(uid,"spectral")
        w.tick()
        self.assertEqual(w.entities[uid].energy,99)
        w.care(uid)
        self.assertEqual(w.entities[uid].energy,100)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_unknown(self):
        with self.assertRaises(ValueError):
            invoke_affinity(G,{"UNKNOWN":1},1)
    def test_determinism(self):
        self.assertEqual(invoke_affinity(G,{"MIN-001":1,"LIQ-001":2},5),invoke_affinity(G[::-1],{"LIQ-001":2,"MIN-001":1},5))
