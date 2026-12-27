"""Launch or package the static WebAssembly edition on loopback with Python 3."""
import argparse
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
SITE = HERE / "dist"


class StaticGame(SimpleHTTPRequestHandler):
    # Windows registry MIME overrides can prevent worker startup.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm", ".js": "text/javascript", ".css": "text/css",
        ".woff2": "font/woff2", ".json": "application/json",
    }

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def package(path):
    files = sorted(item for item in SITE.rglob("*") if item.is_file())
    if not files or any(
        item.is_symlink() or not item.resolve().is_relative_to(SITE)
        or any(part.startswith(".") or part.endswith(".key") for part in item.relative_to(SITE).parts)
        for item in files
    ):
        raise SystemExit("Vérifiez les fichiers de la compilation autonome.")
    if path.resolve().is_relative_to(SITE):
        raise SystemExit("Choisissez une destination extérieure au site.")
    folder = Path("Abyssarium")
    with ZipFile(path, "x", compression=ZIP_DEFLATED) as out:
        for item in files:
            out.write(item, (folder / item.relative_to(HERE)).as_posix())
        out.write(__file__, "Abyssarium/standalone.py")
        out.writestr("Abyssarium/Jouer.cmd", (
            '@echo off\r\ncd /d "%~dp0"\r\n'
            'where py >nul 2>nul\r\n'
            'if errorlevel 1 (python -B standalone.py --open) else (py -3 -B standalone.py --open)\r\n'
            'if errorlevel 1 pause\r\n'
        ))
        out.writestr("Abyssarium/LIRE-MOI.txt", """ABYSSARIUM — Édition autonome hors ligne
Décompressez l’archive. Prévoyez Python 3.12 et un navigateur WebGL 2 récent.
Windows — Double-cliquez sur Jouer.cmd.
macOS ou Linux — Dans ce dossier, lancez python3 -B standalone.py --open
Gardez le terminal ouvert. Pour arrêter le jeu, utilisez Ctrl+C.

L’adresse locale est http://127.0.0.1:4173/
Conservez le même profil, le même hôte et le même port pour retrouver vos parties.
Python sert les fichiers statiques. La simulation tourne dans le navigateur.
Le jeu fonctionne sans compte et sans connexion après téléchargement.

Les eaux du Trèfle. Ouvrez les Marées de verre avec F. Versez l’ichor, tracez trois boucles dans le même sens autour du centre ou choisissez le modèle 3. Une raie à quatre yeux révèle le cinquième feuillet. Avec U → Aménager → Verrière, ajoutez un accès aux Marées. Dans la Volière (Maj + N), observez la lune à la surface du bassin. Les options graphiques permettent de régler séparément les reflets plans, l’occlusion ambiante et le halo lumineux.

La relève des Veilleurs

  Première garde → Personnaliser une relève. Avec U, rejoignez Myr.
  Lancez sa ronde et activez Éclat. Avancez d’une heure pour deux
  failles, de deux heures pour trois. Revenez à la galerie, terminez
  les sceaux et réclamez la prime. Ma garde indique vos objectifs.

Au casque, comparez le son des pas dans le sanctuaire et la crypte.
Dans Paramètres, changez la taille du texte et le contraste. La rubrique
Souris, clavier et manette règle aussi la course par maintien ou bascule.
Les réglages restent sur cet appareil. Les raccourcis indiqués ci-dessous
sont ceux d’origine. Pour relever les temps d’image, activez la mesure,
jouez, puis ouvrez Pause → Paramètres → Exporter le relevé JSON.

Pour reprendre une partie exportée depuis le site, ouvrez Importer une partie
ou Charger une partie, puis Ouvrir un fichier de partie. Choisissez votre
fichier JSON autonome, vérifiez l’aperçu et sélectionnez un emplacement vide.
Confirmez l’import puis chargez la copie. Ne partagez pas vos notes privées.
Les fichiers issus du serveur de simulation Python ne sont pas compatibles.

Dans Paramètres, choisissez la qualité Haute et activez Éclairage cinématique,
Ombres portées et Diffusion et rayons. Regardez la rosace du sanctuaire,
puis les ombres des arches de la serre. F8 prend une photo sans interface.
Si le jeu ralentit, essayez Performance. Les préférences sont conservées.

Avec Maj + N, rejoignez la Volière des songes. Tissez Lune, Soleil et
Étoile de gauche à droite. Tournez le prisme avec les flèches. Le nid I
doit recevoir Lune, Lune, Étoile puis Soleil. Avancez de 1 h à chaque
étape. Faites éclore les papillons, puis choisissez Ballet.

Avec F hors du salon, rejoignez les Marées de verre. Réglez 30 ml
d’ichor, faites quatre tours de roue et dessinez un anneau. E valide,
1 et 2 fournissent des modèles. Installez la raie dans un bassin puis
essayez 70 ml et un huit. Le livre ouvre l’atlas et les recettes.

Avec X, entrez dans le Sas des doubles. Choisissez votre résident et
sa destination. Comparez les signes avec Q et les battements avec E.
Identifiez le vrai résident avec les flèches gauche et droite, puis
appuyez sur E à chaque étape du transfert. Le livre ouvre le registre.

Avec Y, ouvrez le Creuset astral. Glissez la fiole vers le bas puis
relâchez pour arrêter le versement. Ajustez à 60 ml et reliez les étoiles
ou choisissez un sens guidé. Invoquez votre dragon, recevez 65 crédits
et bâtissez une volière. Avec F8, conservez sa photo sans interface.

Dans la première garde ou avec une créature déjà transférée, appuyez
sur O pour ouvrir le Salon des murmures. Glissez un talisman vers le
résident ou utilisez 1 (lune), 2 (plume), 3 (soleil). Trois accords
débloquent le rappel au cercle en cas de fuite. Avec D, jouez à deux.
J1 choisit le talisman. J2 choisit le besoin avec les flèches gauche
(calme), bas (repos), droite (jeu). F cadre le portrait et F8 le conserve.

Choisissez La demeure puis Aile de verre ou appuyez sur U dans la demeure.
E guide la culture de l’orchidée. Déplacez le vivarium sur C3 avant votre
première récolte pour obtenir trois obsidiennes. Cliquez sur Myr pour lui
confier une ronde. Elle peut isoler les failles de la galerie à distance.

La première garde ouvre une nouvelle partie avec trois résidents.
Appuyez sur E pour examiner la cellule II et isolez la faille avant 21 h.
Reproduisez les trois signes, nourrissez un résident et encaissez la prime
avec C. Choisissez Continuer puis 0 pour retrouver votre propre galerie.

Dans la demeure, appuyez sur 9 puis E pour commander, V pour peser,
F2 pour sauvegarder ou exporter une partie, et H pour consulter l’aide.
""")


def main():
    parser = argparse.ArgumentParser(description="Édition autonome d’Abyssarium")
    parser.add_argument("--archive", type=Path, help="Créer une nouvelle archive ZIP")
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--open", action="store_true", help="Ouvrir le navigateur")
    args = parser.parse_args()
    if not all((SITE / name).is_file() for name in ("index.html", "engine/game.json", "engine/pyodide.asm.wasm")):
        sys.exit("Site incomplet. Décompressez le jeu ou lancez npm run build:static depuis web.")
    if args.archive:
        package(args.archive)
        return
    if not 1 <= args.port <= 65535:
        parser.error("Numéro de port invalide.")
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(StaticGame, directory=SITE))
    except OSError:
        sys.exit(f"Port {args.port} indisponible. Fermez l’ancien lanceur ou choisissez un autre port.")
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Abyssarium · {url} · Ctrl+C pour arrêter", flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
