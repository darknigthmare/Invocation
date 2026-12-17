import unittest
from world import World
G=["origin","form","stability"]
class WelfareTests(unittest.TestCase):
    def test_contamination(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},42)
        w.transfer(uid,"physical")
        for _ in range(65):
            w.tick()
        e=w.entities[uid]
        self.assertEqual(e.contamination,65)
        self.assertGreater(e.stress,0)
        w.clean("physical")
        self.assertEqual(e.contamination,25)
        before=e.stress
        w.care(uid)
        self.assertLess(e.stress,before)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_agitation(self):
        w=World({"LIQ-002":1})
        uid=w.summon(G,{"LIQ-002":1},1)
        w.transfer(uid,"spectral")
        e=w.entities[uid]
        e.contamination=100
        for _ in range(20): w.tick()
        self.assertEqual(e.behavior,"agitated")
