"""Check static and animated watch GLBs with CPython and optionally bind them in Unreal Editor 5.6."""

from hashlib import sha256
import json
import math
from pathlib import Path
import re
import struct
import sys

FOLDER = "/Game/Abyssarium/Ritual"
BANK = "DA_RitualModels"
SPECIES = ("INF-3", "INF-4", "SPE-1")


def inspect_mesh(data, profile, animated=False):
    """Validate the specific two-section, tightly packed GLB produced by export_watch."""
    magic, version, length, size, kind = struct.unpack_from("<4sIII4s", data)
    if (magic, version, length, kind) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Invalid GLB header")
    doc = json.loads(data[20 : 20 + size])
    count, kind = struct.unpack_from("<I4s", data, 20 + size)
    binary = memoryview(data)[28 + size :]
    if (count, kind, doc["buffers"]) != (len(binary), b"BIN\0", [{"byteLength": len(binary)}]):
        raise ValueError("Invalid embedded buffer")
    if (
        len(doc["meshes"]) != 1
        or doc["nodes"][0]["mesh"] != 0
        or doc.get("images")
        or (not animated and len(doc["nodes"]) != 1)
    ):
        raise ValueError("Expected one self-contained mesh")
    sections = doc["meshes"][0]["primitives"]
    if len(sections) != 2 or sections[0]["attributes"] != sections[1]["attributes"]:
        raise ValueError("Expected skin and glow sharing vertex attributes")

    def read(index, fmt, component, shape):
        attr = doc["accessors"][index]
        view = doc["bufferViews"][attr["bufferView"]]
        start, length = view.get("byteOffset", 0), view["byteLength"]
        stride = struct.calcsize(fmt)
        if (
            attr["componentType"] != component
            or attr["type"] != shape
            or attr.get("byteOffset", 0)
            or view["buffer"] != 0
            or start < 0
            or length <= 0
            or start + length > len(binary)
            or view.get("byteStride", stride) != stride
            or length != stride * attr["count"]
        ):
            raise ValueError("Invalid attribute storage")
        return struct.iter_unpack(fmt, binary[start : start + length])

    vertices = profile["vertices"]
    attrs = sections[0]["attributes"]
    for key in ("POSITION", "NORMAL", "COLOR_0", "TEXCOORD_0"):
        uv = key == "TEXCOORD_0"
        values = list(read(attrs[key], "<ff" if uv else "<fff", 5126, "VEC2" if uv else "VEC3"))
        if len(values) != vertices or not all(math.isfinite(x) for v in values for x in v):
            raise ValueError("Invalid vertex data")
        if key == "COLOR_0" and not all(0 <= x <= 1 for v in values for x in v):
            raise ValueError("Invalid vertex colour")
        if key == "NORMAL" and not all(abs(sum(x * x for x in v) - 1) < 1e-4 for v in values):
            raise ValueError("Non-unit normal")
        if key == "POSITION" and not animated:
            for axis, coords in enumerate(zip(*values)):
                lo, hi = min(coords), max(coords)
                if (
                    hi <= lo
                    or abs(lo + hi) > 1e-5
                    or not math.isclose(hi - lo, profile["dimensions"][axis], abs_tol=1e-5)
                ):
                    raise ValueError("Dimensions or pivot do not match")

    if animated:
        inspect_animation(doc, profile, read)
    indices = 0
    for slot, section in enumerate(sections):
        if section.get("mode", 4) != 4 or section["material"] != slot:
            raise ValueError("Unexpected primitive or material slot")
        index = section["indices"]
        code = doc["accessors"][index]["componentType"]
        fmt = {5123: "<H", 5125: "<I"}[code]
        if doc["accessors"][index]["count"] % 3:
            raise ValueError("Incomplete triangle")
        for (i,) in read(index, fmt, code, "SCALAR"):
            if i >= vertices:
                raise ValueError("Index outside vertex buffer")
            indices += 1
    if indices != profile["triangles"] * 3:
        raise ValueError("Unexpected triangle count")


