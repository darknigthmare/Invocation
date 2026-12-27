// Run with Node from any directory. Generate a real specimen of both extreme
// sizes for each entry, using the Python resolver that feeds the save files.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const specimens = JSON.parse(
  execFileSync(
    process.env.PYTHON || 'python',
    [
      '-B',
      '-c',
      `
import json
from types import SimpleNamespace
from anatomy import resolve_extended
rows=json.load(open('../data/creatures/rig_profiles.json'))
out=[]
for k,row in enumerate(rows):
  need={75,150}
  for seed in range(k*101,k*101+256):
    anatomy=resolve_extended(SimpleNamespace(rig=row['rig'],seed=seed))
    if anatomy['scale_percent'] in need:
      out.append(dict(id=row['id'],rig=row['rig'],seed=seed,anatomy=anatomy))
      need.remove(anatomy['scale_percent'])
      if not need: break
  assert not need
print(json.dumps(out))
`,
    ],
    { cwd: new URL('../prototype/', import.meta.url) },
  ),
)

const priorities = new Set([
  'INF-3',
  'INF-4',
  'SPE-1',
  'REP-110',
  'AQU-105',
  'INS-105',
  'VEG-102',
  'ART-101',
  'ARA-101',
  'JOK-2',
  'CHI-1',
  'CAM-2',
  'DLC03-B2',
  'REP-109',
  'CYB-3',
  'FON-1',
  'INS-103',
  'AQU-102',
  'REP-108',
  'SPE-102',
])
export { roster, specimens, priorities }
