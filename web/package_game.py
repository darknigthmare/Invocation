"""Package an offline-ready build, excluding local saves, keys and caches."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

WEB = Path(__file__).resolve().parent
ROOT = WEB.parent
DEPS = ["three", "lucide", "@fontsource-variable/cinzel",
        "@fontsource-variable/eb-garamond", "@fontsource-variable/manrope"]


def package(path):
    if not (WEB / "dist/index.html").is_file():
        raise SystemExit("Exécutez npm run build dans web avant de créer l’archive.")
    if (WEB / "dist/engine/game.json").exists():
        raise SystemExit("Compilation autonome détectée. Exécutez npm run build pour le serveur local.")
    with ZipFile(path, "w", compression=ZIP_DEFLATED) as archive:
        files = [WEB / "server.py", WEB / "README.md"]
        files.extend((WEB / "dist").rglob("*"))
        files.extend((ROOT / "data").rglob("*.csv"))
        files.extend((ROOT / "data").rglob("*.json"))
        files.extend(p for p in (ROOT / "prototype").glob("*.py") if not p.name.startswith("test_"))
        for file in sorted(files):
            if file.is_file() and not file.is_symlink() and file.resolve().is_relative_to(ROOT):
                archive.write(file, "Abyssarium/" + file.relative_to(ROOT).as_posix())
        for dep in DEPS:
            archive.write(WEB / "node_modules" / dep / "LICENSE",
                          "Abyssarium/licenses/" + dep.split("/")[-1] + ".txt")
        archive.write(WEB / "PLAY.txt", "Abyssarium/LIRE-MOI.txt")
        archive.writestr("Abyssarium/Jouer.cmd", (
            '@echo off\r\ncd /d "%~dp0"\r\n'
            'where py >nul 2>nul\r\n'
            'if errorlevel 1 (python -B web/server.py --open) else (py -3 -B web/server.py --open)\r\n'
            'if errorlevel 1 pause\r\n'
        ))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    package(parser.parse_args().archive)
