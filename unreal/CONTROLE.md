# Première garde · banc de contrôle UE 5.6

Le banc permet de présenter les trois résidents sans consommer d’ingrédient. Les poses viennent de la partie **Première garde**, avec les graines complètes du génome et l’anatomie produite par Python. La modélisation reste celle du jeu Three.js. Le banc n’importe ni sauvegarde ni logique de reproduction.

Les scripts de génération et de contrôle fonctionnent hors moteur. L’intégration C++, les tâches Interchange, le graphe Niagara et la comparaison dans l’éditeur attendent un poste équipé d’Unreal Engine 5.6. Aucun niveau, système Niagara compilé ou fichier `.uasset` n’est inclus.

## Générer et vérifier les maillages

Utiliser la version de Node du client Web, Python 3 et les dépendances du projet. Depuis la racine du dépôt sous Linux, choisir un répertoire de sortie indépendant du dépôt. Si le coffret est déjà extrait, passer directement au contrôle de son dossier `Models`.

```bash
npm ci --prefix web
python3 -B unreal/Tools/export_watch.py /tmp/Invocation/Models
python3 -B unreal/Tools/import_ritual_models.py --check /tmp/Invocation/Models
node unreal/Tools/compare_watch.mjs /tmp/Invocation/Models > /tmp/Invocation/Three.csv
```

L’[exporteur](Tools/export_watch.mjs) appelle `createCreature`, évalue les transformations des membres, le pli des ailes et les normales à l’instant initial. Les triangles des membres en miroir sont retournés. Chaque GLB est centré sur sa boîte englobante, en mètres, Y vers le haut et regard vers +Z. Le manifeste conserve les dimensions et le centre d’origine. Les teintes de sommet sont linéaires, limitées entre 0 et 1. La peau PBR et les éléments lumineux sans éclairage occupent deux sections. Les UV procédurales peuvent dépasser l’intervalle unitaire. Les sprites, l’ombre de contact et les effets transparents sont exclus.

| Résident | Fichier | `User.Species` | Signature |
| --- | --- | --- | --- |
| Diablotin | `SM_Ritual_INF_3.glb` | 1 | infernal |
| Cerbère | `SM_Ritual_INF_4.glb` | 2 | infernal |
| Fantôme | `SM_Ritual_SPE_1.glb` | 3 | spectral |

Le [contrôle Python](Tools/import_ritual_models.py) vérifie les identifiants, les empreintes SHA-256, la structure des sections, les indices, les nombres finis, les couleurs, la longueur des normales et les dimensions. Le [lecteur Three.js](Tools/compare_watch.mjs) recharge les GLB indépendamment et mesure leurs sommets dans les quatre phases.

Les poses statiques représentent ces trois spécimens. Un nouvel individu de même archétype conserve ce modèle, même si sa graine ou ses yeux diffèrent. Les matériaux procéduraux de la peau, la diffusion sous-cutanée et la lueur des sprites restent à adapter.

## Importer puis relier l’autel

1. Compiler selon [le guide du cercle](MANIFESTATION.md). Activer **Interchange Framework**, le traducteur glTF et **Python Editor Script Plugin** dans l’éditeur. Redémarrer. Les cibles C++ n’ont pas besoin du plugin Python.
2. Dans la console du journal de sortie, adapter les chemins puis exécuter la commande suivante.

```text
py "D:/Invocation/unreal/Tools/import_ritual_models.py" "D:/Coffret/Models"
```

3. Ouvrir `/Game/Abyssarium/Ritual/DA_RitualModels`. Vérifier les trois références de **Models**. Le script préserve les fichiers déjà importés sous les noms attendus et les liens préexistants. Si un GLB change, utiliser **Reimport**. Si Interchange crée un autre nom, contrôler les résultats dans le navigateur de contenu avant de relancer.
4. Dans chaque éditeur de maillage, vérifier le pivot central et les dimensions. Une unité glTF vaut 100 cm. Afficher les couleurs de sommets. Si la traduction du matériau les ignore, multiplier la base par **Vertex Color** sur la section de peau et utiliser **Vertex Color** vers **Emissive Color** avec éclairage **Unlit** sur la seconde section.
5. Assigner cette banque à **Manifestation → Model Bank** sur l’autel et sur le banc. La pose du banc est grandeur importée. À l’autel, une échelle uniforme adapte la hauteur au corps de collision antérieur. L’enfant visuel ignore l’étirement du parent. L’inventaire, la graine et le corps restent indépendants. En l’absence du maillage, la sphère d’origine reste disponible.
6. Renseigner **Audio Bank** selon [la procédure des 32 WAV](MANIFESTATION.md). Le graphe **Particles** de la banque a priorité pour les trois résidents. Sans graphe, la référence de la signature reste en vigueur. Pour un écho, appeler `PlayManifestation` avec la signature spectrale et laisser `Archetype` vide.

