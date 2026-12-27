"""Check static watch GLBs with CPython and optionally bind them in Unreal Editor 5.6."""
from hashlib import sha256
import json
import math
from pathlib import Path
import struct
import sys

FOLDER = "/Game/Abyssarium/Ritual"
BANK = "DA_RitualModels"
SPECIES = ("INF-3", "INF-4", "SPE-1")


def inspect_mesh(data, profile):
    """Validate the specific two-section, tightly packed GLB produced by export_watch."""
    magic, version, length, size, kind = struct.unpack_from("<4sIII4s", data)
    if (magic, version, length, kind) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Invalid GLB header")
    doc = json.loads(data[20:20 + size])
    count, kind = struct.unpack_from("<I4s", data, 20 + size)
    binary = memoryview(data)[28 + size:]
    if (count, kind, doc["buffers"]) != (len(binary), b"BIN\0", [{"byteLength": len(binary)}]):
        raise ValueError("Invalid embedded buffer")
    if len(doc["nodes"]) != 1 or len(doc["meshes"]) != 1 or doc["nodes"][0]["mesh"] != 0:
        raise ValueError("Expected one static mesh")
    sections = doc["meshes"][0]["primitives"]
    if len(sections) != 2 or sections[0]["attributes"] != sections[1]["attributes"]:
        raise ValueError("Expected skin and glow sharing vertex attributes")

    def read(index, fmt, component, shape):
        attr = doc["accessors"][index]
        view = doc["bufferViews"][attr["bufferView"]]
        start, length = view.get("byteOffset", 0), view["byteLength"]
        stride = struct.calcsize(fmt)
        if (attr["componentType"] != component or attr["type"] != shape or attr.get("byteOffset", 0)
                or view["buffer"] != 0 or start < 0 or length <= 0 or start + length > len(binary)
                or view.get("byteStride", stride) != stride or length != stride * attr["count"]):
            raise ValueError("Invalid attribute storage")
        return struct.iter_unpack(fmt, binary[start:start + length])

    vertices = profile["vertices"]
    attrs = sections[0]["attributes"]
    for key in ("POSITION", "NORMAL", "COLOR_0", "TEXCOORD_0"):
        uv = key == "TEXCOORD_0"
        values = list(read(attrs[key], "<ff" if uv else "<fff", 5126, "VEC2" if uv else "VEC3"))
        if len(values) != vertices or not all(math.isfinite(x) for v in values for x in v):
            raise ValueError("Invalid vertex data")
        if key == "COLOR_0" and not all(0 <= x <= 1 for v in values for x in v):
            raise ValueError("Invalid vertex colour")
        if key == "NORMAL" and not all(abs(sum(x*x for x in v) - 1) < 1e-4 for v in values):
            raise ValueError("Non-unit normal")
        if key == "POSITION":
            for axis, coords in enumerate(zip(*values)):
                lo, hi = min(coords), max(coords)
                if (hi <= lo or abs(lo + hi) > 1e-5
                        or not math.isclose(hi - lo, profile["dimensions"][axis], abs_tol=1e-5)):
                    raise ValueError("Dimensions or pivot do not match")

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


def validate(directory):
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
    unreal.log(f"{bank_path} imported. Assign a Niagara system to Particles and run Validate Bindings.")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--check":
        print(f"{len(validate(sys.argv[2]))} static watch meshes verified.")
    elif len(sys.argv) == 2:
        import_models(validate(sys.argv[1]))
    else:
        raise SystemExit("Expected [--check] <Models directory>")
