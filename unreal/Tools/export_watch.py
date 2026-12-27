"""Generate watch models from the playable scenario and the live Three.js rigs."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]


def export(directory, animation=False):
    sys.path.insert(0, str(ROOT / "web"))
    import server

    world = server.start_game({"args": {"scenario": "watch"}})
    residents = {
        e.genome.family: {
            "id": e.genome.family,
            "rig": e.genome.rig,
            "seed": str(e.genome.seed),
            "anatomy": e.anatomy,
        }
        for e in world.entities.values()
    }
    profiles = [residents[key] for key in ("INF-3", "INF-4", "SPE-1")]
    script = Path(__file__).with_name("export_watch.mjs")
    cmd = ["node", str(script.resolve()), str(Path(directory).resolve())]
    if animation:
        cmd.append("--animation")
    subprocess.run(cmd, cwd=ROOT, input=json.dumps(profiles), check=True, text=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Output directory outside source control")
    parser.add_argument("--animation", action="store_true", help="Also generate articulated GLBs")
    args = parser.parse_args()
    export(args.directory, args.animation)
