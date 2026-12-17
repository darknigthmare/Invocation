import unittest
from world import World
G=["origin","form","stability"]
class BehaviorTests(unittest.TestCase):
    def test_persistent_traits(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},42)
        e=w.entities[uid]
        self.assertEqual(e.anatomy["legs"],2)
        w.transfer(uid,"physical")
        w.tick()
        self.assertIn(e.behavior,["exploring","resting","hiding","patrolling"])
        w.care(uid)
        self.assertEqual(e.trust,52)
        self.assertEqual(e.memory,["care_received"])
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_low_energy(self):
        w=World({"LIQ-002":1})
        uid=w.summon(G,{"LIQ-002":1},42)
        w.transfer(uid,"spectral")
        for _ in range(80): w.tick()
        self.assertEqual(w.entities[uid].behavior,"seeking_energy")
