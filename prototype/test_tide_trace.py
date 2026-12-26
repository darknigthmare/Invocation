import unittest

from tide_trace import recognise, sample


class TraceTests(unittest.TestCase):
    def test_normalised_and_reversed(self):
        for motif in ("ring", "eight"):
            stroke = sample(motif)
            for step in (1, 2, 4, 8):
                route = stroke[::step]
                for seam in range(len(route)-1):
                    moved = route[seam:-1] + route[:seam+1]
                    self.assertEqual(recognise(moved), motif)
                    self.assertEqual(recognise([[x//2, 200+y//4] for x, y in moved[::-1]]), motif)
                    self.assertEqual(recognise([[y, 1000-x] for x, y in moved]), motif)

    def test_rejects_open_and_degenerate_strokes(self):
        ring = sample("ring")
        for path in (None, {}, [], [None]*8, [[100, 100]]*25, [[0, 0], [1000, 1000]]*8,
                     ring[:34], ring*2, ring*5, [[False, 1]]+ring, [[0.5, 0]]+ring, ring+[[1001, 0]]):
            with self.assertRaisesRegex(ValueError, 'Invalid tide trace'):
                recognise(path)
