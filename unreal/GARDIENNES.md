# Ambre et Écume · de la cuve aux fichiers glTF

Les [gardiennes de la Chambre de nacre](../docs/systems/NACRE.md) partagent leurs surfaces et leurs phases entre le navigateur et l’export animé. La tête, les éventails, les filaments et les bordures proviennent de [la sculpture](../web/src/current-sculpt.js). La cornée mobile possède son propre pivot. Les formats réduits rééchantillonnent les courbes et les surfaces.

## Reproduire les quatre fichiers

Depuis la racine du dépôt, après installation des dépendances web, choisir un dossier de sortie distinct des sources.

```sh
node unreal/Tools/export_guardians.mjs /tmp/ambre
node unreal/Tools/export_guardians.mjs /tmp/ambre --mobile
NACRE_FRAMES=192 node --test web/test_guardians.js
NACRE_GLTF_STEP=1 node --test web/test_guardian_mesh.js
blender -b --factory-startup --python-exit-code 1 --python unreal/Tools/inspect_guardians.py -- /tmp/ambre
```

| Fichier | Octets | Sommets utilisés par pose |
| --- | ---: | ---: |
| Ambre.glb | 2 875 844 | 22 062 |
| Ecume.glb | 3 446 644 | 26 590 |
| Ambre-mobile.glb | 1 391 604 | 10 365 |
| Ecume-mobile.glb | 1 657 580 | 12 488 |

Une unité de sculpture vaut dix centimètres. Les fichiers glTF sont en mètres, axe Y vertical. À chaque primitive sont associés un jeu UV, la couleur des sommets et une normale lissée aux coutures. Quatre os pilotent la racine, le manteau et les deux yeux. Six cibles de déformation portent les composantes sinus et cosinus des trois ondes. Le poids au repos de chaque cible vaut 0,5.

**Veille** et **Appel** sont deux prises à 60 images par seconde, avec 481 et 121 clés. Utiliser un fondu entre les prises. Les extrémités de ces enregistrements ne coïncident pas exactement. Le navigateur calcule le mouvement en continu.

## Résultats et limites

Le validateur officiel glTF a relevé zéro erreur et zéro avertissement sur les quatre fichiers. Il signale les cinq jeux de coordonnées UV disponibles pour les matériaux, sans image liée. Le contrôle des amplitudes et des phases a porté sur 6 531 raccords. Le contrôle du cadrage et de la rotation a échantillonné 12 818 112 positions du manteau et des ornements.

Après relecture des octets, le contrôle des deux prises entières compare 43 046 010 positions aux équations du navigateur. L’écart maximal par composante est inférieur à 0,000024 mm. Blender 4.3.2 importe les huit prises et compare dans les deux sens les positions de 72 poses. L’écart maximal mesuré est inférieur à 0,00008 mm.

Dans Unreal Engine 5.6, vérifier l’import squelettique, les cibles de déformation, les deux animations et les unités. Refaire les matériaux **Opale**, **Voile**, **Laiton** et **Cornée** avec la couleur de sommet. Le matériau du voile doit conserver ses deux faces et la transmission. Les matériaux glTF donnent une base PBR. La diffusion, les reflets de cornée et les déformations de normales des shaders web demandent un contrôle visuel dans le moteur. Ces vérifications dans Unreal restent ouvertes.
