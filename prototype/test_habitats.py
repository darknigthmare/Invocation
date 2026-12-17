import unittest
from world import World,Entity
from simulation import Genome
from anatomy import MODULES,resolve
class HabitatTests(unittest.TestCase):
    def test_all_rigs(self):
        for rig in MODULES:
            w=World()
            w.build_habitat("special",rig)
            g=Genome("test",rig,42,.8)
            w.entities["x"]=Entity(g,anatomy=resolve(g))
            w.transfer("x","special")
            w.tick()
            self.assertEqual(w.entities["x"].stress,0)
            w.tune_habitat("special",containment=0)
            w.tick()
            self.assertEqual(w.entities["x"].stress,3)
            self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_invalid(self):
        w=World()
        w.build_habitat("special","flying")
        before=w.dump()
        with self.assertRaises(ValueError): w.tune_habitat("special",humidity=101)
        self.assertEqual(before,w.dump())