## Importer les trois squelettes et leurs mouvements

L’option `--animation` produit en plus des modèles statiques trois GLB articulés. La graine complète reste dans le manifeste. Le modèle utilise les 32 bits de poids faible, comme la galerie. Les poses fixes et animées partagent leur pivot, leurs couleurs de sommet et les deux sections de matière. L’exporteur fusionne les squelettes de chaque patte avec les membres rigides et intègre les échelles négatives au maillage. Les expressions signées qui peuvent tirer dans deux directions sont réparties sur deux déformations positives.

| Fichier | Triangles | Articulations | Déformations | Boucles |
| --- | ---: | ---: | ---: | ---: |
| `SK_Ritual_INF_3.glb` | 49 734 | 19 | 13 | 6 |
| `SK_Ritual_INF_4.glb` | 61 860 | 22 | 19 | 6 |
| `SK_Ritual_SPE_1.glb` | 34 160 | 11 | 2 | 6 |

Chaque prise dure 3,6 secondes à 30 Hz, avec 109 clés en comptant la pose de fermeture. Les 18 premières images raccordent la fin à la reprise. La clé suivante retrouve le mouvement procédural original.

```bash
python3 -B unreal/Tools/export_watch.py /tmp/Invocation/Models --animation
python3 -B unreal/Tools/import_ritual_models.py --check-animations /tmp/Invocation/Models
node unreal/Tools/compare_animation.mjs /tmp/Invocation/Models --dense
blender -b --factory-startup --threads 2 --python-exit-code 1 --python unreal/Tools/inspect_blender.py -- /tmp/Invocation/Models
```

Le dernier contrôle est facultatif. Le lancer dans une instance Blender séparée, en arrière-plan, car le script réinitialise la scène avant chaque import. Résultats hors moteur du 27 décembre 2026 avec les trois profils de la Première garde

- Le validateur glTF ne relève aucune erreur ni aucun avertissement dans les six fichiers.
- Three.js relit les squelettes, les poids et les courbes depuis les GLB. Sur 55 516 734 positions hors fondu, l’écart maximal aux poses du client est inférieur à 0,00071 mm. À la jonction des 18 boucles, il reste sous 0,000087 mm. Les mesures portent sur les sommets aux instants échantillonnés.
- Blender 4.3.2 importe les six actions de chaque squelette et de ses clés de forme. Sur 108 poses, 3 649 788 positions de référence sont comparées avec les sommets après déformation dans Blender. La distance au voisin le plus proche dans les deux sens reste inférieure à 0,00088 mm. Les sommets inutilisés ou dédoublés aux coutures ne sont pas requis.

Après l’import des poses fixes dans Unreal, activer les animations et les **Morph Targets** dans le pipeline Interchange. Lancer dans l’éditeur

```text
py "D:/Invocation/unreal/Tools/import_ritual_models.py" --import-animations "D:/Coffret/Models"
Automation RunTests Abyssarium.Content.Performances
```

Le script cherche un squelette et six `AnimSequence` par dossier `/Game/Abyssarium/Ritual/Motions/INF_3`, `INF_4` ou `SPE_1`. Il respecte les fichiers existants. Si Interchange ne distingue pas les six prises, vérifier les options d’import et leurs noms dans les dossiers. Relancer le script une fois que chaque nom contient un seul des termes **Veille**, **Repos**, **Appel**, **Accueil**, **Alerte**, **Jeu**. La banque n’est enregistrée qu’après vérification de toutes les références.

Dans un niveau de jeu, tester la veille après une naissance, le repos après un cycle et l’appel à moins de 25 d’énergie. À partir de 60 de stress, un résident qui dispose d’assez d’énergie passe en alerte. Le soin déclenche l’accueil puis rend la main au comportement courant. `Invite To Play` lance le jeu lorsque l’animal est disponible. La banque incomplète et le réglage de mouvement réduit conservent la pose statique. Le banc de mesures garde toujours les modèles fixes. Les contrôles précédents ne couvrent ni la compression d’import Unreal, ni les courbes après cuisson, ni le rendu dans PIE.


