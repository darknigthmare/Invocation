"""Independent Blender readback for the two keepers and both mesh densities."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy

TOOLS = Path(__file__).parent.resolve()
sys.path.insert(0, str(TOOLS))
from inspect_blender import compare

SAMPLES = {
    "Veille": (0, 15, 37, 93, 177, 273, 350, 455, 480),
    "Appel": (0, 9, 20, 30, 44, 55, 60, 101, 120),
}


def inspect(folder, scratch, name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 60
    bpy.ops.import_scene.gltf(filepath=str(folder / f"{name}.glb"))
    objects = bpy.context.scene.objects
    (rig,) = (o for o in objects if o.type == "ARMATURE")
    (mesh,) = (o for o in objects if o.type == "MESH" and o.find_armature() == rig)
    keys = mesh.data.shape_keys
    assert len(mesh.data.materials) == 4, "Incomplete optical stack"
    assert len(rig.data.bones) == 4 and len(keys.key_blocks) == 7, "Missing bones or morphs"
    for title, frames in SAMPLES.items():
        worst = 0
        points = 0
        for target in (keys, rig):
            data = target.animation_data
            data.use_nla = False
            data.action = data.nla_tracks[title].strips[0].action
            assert tuple(data.action.frame_range) == (0, frames[-1]), "Truncated clip"
        for f in frames:
            bpy.context.scene.frame_set(f)
            size, error = compare(mesh, scratch / f"{name}_{title}_{f}.f32")
            worst = max(worst, error)
            points += size
        print(
            f"{name} {title} ({len(frames)} poses): {points} positions, error {worst:.9f} m",
            flush=True,
        )
        if worst > 0.000005:
            raise ValueError(f"{name} {title} does not match web poses")


if __name__ == "__main__":
    folder = Path(sys.argv[sys.argv.index("--") + 1]).resolve(strict=True)
    with tempfile.TemporaryDirectory() as work:
        subprocess.run(
            ["node", TOOLS / "guardian-samples.mjs", work, json.dumps(SAMPLES)], check=True
        )
        for label in ("Ambre", "Ecume", "Ambre-mobile", "Ecume-mobile"):
            inspect(folder, Path(work), label)
