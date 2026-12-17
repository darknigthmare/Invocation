import unittest
from world import World
G=["origin","form","stability"]
class AbilityTests(unittest.TestCase):
    def test_ember(self):
        w=World({"POU-004":1})
        uid=w.summon(G,{"POU-004":1},1)
        w.transfer(uid,"physical")
        e=w.entities[uid]
        e.contamination=30
        self.assertEqual(w.activate_ability(uid)["ability"],"ember")
        self.assertEqual(e.contamination,10)
        self.assertEqual(e.energy,85)
        before=w.dump()
        with self.assertRaises(ValueError): w.activate_ability(uid)
        self.assertEqual(before,w.dump())
        w=World.load(before)
        for _ in range(5): w.tick()
        self.assertEqual(w.entities[uid].cooldown,0)
        w.activate_ability(uid)
    def test_other_rigs(self):
        for ingredient,habitat,ability in [("ANA-001","physical","resonance"),("LIQ-002","spectral","spectral_echo")]:
            w=World({ingredient:1})
            uid=w.summon(G,{ingredient:1},1)
            w.transfer(uid,habitat)
            w.entities[uid].stress=20
            self.assertEqual(w.activate_ability(uid)["ability"],ability)
            if ability=="resonance": self.assertEqual(w.entities[uid].stress,5)
            else: self.assertIn("spectral_echo",w.entities[uid].memory)
    def test_unpowered(self):
        w=World({"LIQ-002":1})
        uid=w.summon(G,{"LIQ-002":1},1)
        w.transfer(uid,"spectral")
        w.set_power("spectral",False)
        before=w.dump()
        with self.assertRaises(ValueError): w.activate_ability(uid)
        self.assertEqual(before,w.dump())
