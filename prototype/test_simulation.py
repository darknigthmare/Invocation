import unittest
from simulation import invoke, serialize, restore, FAMILIES

class InvocationTests(unittest.TestCase):
    def setUp(self):
        self.glyphs = ["origin", "form", "stability"]
    def test_determinism(self):
        self.assertEqual(invoke(self.glyphs, {"MIN-001":2,"LIQ-001":1}, 42),
                         invoke(self.glyphs[::-1], {"LIQ-001":1,"MIN-001":2}, 42))
    def test_roundtrip(self):
        g = invoke(self.glyphs, {"MIN-001":1}, 7)
        self.assertEqual(g, restore(serialize(g)))
    def test_invalid_graph(self):
        with self.assertRaises(ValueError):
            invoke(["origin"], {"MIN-001":1}, 7)
    def test_invalid_quantity(self):
        with self.assertRaises(ValueError):
            invoke(self.glyphs, {"MIN-001":0}, 7)
    def test_family_coverage(self):
        self.assertEqual({invoke(self.glyphs, {"MIN-001":1}, s).family for s in range(100)}, set(FAMILIES))
if __name__ == "__main__":
    unittest.main()
