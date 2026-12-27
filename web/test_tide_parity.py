"""Exercise the browser's seal reader against the authoritative simulation."""
import json
from pathlib import Path
from random import Random
import subprocess
import sys
import unittest

WEB = Path(__file__).resolve().parent
sys.path.insert(0, str(WEB.parent / "prototype"))
from tide_trace import recognise, sample


def gestures():
    """Deterministic variations in sampling, start, handedness and wobble."""
    rng = Random(998)

    def jitter(value):
        return max(0, min(1000, int(value + rng.uniform(-13, 13))))

    for motif in ("ring", "eight", "trefoil"):
        for i in range(1500):
            points = sample(motif)[::rng.choice([1, 2, 4, 8])][:-1]
            seam = rng.randrange(len(points))
            points = points[seam:] + points[:seam+1]
            if i % 2:
                points.reverse()
            if i % 3 == 0:
                points = [[y, x] for x, y in points]
            dx, dy = rng.randint(0, 40), rng.randint(0, 120)
            scale, skew = rng.uniform(.41, .89), rng.uniform(-.13, .13)
            yield motif, [[jitter(x + dx + skew * (y - 500)), jitter(y * scale + dy)]
                          for x, y in points]
    for _ in range(2000):
        yield None, [[rng.randint(0, 1000), rng.randint(0, 1000)] for _ in range(rng.randint(0, 97))]


class TideParityTests(unittest.TestCase):
    def test_browser_and_simulation_agree(self):
        cases = list(gestures())
        program = """
            import { recognise } from './src/tide-rules.js'
            import { readFileSync } from 'node:fs'
            const strokes = JSON.parse(readFileSync(0, 'utf8'))
            process.stdout.write(JSON.stringify(strokes.map(recognise)))
        """
        run = subprocess.run(
            ["node", "--input-type=module", "-e", program], cwd=WEB,
            input=json.dumps([line for _, line in cases]),
            text=True, stdout=subprocess.PIPE, check=True, timeout=60,
        )
        results = json.loads(run.stdout)
        self.assertEqual(len(results), len(cases))
        matches = {"ring": 0, "eight": 0, "trefoil": 0, None: 0}
        confusion = {key: dict.fromkeys(matches, 0) for key in matches}
        for i, ((intended, path), client) in enumerate(zip(cases, results)):
            try:
                accepted = recognise(path)
            except ValueError:
                accepted = None
            self.assertEqual(client, accepted, f"Gesture {i}")
            confusion[intended][client] += 1
            if client == intended:
                matches[intended] += 1
        # A few deformed eights lose a lobe. Agreement alone would also
        # permit both implementations to reject every valid drawing.
        self.assertGreaterEqual(matches["ring"], 1450)
        self.assertGreaterEqual(matches["eight"], 1450)
        print("Web/Python synthetic gestures", confusion)
        self.assertGreaterEqual(matches["trefoil"], 1200)
        self.assertEqual(matches[None], 2000)


if __name__ == "__main__":
    unittest.main()