## Jouer les éclats locaux avant Niagara

Lors de l’import des poses, conserver **Procedural Mesh Component** activé. Créer ensuite la matière facultative depuis la console de l’éditeur

```text
py "D:/Invocation/unreal/Tools/bind_enamel.py"
Automation RunTests Abyssarium.Manifestation.Transfer
```

Le script crée `M_RitualEnamel` et renseigne **Enamel** sur la banque en respectant les associations existantes. La couleur de sommet fournit l’émail, `UV0.x` délimite les arêtes, `UV0.y` donne l’opacité et le paramètre **Accent** différencie les reflets. Sans cette matière, le moteur peut afficher sa matière neutre.

Pour chacun des trois résidents reconnus, la présentation utilise le graphe Niagara de la banque, puis celui de la signature si le premier est absent. Si aucune instance d’effet n’est disponible, le composant [de repli](Source/Abyssarium/InvocationSealComponent.cpp) anime les 42 pierres dans une seule section sans collision. Les 336 facettes reprennent la gravité, le rebond, le roulis, le décalage selon la caméra, l’impact et la disparition du client Web. Couper **Motion** empêche leur apparition. **Soft Flashes** réduit leur opacité à 26 %. Interrompre le rituel par un transfert accepté détruit la section.

Pour vérifier les positions et les attributs avant rastérisation, utiliser les deux commandes suivantes. La seconde requiert Playwright et Chromium.

```bash
python3 -B unreal/Tools/measure_facets.py
python3 -B unreal/Tools/measure_facets.py --webgl
```

Le contrôle WebGL2 capture les sorties du véritable programme de sommets par retour de transformation. Le 27 décembre 2026, sur SwiftShader, 216 images avec quatre points de vue alternés ont produit 217 728 positions. L’écart maximal face au C++ est inférieur à 0,000222 cm par axe et à 0,00000090 pour l’opacité. Les biseaux et les teintes de facette coïncident. Ce contrôle ne couvre pas la matière après compilation dans Unreal ni les couleurs affichées à l’écran.


## Programmer les 42 éclats Niagara

Créer un système avec un émetteur **GPU Compute Sim** en espace local. Définir les huit paramètres utilisateur du [contrat](MANIFESTATION.md). Fixer les bornes pour couvrir au minimum un rayon horizontal de 300 cm et une hauteur de 200 cm. Prévoir un cycle unique de 3,6 s et un seul **Spawn Burst Instantaneous** de 42 particules. Utiliser un rendu de maillage facetté et conserver une durée de vie de 3,6 s.

- Dans **Particle Spawn**, mémoriser **Execution Index** dans un entier `Particles.ChipIndex`. Le conserver pendant toute la vie de chaque éclat. Éviter la redistribution d’indices en mise à jour.
- Dans **Particle Update**, après la mise à jour de la durée de vie, ajouter un module Scratch Pad. Créer un nœud **Custom HLSL** et y copier [WatchShards.ush](Niagara/WatchShards.ush). Créer les entrées `ChipIndex` de type Int32, `RitualAge` et `Cue` de type Float. Relier l’index mémorisé, `User.RitualAge` et la somme `float(User.Phase) + User.PhaseProgress`.
- Créer sept sorties Float. Composer la position locale en cm avec `OutX`, `OutY`, `OutZ`. Soustraire à Z la hauteur de l’origine de l’effet au-dessus du sol du niveau. Le calcul part du plan local Z = 0. Régler la rotation avec `Tumble` et `Roll` en radians. Multiplier la taille de départ par `Crumble`, puis l’éclat par `(1 + 0.68 × Impact) × User.FlashGain`. Orienter les facettes radialement. Aucun intégrateur de force supplémentaire n’est nécessaire.
- Relier `User.Tint` à la teinte, `User.Species` au choix de forme, `User.VisualScale` au rayon du motif central et `User.LightFactor` à sa lueur. Le réglage **Motion** désactivé empêche la création du système. La géométrie des pierres et les matériaux de rendu restent à produire.

