"""Validate the WAV pack with CPython or import it through the UE 5.6 Python console."""
from pathlib import Path
import sys
import wave

FAMILIES = ("infernal", "spectral", "cosmic", "organic", "mechanical", "kawaii", "chibi", "joke")
PHASES = ("anticipation", "apparition", "stabilisation", "residu")
FOLDER = "/Game/Abyssarium/Ritual"
BANK = "DA_RitualAudio"


def validate(directory):
    root = Path(directory).resolve(strict=True)
    names = [f"SW_Ritual_{family}_{phase}" for family in FAMILIES for phase in PHASES]
    files = [root / (name + ".wav") for name in names]
    for path in files:
        with wave.open(str(path), "rb") as source:
            if (source.getnchannels(), source.getframerate(), source.getsampwidth()) != (1, 48000, 2):
                raise ValueError(f"{path.name} requires mono PCM16 at 48000 Hz")
            frames = source.getnframes()
            if not 0 < frames <= 48000 * 10 or len(source.readframes(frames)) != 2 * frames:
                raise ValueError(f"Invalid frame count or truncated samples in {path.name}")
    return files


def import_bank(files):
    import unreal

    assets = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    bank_path = FOLDER + "/" + BANK
    bank = assets.load_asset(bank_path) if assets.does_asset_exist(bank_path) else None
    if bank is not None and not isinstance(bank, unreal.InvocationManifestationAudioBank):
        raise TypeError(f"Unexpected asset at {bank_path}")
    tasks = []
    for path in files:
        if assets.does_asset_exist(FOLDER + "/" + path.stem):
            continue  # Preserve imports and any manual adjustments.
        task = unreal.AssetImportTask()
        task.set_editor_property("filename", str(path))
        task.set_editor_property("destination_path", FOLDER)
        task.set_editor_property("automated", True)
        task.set_editor_property("replace_existing", False)
        task.set_editor_property("save", True)
        tasks.append(task)
    if tasks:
        tools.import_asset_tasks(tasks)

    sounds = {}
    for path in files:
        sound = assets.load_asset(FOLDER + "/" + path.stem)
        if not isinstance(sound, unreal.SoundWave):
            raise TypeError(f"Missing SoundWave for {path.name}")
        sounds[unreal.Name(path.stem)] = sound

    if bank is None:
        factory = unreal.DataAssetFactory()
        factory.set_editor_property("data_asset_class", unreal.InvocationManifestationAudioBank)
        bank = tools.create_asset(BANK, FOLDER, unreal.InvocationManifestationAudioBank, factory)
        if bank is None:
            raise RuntimeError(f"Could not create {bank_path}")
    existing = dict(bank.get_editor_property("sounds"))
    for name, sound in sounds.items():
        if existing.get(name) is None:
            existing[name] = sound
    bank.set_editor_property("sounds", existing)
    if not assets.save_loaded_asset(bank, only_if_is_dirty=False):
        raise RuntimeError(f"Could not save {bank_path}")
    unreal.log(f"{bank_path} ready. Assign Audio Bank on the altar's Manifestation component.")


def main(args):
    if len(args) == 2 and args[0] == "--check":
        print(f"{len(validate(args[1]))} mono 48 kHz PCM16 ritual clips verified.")
    elif len(args) == 1:
        import_bank(validate(args[0]))
    else:
        raise ValueError("Expected [--check] <WAV directory>")


if __name__ == "__main__":
    main(sys.argv[1:])
