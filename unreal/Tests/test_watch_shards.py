"""Sample the scalar HLSL expressions as C++17 against the web launch buffer and physics."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class WatchShards(unittest.TestCase):
    def test_scatter(self):
        with tempfile.TemporaryDirectory() as tmp:
            probe = Path(tmp) / "shards"
            subprocess.run(["g++", "-std=c++17", "-Wall", "-Wextra", "-Werror", "-pedantic",
                            "-I", ROOT / "unreal/Source/Abyssarium", ROOT / "unreal/Tests/ShardProbe.cpp",
                            "-o", probe], check=True)
            samples = subprocess.check_output([probe], text=True).splitlines()

        # Evaluate the ballistic equations from seal-shards.js in double precision,
        # using its real per-vertex launch attributes. No WebGL or GPU emulation.
        reference = subprocess.check_output(["node", "--input-type=module", "-e", """
            import { inlaidSeal } from './web/src/seal-shards.js'
            import { ritualFrame } from './web/src/ritual-clock.js'
            const chips = inlaidSeal().getAttribute('launch')
            const {sin, cos, exp, max, min, PI} = Math
            function fade(x) {
              const t = max(0, min(1, x))
              return 1 - t*t*(3 - 2*t)
            }
            const values = []
            for (let tick = 0; tick < 216; tick++) {
              const f = ritualFrame(tick/60)
              for (let i = 4; i < chips.count; i += 24) {
                const a = chips.getX(i), speed = chips.getZ(i)
                const dt = max(0, tick/60 - chips.getY(i))
                const flight = speed / 4.905
                const t = min(dt, flight), rebound = max(0, min(dt-flight, .24*flight))
                const h = speed*t + .24*speed*rebound - 4.905*(t*t + rebound*rebound)
                const drag = 1 - exp(-1.48*dt)
                const r = 168 + 100*chips.getW(i)*drag
                const angle = a + .12*drag*cos(3*a)
                values.push([-r*cos(angle), -r*sin(angle), 8.1 + 100*max(0,h),
                  2*PI*t/flight + .44*sin(PI*rebound/(.24*flight)),
                  2*sin(PI*t/flight)*sin(a*19),
                  fade((f.phase + f.progress - 3)/(.85 + .11*sin(7*a))),
                  fade(Math.abs(dt-flight)/.13)])
              }
            }
            console.log(JSON.stringify(values))
        """], cwd=ROOT, text=True)
        expected = json.loads(reference)
        self.assertEqual(len(expected), 9072)
        self.assertEqual(len(samples), len(expected))
        for index, (line, row) in enumerate(zip(samples, expected)):
            values = list(map(float, line.split()))
            self.assertEqual(len(values), len(row))
            for j, value in enumerate(values):
                self.assertAlmostEqual(value, row[j], delta=.001 if j < 3 else .00003,
                                       msg=(index // 42, index % 42, j))
        print("9072 shard samples match the web launch data and analytical reference.")
