"""Cross-check the live C++17 phase dispatcher and classification against the web client."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


def web(code, cases):
    script = """
        import { ritualClock, ritualFamily } from './web/src/ritual-clock.js'
        import { readFileSync } from 'node:fs'
        const cases = JSON.parse(readFileSync(0, 'utf8'))
    """ + code
    result = subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT,
                                     text=True, input=json.dumps(cases))
    return json.loads(result)


class RitualPlayback(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.probe = Path(temp.name) / 'playback'
        subprocess.run(['g++', '-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic',
                        '-I', ROOT / 'unreal/Source/Abyssarium', ROOT / 'unreal/Tests/RitualPlaybackProbe.cpp',
                        '-o', cls.probe], check=True)

    def simulate(self, cases):
        commands = ''.join(' '.join(map(str, row)) + '\n' for row in cases)
        output = subprocess.check_output([self.probe], input=commands, text=True).splitlines()
        self.assertEqual(len(output), len(cases))
        return output

    def test_signatures_and_echoes(self):
        profiles = json.loads((ROOT / 'data/creatures/rig_profiles.json').read_text('utf-8'))
        profiles += [{'id': 'LAB-1', 'rig': 'articulated_object'}, {'id': 'LAB-2', 'rig': 'biped'}]
        cases = [('signature', echo + 2 * (profile['rig'] == 'articulated_object'), profile['id'])
                 for profile in profiles for echo in (0, 1)]
        expected = web("""
            console.log(JSON.stringify(cases.map(([,mask,family]) => ritualFamily({
                echo_of: mask & 1 ? 'original' : null,
                genome: {family, rig: mask & 2 ? 'articulated_object' : 'biped'}
            }))))
        """, cases)
        self.assertEqual(len(set(expected)), 8)
        self.assertEqual(self.simulate(cases), expected)
        print(f'{len(cases)} C++17 classifications match JavaScript including echoes and unknown IDs.')

    def test_playback_and_cues(self):
        cases = []
        for mask in range(4):
            for _ in range(10):
                cases.append(('start', mask))
                cases.extend(('time', t) for t in range(-1, 3710, 17))
            cases.append(('start', mask))
            cases.extend(('time', t) for t in (0, 549, 550, 550, 1449, 1450, 2399, 2400, 3599, 3600))
            cases.extend([('start', mask), ('time', 1550), ('time', 850), ('cancel', 0),
                          ('cancel', 0), ('time', 2600), ('start', mask), ('start', mask),
                          ('time', 2800), ('time', 7000)])
        expected = web("""
            const events = []
            const clock = ritualClock(f => events.push(f.phase), () => events.push(-1))
            console.log(JSON.stringify(cases.map(([command, n]) => {
                const f = command === 'start'
                    ? clock.start(0, 'infernal', {softFlashes: !!(n & 1), motion: !!(n & 2)})
                    : command === 'time' ? clock.sample(n) : clock.cancel()
                const fields = f ? [f.phase, f.progress, f.age, f.magic, f.scale] : [-1,0,0,0,1]
                return fields.concat(events.splice(0))
            })))
        """, cases)
        self.assertEqual(len(expected), len(cases))
        for index, (line, reference) in enumerate(zip(self.simulate(cases), expected)):
            observed = list(map(float, line.split()))
            self.assertEqual(observed[5:], reference[5:], msg=(index, cases[index]))
            for actual, value in zip(observed[:5], reference[:5]):
                self.assertAlmostEqual(actual, value, delta=1e-12, msg=(index, cases[index]))
        print(f'{len(cases)} C++17 playback steps match JavaScript, including skipped and interrupted phases.')
