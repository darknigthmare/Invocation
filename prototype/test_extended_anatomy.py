import unittest
from anatomy import MODULES,resolve,resolve_extended
from simulation import Genome
class ExtendedAnatomyTests(unittest.TestCase):
    def test_rigs(self):
        self.assertEqual(len(MODULES),8)
        for rig,traits in MODULES.items():
            g=Genome("test",rig,42,.8)
            a=resolve_extended(g)
            self.assertEqual(a,resolve_extended(g))
            for k,values in traits.items(): self.assertIn(a[k],values)
            self.assertIn(a["scale_percent"],[75,100,125,150])
    def test_legacy(self):
        for rig in ["biped","quadruped","floating"]:
            g=Genome("test",rig,42,.8)
            a=resolve(g)
            self.assertEqual(a,{k:resolve_extended(g)[k] for k in a})
