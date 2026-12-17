import unittest
from world import World
G=["origin","form","stability"]
class IncidentTests(unittest.TestCase):
    def test_escape_and_recovery(self):
        w=World({"LIQ-002":1})
        uid=w.summon(G,{"LIQ-002":1},42)
        w.transfer(uid,"spectral")
        w.set_power("spectral",False)
        for _ in range(3): w.tick()
        self.assertTrue(w.entities[uid].escaped)
        self.assertIsNone(w.entities[uid].habitat)
        self.assertEqual(len(w.events),1)
        w=World.load(w.dump())
        w.tick()
        self.assertEqual(len(w.events),1)
        with self.assertRaises(ValueError): w.transfer(uid,"spectral")
        w.set_power("spectral",True)
        w.transfer(uid,"spectral")
        self.assertFalse(w.entities[uid].escaped)
    def test_short_outage(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},1)
        w.transfer(uid,"physical")
        w.set_power("physical",False)
        w.tick()
        w.set_power("physical",True)
        for _ in range(4): w.tick()
        self.assertFalse(w.entities[uid].escaped)
