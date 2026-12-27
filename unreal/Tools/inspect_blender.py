"""Run in Blender 4.3 to compare independently imported skinned GLBs to the Web actors."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
import numpy as np
from mathutils.kdtree import KDTree


def tree(points):
    result = KDTree(len(points))
    for i, p in enumerate(points):
        result.insert(p, i)
    result.balance()
    return result


def compare(mesh, path):
    obj = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
    evaluated = obj.to_mesh()
    try:
        coords = np.empty(len(evaluated.vertices) * 3, np.float32)
        evaluated.vertices.foreach_get("co", coords)
        transform = np.array(obj.matrix_world)
        result = coords.reshape((-1, 3)) @ transform[:3, :3].T + transform[:3, 3]
    finally:
        obj.to_mesh_clear()
    reference = np.fromfile(path, dtype="<f4").reshape((-1, 3))
    if not np.isfinite(result).all() or not np.isfinite(reference).all():
        raise ValueError(f"Invalid coordinate for {path.name}")
    # Vertex order and coincident seam duplicates may differ. Check the
    # distance in both directions, including each face, jaw and wing.
    target = tree(result)
    source = tree(reference)
    error = max(max(target.find(p)[2] for p in reference), max(source.find(p)[2] for p in result))
    return len(reference), error


def run(folder, scratch, profile):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    spec = profile["animation"]
    bpy.context.scene.render.fps = spec["hz"]
    bpy.ops.import_scene.gltf(filepath=str(folder / spec["file"]))
    (rig,) = (o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    (mesh,) = (
        o for o in bpy.context.scene.objects if o.type == "MESH" and o.find_armature() == rig
    )
    keys = mesh.data.shape_keys
    if len(rig.data.bones) != spec["joints"] or len(keys.key_blocks) != spec["shapes"] + 1:
        raise ValueError("Missing joints or shape keys")
    samples, peak, points = 0, 0, 0
    for name in spec["clips"]:
        for target in (keys, rig):
            data = target.animation_data
            track = data.nla_tracks[name]
            data.use_nla = False
            data.action = track.strips[0].action
            if tuple(data.action.frame_range) != (0, spec["frames"] - 1):
                raise ValueError(f"Truncated {name}")
        for frame in range(18, spec["frames"], 18):
            bpy.context.scene.frame_set(frame)
            path = scratch / f"{profile['id']}_{name}_{frame}.f32"
            count, error = compare(mesh, path)
            peak = max(peak, error)
            samples += 1
            points += count
            if error > 0.00005:
                raise ValueError(f"{path.name}: {error} m")
    print(f"{profile['id']}: {samples} poses, {points} positions, max {peak:.9f} m", flush=True)


if __name__ == "__main__":
    folder = Path(sys.argv[sys.argv.index("--") + 1]).resolve(strict=True)
    script = Path(__file__).with_name("watch-samples.mjs")
    with tempfile.TemporaryDirectory() as scratch:
        subprocess.run(["node", script, folder, scratch], check=True)
        for profile in json.loads((folder / "manifest.json").read_bytes())["profiles"]:
            run(folder, Path(scratch), profile)
