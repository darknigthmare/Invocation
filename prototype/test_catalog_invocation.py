import unittest
from world import World
from packs import manifest,available
from anatomy import MODULES
G=["origin","form","stability"]
class CatalogInvocationTests(unittest.TestCase):
    def test_all(self):
        for row in available(manifest()):
            with self.subTest(archetype=row["id"]):
                w=World({"MIN-001":1})
                if row["pack"]!="CORE": w.set_pack(row["pack"],True)
                uid=w.summon(G,{"MIN-001":1},42,experimental=True,archetype=row["id"])
                self.assertEqual(w.entities[uid].genome.family,row["id"])
                self.assertIn(w.entities[uid].genome.rig,MODULES)
                self.assertEqual(w.dump(),World.load(w.dump()).dump())
    def test_locked(self):
        w=World({"MIN-001":1})
        before=w.dump()
        with self.assertRaises(ValueError):
            w.summon(G,{"MIN-001":1},42,experimental=True,archetype="DLC09-B1")
        self.assertEqual(before,w.dump())
