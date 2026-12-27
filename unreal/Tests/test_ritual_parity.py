"""Sample the web clock and standalone C++ implementation at every millisecond."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class RitualParity(unittest.TestCase):
    def test_presentation(self):
        with tempfile.TemporaryDirectory() as tmp:
            probe = Path(tmp) / 'ritual'
            subprocess.run(['g++', '-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic',
                            '-I', ROOT / 'unreal/Source/Abyssarium', ROOT / 'unreal/Tests/RitualProbe.cpp',
                            '-o', probe], check=True)
            out = subprocess.check_output([probe], text=True).splitlines()
        reference = subprocess.check_output(['node', '--input-type=module', '-e', """
            import { ritualFrame } from './web/src/ritual-clock.js'
            const frames = []
            for(let ms=-1;ms<=3600;ms++) for(let mask=0;mask<4;mask++) {
              const f=ritualFrame(ms/1000,'infernal',!!(mask&1),!!(mask&2))
              frames.push(f ? [f.phase,f.progress,f.age,f.magic,f.scale] : [-1,0,0,0,1])
            }
            console.log(JSON.stringify(frames))
        """], cwd=ROOT, text=True)
        frames = json.loads(reference)
        self.assertEqual(len(out), 14408)
        self.assertEqual(len(frames), len(out))
        for index, (line, frame) in enumerate(zip(out, frames)):
            observed = list(map(float, line.split()))
            self.assertEqual(len(observed), len(frame))
            for actual, expected in zip(observed, frame):
                self.assertAlmostEqual(actual, expected, delta=1e-12, msg=(index // 4 - 1, index % 4))
        print(f'{len(out)} C++17 ritual frames match JavaScript.')
