import unittest
from world import World
class AlchemyTests(unittest.TestCase):
    def test_batch(self):
        w=World({"LIQ-001":2,"ORG-002":2})
        self.assertEqual(w.transform("morphogenic_gel",2),{"LIQ-003":2})
        self.assertEqual(w.inventory,{"LIQ-001":0,"ORG-002":0,"LIQ-003":2})
        self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_reject(self):
        w=World({"LIQ-001":1})
        before=w.dump()
        for args in [("morphogenic_gel",1),("unknown",1),("morphogenic_gel",0),("morphogenic_gel",True)]:
            with self.assertRaises(ValueError): w.transform(*args)
            self.assertEqual(before,w.dump())
    def test_mutation_chain(self):
        w=World({"POU-004":1,"LIQ-001":1,"ORG-002":1})
        uid=w.summon(["origin","form","stability"],{"POU-004":1},42)
        w.transfer(uid,"physical")
        w.transform("morphogenic_gel")
        old=w.entities[uid].anatomy["arms"]
        w.mutate(uid,"arms",4 if old==2 else 2)
        self.assertEqual(w.inventory["LIQ-003"],0)
