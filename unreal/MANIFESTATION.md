# Les quatre temps du cercle dans Unreal Engine 5.6

Le [composant de présentation](Source/Abyssarium/InvocationManifestationComponent.cpp) est installé sur chaque `AInvocationAltar`. Une invocation doit d’abord créer le résident et consommer les ingrédients. L’autel appelle ensuite `BeginManifestation`, puis son événement Blueprint `InvocationCompleted`. Les échecs de paiement et de création ne déclenchent aucun effet. Une ressource graphique ou sonore absente ne change jamais le paiement.

La passerelle contient les sources C++ de l’horloge, de la lumière, des commandes Niagara, de la lecture audio et du HUD UMG. Aucun fichier `.uasset`, système Niagara final ni niveau jouable n’est inclus. La compilation et le rendu dans UE 5.6 restent à confirmer. Le [banc de contrôle](CONTROLE.md) ajoute les poses de la Première garde, un contrôle des liaisons Niagara et un relevé de douze mesures.

## Compiler les deux cibles

Utiliser une installation **Unreal Engine 5.6** et sa chaîne de compilation C++ pour la plateforme. Installer les composants C++ de Visual Studio 2022 sous Windows ou la chaîne Linux indiquée pour cette version du moteur. Lancer les commandes depuis la racine du dépôt. Remplacer le chemin du moteur par le chemin local. La commande d’export crée le catalogue de test dans `unreal/Content/Data/catalog.json`.

### Windows, PowerShell

```powershell
$UE = 'C:\Program Files\Epic Games\UE_5.6'
$Project = (Resolve-Path .\unreal\Abyssarium.uproject).Path
python -B tools/export_unreal_catalog.py
& "$UE\Engine\Build\BatchFiles\Build.bat" AbyssariumEditor Win64 Development "-Project=$Project" -WaitMutex -NoUnity
if ($LASTEXITCODE) { throw 'Échec de la cible éditeur' }
& "$UE\Engine\Build\BatchFiles\Build.bat" Abyssarium Win64 Development "-Project=$Project" -WaitMutex
if ($LASTEXITCODE) { throw 'Échec de la cible jeu' }
& "$UE\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" $Project -unattended -nop4 -NullRHI -NoSound '-ExecCmds=Automation RunTests Abyssarium.Manifestation' '-TestExit=Automation Test Queue Empty' "-ReportExportPath=$PWD\unreal\Saved\Manifestation" -stdout
```

### Linux, Bash

```bash
set -e
UE=/opt/UnrealEngine-5.6
project="$PWD/unreal/Abyssarium.uproject"
python3 -B tools/export_unreal_catalog.py
"$UE/Engine/Build/BatchFiles/Linux/Build.sh" AbyssariumEditor Linux Development "-Project=$project" -WaitMutex -NoUnity
"$UE/Engine/Build/BatchFiles/Linux/Build.sh" Abyssarium Linux Development "-Project=$project" -WaitMutex
"$UE/Engine/Binaries/Linux/UnrealEditor" "$project" -unattended -nop4 -NullRHI -NoSound \
  -ExecCmds="Automation RunTests Abyssarium.Manifestation" -TestExit="Automation Test Queue Empty" \
  -ReportExportPath="$PWD/unreal/Saved/Manifestation" -stdout
```

Ouvrir le rapport dans `unreal/Saved/Manifestation` et le journal dans `unreal/Saved/Logs`. Confirmer la découverte et le succès des [trois tests d’automatisation](Source/Abyssarium/Tests/InvocationManifestationTests.cpp). **Defaults** contrôle les huit signatures, les légendes, les instants limites et la recherche d’un son. **Transfer** crée un monde temporaire, essaie une cellule hors tension puis alimentée et vérifie l’échelle restaurée, la graine et les annulations successives. **Watch** refuse une banque vide, vérifie les indices d’espèce puis utilise un cube du moteur pour contrôler le banc et le remplacement du maillage enfant. Après import et création du graphe, exécuter séparément **Abyssarium.Content.Watch** selon [la procédure du banc](CONTROLE.md). Vérifier séparément la transaction, les particules, l’affichage et les haut-parleurs en jeu.

