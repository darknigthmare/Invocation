import unittest
from world import World
G=["origin","form","stability"]
class HybridTests(unittest.TestCase):
    def setup_world(self):
        w=World({"POU-004":2,"LIQ-003":2})
        w.habitats["physical2"]=["biped"]
        a=w.summon(G,{"POU-004":1},1)
        b=w.summon(G,{"POU-004":1},2)
        w.transfer(a,"physical")
        w.transfer(b,"physical2")
        return w,a,b
    def test_inheritance(self):
        w,a,b=self.setup_world()
        c=w.hybridize(a,b,42)
        child=w.entities[c]
        self.assertEqual(child.parents,sorted([a,b]))
        for k,v in child.anatomy.items():
            self.assertIn(v,[w.entities[a].anatomy[k],w.entities[b].anatomy[k]])
        self.assertEqual(w.inventory["LIQ-003"],0)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_order(self):
        w,a,b=self.setup_world()
        other=World.load(w.dump())
        c=w.hybridize(a,b,42)
        d=other.hybridize(b,a,42)
        self.assertEqual(w.entities[c].genome,other.entities[d].genome)
        self.assertEqual(w.entities[c].anatomy,other.entities[d].anatomy)
    def test_reject(self):
        w,a,b=self.setup_world()
        before=w.dump()
        with self.assertRaises(ValueError): w.hybridize(a,a,42)
        self.assertEqual(before,w.dump())
        w.inventory["LIQ-003"]=0
        before=w.dump()
        with self.assertRaises(ValueError): w.hybridize(a,b,42)
        self.assertEqual(before,w.dump())
