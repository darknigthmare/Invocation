import unittest
from world import World,Entity
from simulation import Genome
from anatomy import MODULES
from packs import available,manifest
from catalog_invocation import invoke_catalog
from power_profiles import resolve_powers
class PowerTests(unittest.TestCase):
    def test_rigs(self):
        for rig in MODULES:
            w=World()
            w.habitats["test"]=[rig]
            w.entities["x"]=Entity(Genome("test",rig,42,.8),habitat="test",products=1)
            w.activate_ability("x")
            self.assertEqual(w.entities["x"].energy,85)
            self.assertEqual(w.harvest("x")[1],1)
    def test_profiles(self):
        for row in available(manifest()):
            g=invoke_catalog(row["id"],["origin","form","stability"],{"MIN-001":1},42,manifest())
            p=resolve_powers(g)
            self.assertEqual(p,resolve_powers(g))
            self.assertEqual(len(p),3,row["id"])
