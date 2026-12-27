"""Exercise the browser's seal reader against the authoritative simulation."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

WEB = Path(__file__).resolve().parent
sys.path.insert(0, str(WEB.parent / "prototype"))
sys.path.insert(0, str(WEB.parent / "tools"))
from tide_trace import recognise
from gesture_cases import gestures, trials


class TideParityTests(unittest.TestCase):
    def test_browser_and_simulation_agree(self):
        matches = self.check_cases(list(gestures()))
        self.assertGreaterEqual(matches["ring"], 1450)
        self.assertGreaterEqual(matches["eight"], 1490)
        self.assertGreaterEqual(matches["trefoil"], 1490)
        self.assertEqual(matches[None], 2000)

    def test_rotated_and_uneven_loops(self):
        matches = self.check_cases(list(trials()))
        for motif in ("ring", "eight", "trefoil"):
            self.assertGreaterEqual(matches[motif], 395)
        self.assertEqual(matches[None], 1200)

    def check_cases(self, cases):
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
        for intended, row in confusion.items():
            for detected, count in row.items():
                if detected is not None and intended != detected:
                    self.assertEqual(count, 0, (intended, detected))
        print("Web/Python synthetic gestures", confusion)
        return matches


if __name__ == "__main__":
    unittest.main()
