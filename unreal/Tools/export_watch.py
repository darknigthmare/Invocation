"""Generate the three static watch meshes from the playable scenario and the live Three.js rigs."""
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]


def export(directory):
    sys.path.insert(0, str(ROOT / "web"))
    import server

    world = server.start_game({"args": {"scenario": "watch"}})
    residents = {e.genome.family: {"id": e.genome.family, "rig": e.genome.rig,
                                  "seed": str(e.genome.seed), "anatomy": e.anatomy}
                 for e in world.entities.values()}
    profiles = [residents[key] for key in ("INF-3", "INF-4", "SPE-1")]
    script = Path(__file__).with_name("export_watch.mjs")
    subprocess.run(["node", str(script.resolve()), str(Path(directory).resolve())],
                   cwd=ROOT, input=json.dumps(profiles), check=True, text=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Expected an output directory outside source control")
    export(sys.argv[1])