CLIPS = ("Veille", "Repos", "Appel", "Accueil", "Alerte", "Jeu")


def inspect_animation(doc, profile, read):
    spec = profile["animation"]
    count = spec["joints"]
    shapes = spec["shapes"]
    nodes = doc["nodes"]
    if (
        spec["clips"] != list(CLIPS)
        or spec["frames"] != 109
        or spec["hz"] != 30
        or shapes < 1
        or [a["name"] for a in doc["animations"]] != list(CLIPS)
    ):
        raise ValueError("Missing or incompatible animation")
    if (
        len(nodes) != count + 1
        or len(doc["skins"]) != 1
        or nodes[0]["skin"] != 0
        or nodes[1]["name"] != "Root"
        or nodes[0]["children"] != [1]
        or len({n["name"] for n in nodes}) != len(nodes)
    ):
        raise ValueError("Expected a single, named skeleton")
    rig = doc["skins"][0]
    if (
        rig["joints"] != list(range(1, count + 1))
        or rig["skeleton"] != 1
        or sorted(c for node in nodes for c in node.get("children", [])) != rig["joints"]
        or any(c <= i for i, node in enumerate(nodes) for c in node.get("children", []))
    ):
        raise ValueError("Invalid joint hierarchy")

    def values(index, length, size):
        if doc["accessors"][index]["count"] != length:
            raise ValueError("Invalid animation channel length")
        kind = {1: "SCALAR", 3: "VEC3", 4: "VEC4", 16: "MAT4"}[size]
        for row in read(index, f"<{size}f", 5126, kind):
            if not all(map(math.isfinite, row)):
                raise ValueError("Non-finite animation sample")
            yield row

    for row in values(rig["inverseBindMatrices"], count, 16):
        if any(abs(row[i]) > 1e-5 for i in (3, 7, 11)) or abs(row[-1] - 1) > 1e-5:
            raise ValueError("Invalid inverse bind matrix")

    mesh = doc["meshes"][0]
    a, b = mesh["primitives"]
    attrs = a["attributes"]
    vertices = profile["vertices"]
    indices = read(attrs["JOINTS_0"], "<4H", 5123, "VEC4")
    weights = values(attrs["WEIGHTS_0"], vertices, 4)
    if doc["accessors"][attrs["JOINTS_0"]]["count"] != vertices:
        raise ValueError("Wrong number of joints per mesh")
    for js, ws in zip(indices, weights):
        if (
            max(js) >= count
            or min(ws) < 0
            or abs(sum(ws) - 1) > 1e-5
            or any(not w and j for j, w in zip(js, ws))
        ):
            raise ValueError("Invalid skin weights or joint")
    if (
        len(a["targets"]) != shapes
        or a["targets"] != b["targets"]
        or len(set(mesh["extras"]["targetNames"])) != shapes
        or mesh["weights"] != [0] * shapes
    ):
        raise ValueError("Incompatible morph targets")
    for target in a["targets"]:
        for field in ("POSITION", "NORMAL"):
            # Exhaust the iterator even if a first nonzero delta is found.
            peak = max(max(map(abs, row)) for row in values(target[field], vertices, 3))
            if field == "POSITION" and peak == 0:
                raise ValueError("Empty morph target")

    for clip in doc["animations"]:
        expected = {
            (i, p) for i in range(2, count + 1) for p in ("rotation", "scale", "translation")
        }
        expected.add((0, "weights"))
        for channel in clip["channels"]:
            key = channel["target"]
            path = key["path"]
            pair = (key["node"], path)
            if pair not in expected:
                raise ValueError("Unexpected animation channel")
            expected.remove(pair)
            sampler = clip["samplers"][channel["sampler"]]
            length = doc["accessors"][sampler["input"]]["count"]
            times = [t for (t,) in values(sampler["input"], length, 1)]
            if (
                not 2 <= len(times) <= spec["frames"]
                or times[0] != 0
                or abs(times[-1] - 3.6) > 1e-6
                or any(y <= x for x, y in zip(times, times[1:]))
                or sampler["interpolation"] != "LINEAR"
            ):
                raise ValueError("Invalid timing")
            index = sampler["output"]
            if path == "weights":
                values_flat = [v for (v,) in values(index, length * shapes, 1)]
                if min(values_flat) < 0 or max(values_flat) > 1:
                    raise ValueError("Invalid morph weight")
                start, end = values_flat[:shapes], values_flat[-shapes:]
            else:
                rows = list(values(index, length, 4 if path == "rotation" else 3))
                if path == "rotation" and any(abs(sum(v * v for v in q) - 1) > 1e-5 for q in rows):
                    raise ValueError("Invalid orientation")
                if path == "scale" and any(min(q) <= 0 for q in rows):
                    raise ValueError("Invalid joint scale")
                start, end = rows[0], rows[-1]
            if math.dist(start, end) > 1e-5:
                raise ValueError("Open loop")
        if expected:
            raise ValueError("Missing animation channels")


