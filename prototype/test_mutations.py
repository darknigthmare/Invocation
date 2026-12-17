import unittest
from world import World
G=["origin","form","stability"]
class MutationTests(unittest.TestCase):
    def setup_world(self):
        w=World({"POU-004":1,"LIQ-003":1})
        uid=w.summon(G,{"POU-004":1},42)
        w.transfer(uid,"physical")
        return w,uid
    def test_mutation(self):
        w,uid=self.setup_world()
        e=w.entities[uid]
        old=e.anatomy["arms"]
        new=4 if old==2 else 2
        w.mutate(uid,"arms",new)
        self.assertEqual(e.anatomy["arms"],new)
        self.assertEqual(e.energy,80)
        self.assertEqual(w.inventory["LIQ-003"],0)
        self.assertEqual(e.mutations[0]["before"],old)
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_incompatible(self):
        w,uid=self.setup_world()
        before=w.dump()
        with self.assertRaises(ValueError): w.mutate(uid,"legs",8)
        self.assertEqual(before,w.dump())
    def test_no_resource(self):
        w,uid=self.setup_world()
        w.inventory["LIQ-003"]=0
        before=w.dump()
        with self.assertRaises(ValueError): w.mutate(uid,"arms",4 if w.entities[uid].anatomy["arms"]==2 else 2)
        self.assertEqual(before,w.dump())