Enregistrer le système, le sélectionner sous **Particles**, enregistrer la banque et lancer **Check Bindings** sur le banc. Le contrôle recherche trois maillages distincts de volume non nul avec deux emplacements de matière au minimum, puis les huit paramètres avec leurs types. Il ne prouve ni le branchement des nœuds ni le rendu. Après import, relancer la commande d’automatisation du [guide](MANIFESTATION.md) avec `Automation RunTests Abyssarium.Content.Watch`. Ce test échoue si la banque ou ses liens manquent.

## Comparer les moteurs

Placer un acteur **Invocation Ritual Stage** dans un niveau vide. Garder la rotation nulle, l’échelle unitaire et la visée sur son origine. Placer l’ensemble assez haut pour dégager le sol. La caméra est située à 800 cm de la pose, au format 16/9 avec 40° verticaux, soit environ 65,81° horizontaux. Les dimensions attendues suivent les axes UE Y, Z, X. Corriger **Model Yaw** dans la banque si la conversion Interchange tourne les modèles. Contrôler le regard de face pour éviter une inversion de 180°.

- Régler **Archetype** puis **Review Seconds** et utiliser **Preview Pose** pour vérifier uniquement l’échelle. **Play Ritual** fonctionne en PIE. Cocher **Auto Play** si nécessaire. **Stop Ritual** rend la caméra au joueur. Observer les effets et l’audio avec le vrai moteur graphique et le son actifs.
- Hors PIE, cliquer sur **Export Measurements**. Vérifier la confirmation d’écriture et la date du fichier `unreal/Saved/RitualWatch.csv`. Le banc mesure les trois modèles à 0,18, 0,93, 1,91 et 2,82 s avec mouvement et éclats normaux, puis rétablit sa pose. Comparer ce fichier aux valeurs Three.js.

```bash
node unreal/Tools/compare_watch.mjs /tmp/Invocation/Models unreal/Saved/RitualWatch.csv
```

La commande vérifie l’ordre des douze lignes, le temps, la phase, les courbes, les dimensions et la distance à 1 mm près, l’angle horizontal à 0,0001° et le rapport d’image à 0,000001 près. Une comparaison numérique réussie ne valide pas les pixels, le cadrage effectif du joueur, la couleur, le son ou les performances. Pour la validation visuelle, capturer les deux moteurs avec la même exposition et les mêmes repères, puis examiner les silhouettes, éclats, ombres et sous-titres.

## Contrôles indépendants de l’éditeur

```bash
python3 -B -m unittest discover -s unreal/Tests -v
glslangValidator -V -D -S comp -e main unreal/Tests/ShardProbe.comp.hlsl -o /tmp/WatchShards.spv
```

La suite utilise Python, Node avec les dépendances du client et g++ C++17. Elle régénère les maillages deux fois, refuse plusieurs corruptions et éprouve le lecteur de mesures avec un fichier Three.js et une distance délibérément incorrecte. Les expressions scalaires du HLSL sont aussi exécutées comme C++ et comparées à 9 072 échantillons des trajectoires issues du tampon de lancement Web. La seconde commande compile un shader de calcul isolé vers SPIR-V. Aucune de ces opérations ne lance Niagara ou Unreal.

### Mesurer le shader en calcul Vulkan

Ce contrôle facultatif demande un pilote Vulkan, les outils de compilation glslang et les liaisons Python `vulkan` (essai avec la version 1.3.275.1). Depuis la racine du dépôt, après installation des dépendances Web et des liaisons dans un environnement virtuel, lancer par exemple

```bash
python3 -B unreal/Tools/vulkan_shards.py --device 0 --hz 60
```

La commande compile le même fichier HLSL en SPIR-V, envoie les âges et les phases de l’horloge du jeu au périphérique puis relit sept canaux et un témoin d’écriture par éclat. Elle échoue dès qu’un calcul manque, produit une valeur non finie ou dépasse 0,001 cm par axe, 0,00003 radian ou 0,00003 d’intensité. Le calcul de référence part des attributs de lancement du sceau WebGL.

Essai du 27 décembre 2026 avec SwiftShader sur processeur, à 1, 24, 30, 59, 60, 90, 120, 144 et 240 Hz. Sur 2 767 images et 116 214 échantillons, les écarts maximaux mesurés sont inférieurs à 0,000170 cm par axe, 0,00000681 radian et 0,00000298 d’intensité. Le sinus est désormais évalué après réduction de l’angle, y compris pour la rotation rapide des éclats. Le rapport indique le nom et le type de périphérique. Les contrôles Niagara en PIE et sur carte graphique restent à exécuter.