def validate(directory, animated=False):
    root = Path(directory).resolve(strict=True)
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    profiles = manifest["profiles"]
    if manifest["version"] != 1 or tuple(p["id"] for p in profiles) != SPECIES:
        raise ValueError("Unexpected model IDs or order")
    files = {}
    for p in profiles:
        name = "SM_Ritual_" + p["id"].replace("-", "_") + ".glb"
        path = root / name
        data = path.read_bytes()
        if p["file"] != name or sha256(data).hexdigest() != p["sha256"]:
            raise ValueError(f"File or digest mismatch for {name}")
        inspect_mesh(data, p)
        if animated:
            name = "SK_Ritual_" + p["id"].replace("-", "_") + ".glb"
            extra = p.get("animation", {})
            path = root / name
            if extra.get("file") != name:
                raise ValueError(f"Missing animation for {p['id']}")
            data = path.read_bytes()
            if sha256(data).hexdigest() != extra["sha256"]:
                raise ValueError(f"Animation digest mismatch for {name}")
            inspect_mesh(data, p, animated=True)
        files[p["id"]] = path
    return files


def import_models(files):
    import unreal

    assets = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    bank_path = FOLDER + "/" + BANK
    bank = assets.load_asset(bank_path) if assets.does_asset_exist(bank_path) else None
    if bank is not None and not isinstance(bank, unreal.InvocationRitualModels):
        raise TypeError(f"Unexpected asset at {bank_path}")
    meshes = {}
    tasks = []
    for key, path in files.items():
        dest = FOLDER + "/" + path.stem
        if assets.does_asset_exist(dest):
            meshes[key] = assets.load_asset(dest)
            continue
        task = unreal.AssetImportTask()
        task.set_editor_property("filename", str(path))
        task.set_editor_property("destination_path", FOLDER)
        task.set_editor_property("automated", True)
        task.set_editor_property("replace_existing", False)
        task.set_editor_property("save", True)
        tasks.append((key, task))
    if tasks:
        tools.import_asset_tasks([task for _, task in tasks])
    for key, task in tasks:
        results = [obj for obj in task.get_objects() if isinstance(obj, unreal.StaticMesh)]
        if len(results) != 1:
            raise ValueError(f"Expected one StaticMesh for {key}, found {len(results)}")
        meshes[key] = results[0]
    if not all(isinstance(obj, unreal.StaticMesh) for obj in meshes.values()):
        raise TypeError("Unexpected existing asset in the mesh folder")

    if bank is None:
        factory = unreal.DataAssetFactory()
        factory.set_editor_property("data_asset_class", unreal.InvocationRitualModels)
        bank = tools.create_asset(BANK, FOLDER, unreal.InvocationRitualModels, factory)
        if bank is None:
            raise RuntimeError(f"Could not create {bank_path}")
    models = dict(bank.get_editor_property("models"))
    for key, mesh in meshes.items():
        if models.get(unreal.Name(key)) is None:
            models[unreal.Name(key)] = mesh
    bank.set_editor_property("models", models)
    if not assets.save_loaded_asset(bank, only_if_is_dirty=False):
        raise RuntimeError(f"Could not save {bank_path}")
    unreal.log(
        f"{bank_path} imported. Assign a Niagara system to Particles and run Validate Bindings."
    )


