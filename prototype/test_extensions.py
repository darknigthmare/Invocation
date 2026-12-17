import unittest
import tempfile
from pathlib import Path
from affinity import invoke_affinity
from anatomy import resolve
from persistence import save,load
from world import World

class Extensions(unittest.TestCase):
    def test_anatomy(self):
        for ingredient,legs in [("POU-004",2),("ANA-001",4),("LIQ-002",0)]:
            g=invoke_affinity(["origin","form","stability"],{ingredient:1},42)
            self.assertEqual(resolve(g),resolve(g))
            self.assertEqual(resolve(g)["legs"],legs)
    def test_disk_roundtrip(self):
        w=World({"POU-004":2})
        w.summon(["origin","form","stability"],{"POU-004":1},42)
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"save.json"
            save(w,p)
            self.assertEqual(w.dump(),load(p).dump())
            w.tick()
            save(w,p)
            self.assertEqual(w.dump(),load(p).dump())