## Utiliser le composant

1. Créer le [niveau de référence](BLOCKOUT.md). Poser un autel et un habitat alimenté de type Biped. Laisser libre l’emplacement situé 200 cm devant l’autel et 80 cm plus haut.
2. Dans le Blueprint du niveau, au démarrage, obtenir le sous-système `InvocationCatalogSubsystem`, appeler `LoadCatalog` et afficher l’erreur en cas de refus. Ajouter deux unités de `MIN-001` dans **Inventory** de l’autel. Vérifier le retour de `Add`.
3. Lier une touche à `Invoke` avec `INF-3`, les trois chaînes `origin`, `form`, `stability`, une table de coût contenant une unité de `MIN-001` et la graine 42. Sur réussite, il reste une unité et un seul nouvel acteur. L’événement de fin de transaction arrive au début de la présentation.
4. Appeler `Admit` sur l’habitat avec ce résident pendant l’apparition. Le transfert accepté rétablit immédiatement le maillage. Le refus laisse la présentation continuer. Pour ouvrir un menu, changer de pièce ou charger une partie, appeler `CancelManifestation` sur le composant. Une restauration doit initialiser le résident directement. Le projet expérimental n’a pas encore de système SaveGame complet.

Les trois archétypes autorisés à l’autel restent `INF-3`, `INF-4` et `SPE-1`. Les huit signatures classent uniquement les effets. Pour une autre naissance déjà validée, passer un maillage enfant mobile sans collision et le résultat de `ManifestationSignature` à `PlayManifestation`. Une origine d’écho force la signature spectrale. Une signature inconnue passée directement au composant est refusée.

## Importer les 32 sons facultatifs

Extraire le dossier `WAV` du coffret audio séparé. Depuis la racine du dépôt, contrôler les en-têtes et la longueur des échantillons avant import.

```bash
python -B unreal/Tools/import_ritual_audio.py --check /chemin/vers/WAV
```

Dans l’éditeur compilé, activer **Python Editor Script Plugin**, redémarrer puis utiliser la console de commandes du journal de sortie. L’importeur est un outil d’éditeur facultatif. Les cibles C++ ne dépendent pas du plugin Python.

```text
py "D:/Invocation/unreal/Tools/import_ritual_audio.py" "D:/Coffret/WAV"
```

Le [script](Tools/import_ritual_audio.py) attend des fichiers mono PCM 16 bits à 48 kHz nommés `SW_Ritual_<signature>_<phase>.wav`. Les signatures sont `infernal`, `spectral`, `cosmic`, `organic`, `mechanical`, `kawaii`, `chibi`, `joke`. Les quatre suffixes sont `anticipation`, `apparition`, `stabilisation`, `residu`.

Le script crée les SoundWave manquants et la sonothèque `/Game/Abyssarium/Ritual/DA_RitualAudio`. Il conserve les imports précédents et les références déjà renseignées. En cas d’interruption, relancer après correction de l’erreur. Pour changer le contenu d’un WAV déjà importé, utiliser **Reimport**. Affecter la sonothèque à **Manifestation → Audio Bank** sur l’autel puis enregistrer le niveau. Un son renseigné explicitement dans **Styles → Cues** a priorité sur la sonothèque. Vérifier les 32 références dans l’éditeur. Garder les fichiers générés hors de Git standard tant que LFS n’est pas défini.

Une seule voix est jouée à la fois par autel. Les changements de phase arrêtent le son précédent. **Volume** vaut de 0 à 1. **Captions** affiche les légendes indépendamment du volume. Les options de la version Web ne sont pas importées.

## Raccorder Niagara et UMG