def clip_keys(names):
    """Match by complete token, ignoring case and importer prefixes and suffixes."""
    clips = {}
    for name in names:
        words = re.findall(r"[a-z]+", name.lower())
        matches = [clip for clip in CLIPS if clip.lower() in words]
        if len(matches) != 1 or matches[0] in clips:
            raise ValueError(f"Unknown, ambiguous or duplicate clip {name}")
        clips[matches[0]] = name
    if set(clips) != set(CLIPS):
        raise ValueError(
            "Expected six distinct animations. Check the Interchange animation import settings."
        )
    return clips


def import_performances(files):
    """Run after static import. Never replace existing content or save a partial binding."""
    import unreal

    assets = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    bank = assets.load_asset(FOLDER + "/" + BANK)
    if not isinstance(bank, unreal.InvocationRitualModels):
        raise ValueError("Import the static meshes before binding the performances")
    original = dict(bank.get_editor_property("performances"))
    updated = dict(original)
    for key, path in files.items():
        dest = FOLDER + "/Motions/" + key.replace("-", "_")
        if unreal.Name(key) in original:
            continue
        found = (
            assets.list_assets(dest, recursive=True) if assets.does_directory_exist(dest) else []
        )
        if found:
            objects = [assets.load_asset(p) for p in found]
        else:
            task = unreal.AssetImportTask()
            task.set_editor_property("filename", str(path))
            task.set_editor_property("destination_path", dest)
            task.set_editor_property("automated", True)
            task.set_editor_property("replace_existing", False)
            task.set_editor_property("save", True)
            tools.import_asset_tasks([task])
            objects = list(task.get_objects())

        meshes = [obj for obj in objects if isinstance(obj, unreal.SkeletalMesh)]
        if len(meshes) != 1:
            raise ValueError(f"{dest}: expected one SkeletalMesh")
        sequences = [obj for obj in objects if isinstance(obj, unreal.AnimSequence)]
        lookup = clip_keys(obj.get_name() for obj in sequences)
        motions = {
            unreal.Name(k): next(obj for obj in sequences if obj.get_name() == name)
            for k, name in lookup.items()
        }
        row = unreal.InvocationPerformance()
        row.set_editor_property("body", meshes[0])
        row.set_editor_property("motions", motions)
        updated[unreal.Name(key)] = row

    bank.set_editor_property("performances", updated)
    try:
        valid, errors = bank.validate_performances()
        if not valid:
            raise ValueError("\n".join(map(str, errors)))
        if not assets.save_loaded_asset(bank, only_if_is_dirty=False):
            raise RuntimeError("Could not save the watch performances")
    except Exception:
        bank.set_editor_property("performances", original)
        raise
    unreal.log("Watch performances bound. Run Automation RunTests Abyssarium.Content.Performances.")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--check":
        print(f"{len(validate(sys.argv[2]))} static watch meshes verified.")
    elif len(sys.argv) == 3 and sys.argv[1] == "--check-animations":
        print(f"{len(validate(sys.argv[2], animated=True))} animated watch meshes verified.")
    elif len(sys.argv) == 3 and sys.argv[1] == "--import-animations":
        import_performances(validate(sys.argv[2], animated=True))
    elif len(sys.argv) == 2:
        import_models(validate(sys.argv[1]))
    else:
        raise SystemExit(
            "Expected [--check|--check-animations|--import-animations] <Models directory>"
        )
