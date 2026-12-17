import csv,unittest
from pathlib import Path
from ingredient_profiles import profiles,mixture,KEYS
class ProfileTests(unittest.TestCase):
    def test_coverage(self):
        path=Path(__file__).resolve().parents[1]/"data/ingredients/index.csv"
        with path.open(encoding="utf-8",newline="") as f:
            ids={r["id"] for r in csv.DictReader(f)}
        p=profiles()
        self.assertEqual(set(p),ids)
        for v in p.values():
            self.assertEqual(set(v),set(KEYS))
            self.assertTrue(all(0<=n<=1 for n in v.values()))
    def test_mixture(self):
        p=profiles()
        result=mixture({"MIN-001":2,"LIQ-001":1})
        for k in KEYS:
            self.assertAlmostEqual(result[k],(2*p["MIN-001"][k]+p["LIQ-001"][k])/3,places=4)
        self.assertEqual(result,mixture({"LIQ-001":1,"MIN-001":2}))
    def test_invalid(self):
        for v in [{},{"unknown":1},{"MIN-001":True},{"MIN-001":0}]:
            with self.assertRaises(ValueError): mixture(v)
