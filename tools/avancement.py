"""Recalculate the release checklist and detect drift from the game's QA matrix."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def worklist():
    """Track the bounded acceptance scenarios separately from the QA matrix."""
    plan = ROOT / "docs/CHANTIERS.md"
    content = plan.read_text(encoding="utf-8")
    objectives = re.findall(r"^\| ([GJ]\d{2}) \| [^|]+ \| ([^|]+) \| [^|]+ \|$", content, re.M)
    for target in re.findall(r"\]\(([^)]+)\)", content):
        if not (plan.parent / target).is_file():
            raise SystemExit("Fichier absent " + target)
    states = ("Terminé", "En cours", "À commencer")
    for group, total, title in (("G", 6, "Priorités techniques"), ("J", 20, "Scènes de réception")):
        rows = [(key, value) for key, value in objectives if key.startswith(group)]
        if [key for key, _ in rows] != [f"{group}{n:02}" for n in range(1, total + 1)]:
            raise SystemExit("Vérifier la liste des objectifs de " + title)
        if any(value not in states for _, value in rows):
            raise SystemExit("État non reconnu dans " + title)
        parts = []
        for state in states:
            count = sum(value == state for _, value in rows)
            rate = f"{100 * count / total:.2f}".rstrip("0").rstrip(".").replace(".", ",")
            parts.append(f"{state} {count}/{total} ({rate} %)")
        print(" · ".join([title, *parts]))


def main():
    report = ROOT / "docs/AVANCEMENT.md"
    content = report.read_text(encoding="utf-8")
    matrix = (ROOT / "docs/systems/QA_MATRIX.md").read_text(encoding="utf-8")
    expected = re.findall(r"^\| (QA-\d{3}) \|", matrix.partition("\n## ")[0], re.M)
    listed = re.findall(r"^- \[[ x]\] (QA-\d{3}) ", content, re.M)
    if listed != expected or not expected:
        raise SystemExit("Vérifier la liste des critères dans la matrice qualité.")
    for target in re.findall(r"\]\(([^)]+)\)", content):
        if not (report.parent / target).is_file():
            raise SystemExit("Fichier absent " + target)
    sections = 0
    for part in content.split("\n## ")[1:]:
        title, _, body = part.partition("\n")
        items = re.findall(r"^- \[([ x])\] ", body, re.M)
        if not items and " · " not in title:
            continue
        sections += 1
        label, _, written = title.rpartition(" · ")
        count = items.count("x")
        actual = f"{count}/{len(items)}"
        if not items or actual != written:
            raise SystemExit(f"Mettre à jour {title} ({actual})")
        rate = f"{100 * count / len(items):.2f}".rstrip("0").rstrip(".").replace(".", ",")
        print(f"{label} · {actual} · {rate} %")
    if not sections:
        raise SystemExit("Aucune section chiffrée.")
    worklist()


if __name__ == "__main__":
    main()
