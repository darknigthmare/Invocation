import unittest
from world import World
from packs import manifest
class PackTests(unittest.TestCase):
    def test_independent(self):
        for pack in manifest():
            if pack=="CORE": continue
            w=World()
            self.assertEqual({r["pack"] for r in w.available_archetypes()},{"CORE"})
            w.set_pack(pack,True)
            self.assertEqual({r["pack"] for r in w.available_archetypes()},{"CORE",pack})
            w=World.load(w.dump())
            self.assertIn(pack,w.enabled_packs)
            w.set_pack(pack,False)
            self.assertEqual(w.enabled_packs,["CORE"])
    def test_required(self):
        w=World()
        before=w.dump()
        with self.assertRaises(ValueError): w.set_pack("CORE",False)
        with self.assertRaises(ValueError): w.set_pack("unknown",True)
        self.assertEqual(before,w.dump())
    def test_all(self):
        w=World()
        for pack in manifest(): w.set_pack(pack,True)
        from packs import available
        self.assertEqual(w.available_archetypes(),available(manifest()))
        self.assertGreaterEqual(len(w.available_archetypes()),146)
