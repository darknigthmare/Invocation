import unittest
from ingredient_profiles import profiles
from invocation_v3 import invoke_v3
from world import World
G=["origin","form","stability"]
class InvocationV3Tests(unittest.TestCase):
    def test_all_ingredients(self):
        for k in profiles():
            with self.subTest(ingredient=k):
                g=invoke_v3(G,{k:1},42)
                self.assertTrue(0<=g.stability<=1)
                self.assertEqual(g.version,4)
    def test_determinism(self):
        self.assertEqual(invoke_v3(G,{"COS-024":2,"MIN-001":1},42),invoke_v3(G[::-1],{"MIN-001":1,"COS-024":2},42))
    def test_world(self):
        w=World({"COS-024":1})
        before=w.dump()
        with self.assertRaises(ValueError): w.summon(G,{"COS-024":2},42,experimental=True)
        self.assertEqual(before,w.dump())
        uid=w.summon(G,{"COS-024":1},42,experimental=True)
        self.assertEqual(w.inventory["COS-024"],0)
        self.assertEqual(w.entities[uid].genome.version,4)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