Pour tester directement les 42 éclats des trois résidents de la garde, utiliser le [maillage local](CONTROLE.md#jouer-les-éclats-locaux-avant-niagara) et laisser les systèmes de particules vides.

Dans **Manifestation → Styles**, affecter un système Niagara par signature. Pour la Première garde, le système partagé de **Model Bank** est prioritaire. Pour un premier essai, créer un système avec un émetteur de sprites, une durée de 3,6 s et un seul cycle. Lier les paramètres utilisateur ci-dessous dans les modules de mise à jour. Les premières valeurs sont transmises avant l’activation. Les particules restent indépendantes de l’échelle du corps.

| Paramètre | Type Niagara | Utilisation |
| --- | --- | --- |
| `User.Species` | Int32 | Spécifique au système de la banque de modèles, 1 pour INF-3, 2 pour INF-4, 3 pour SPE-1 |
| `User.Phase` | Int32 | Sélection de l’étape 0 à 3 |
| `User.PhaseProgress` | Float | Courbe locale dans l’étape |
| `User.RitualAge` | Float | Progression totale de 0 à 1 |
| `User.VisualScale` | Float | Rayon du motif par rapport au maillage final |
| `User.LightFactor` | Float | Intensité relative déjà atténuée de la lampe |
| `User.FlashGain` | Float | Multiplicateur des éclats propres à Niagara, 1 ou 0,26 |
| `User.Tint` | Linear Color | Couleur de la signature |

Le HUD natif est transparent aux entrées. Pour le personnaliser, créer un Widget Blueprint enfant de `InvocationManifestationWidget`, dessiner son interface et implémenter `PhaseChanged`. Le repère lisible, la légende et la signature arrivent une fois pour chaque phase effectivement affichée. Pour une jauge continue, lire **Current Frame** sur le composant. Affecter le widget à **Widget Class**. La valeur de phase −1 indique le repos.

## Recette de validation

- Vérifier les phases à 0, 0,55, 1,45 et 2,40 s, puis le repos à 3,60 s. Une image tardive doit jouer seulement le son de la phase atteinte. Vérifier le corps avec **Show Collision** et le maillage enfant **Visual**.
- Tester **Motion** désactivé avant l’appel. Le résident paraît à taille réelle, sans lumière de manifestation ni système Niagara. Le texte et les sons restent disponibles. Avec **Soft Flashes**, le facteur de la lampe atteint au plus 0,15 et les éclats Niagara doivent respecter le gain 0,26 dans le graphe.
- Essayer une zone de création bloquée puis un stock nul. Aucune nouvelle présentation ni dépense ne doit avoir lieu. Rejouer dix fois en libérant l’emplacement et en prévoyant le stock nécessaire. Vérifier les compteurs Niagara et audio, la suppression du widget et le retour à l’échelle initiale après chaque annulation.
- Tester la désactivation de l’application, le retrait du composant et la destruction d’un résident pendant chaque phase. Le nettoyage doit pouvoir être appelé deux fois. Vérifier aussi qu’un ancien résident transféré ne coupe pas la présentation du suivant.

## Contrôles hors moteur

Depuis la racine, `python -B -m unittest discover -s unreal/Tests -v` nécessite g++, Node.js et Python. Pour la livraison 0.16.0, les sept tests ont réussi. Les [14 408 échantillons](Tests/test_ritual_parity.py) de l’enveloppe et les [8 884 étapes de lecture](Tests/test_ritual_playback.py) concordent avec JavaScript à 10⁻¹² près. Les événements de phase et d’arrêt concordent exactement. Les 720 classifications couvrent les 358 profils du catalogue et deux cas inconnus, avec et sans écho.

Le contrôle du coffret a accepté 32 fichiers. Trois essais complémentaires ont refusé un fichier manquant, des données tronquées et une fréquence de 44,1 kHz. Ces essais hors moteur ne valident ni l’import des SoundWave, ni UnrealHeaderTool, ni la compilation des cibles, ni les performances du niveau.
