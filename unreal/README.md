# ABYSSARIUM — Unreal Engine foundation

Experimental C++ project targeting UE 5.6. Requires Unreal Engine and its supported C++ toolchain. Open Abyssarium.uproject and generate/build project files. Compilation has not yet been verified. No cooked maps, .uasset files or playable pawn are supplied. Three static GLB poses can be generated from the web game.

## Le banc de la Première garde · 0.17.0

Le [guide du banc de contrôle](CONTROLE.md) décrit la génération de trois poses GLB, leur import Interchange, les liaisons Niagara, le code HLSL des 42 éclats et les mesures de caméra et de phase. Onze tests ont réussi hors moteur. Le shader isolé a compilé en SPIR-V et 9 072 échantillons de ses calculs scalaires ont été vérifiés en C++. Le graphe Niagara, la compilation UE 5.6, les quatre tests d’éditeur et la comparaison de rendu restent à réaliser ou à valider.

## La lumière des verrières

La version 0.14.0 utilise [les huit techniques graphiques](../docs/systems/LIGHTING.md) dans l’édition Three.js. Le [niveau de référence Unreal](BLOCKOUT.md) comprend quatre pièces fermées, des cubes et des lumières ponctuelles. Les réglages du navigateur ne modifient pas ce niveau.

Pour la future comparaison sous UE 5.6, conserver une caméra et une exposition fixes. Prévoir des instances de maillage pour les motifs répétitifs, la couleur de base séparée des reflets, un matériau de type *Two Sided Foliage* pour les membranes fines et un système Niagara pour les projections. Une ouverture réelle devant le vitrail permettra de comparer les ombres, le brouillard volumétrique et les faisceaux avec la référence WebGL. Contrôler la conversion filmique du moteur sur les flammes et les vitraux. Ce parcours reste à produire et à valider dans l’éditeur.

## La Volière des songes

Le [guide du prisme](DREAM.md) explique le nœud Blueprint proposé pour prévoir la prochaine heure des trois chrysalides et leur chemin de lumière le plus court. Les 6 613 comparaisons C++17 avec Python ont réussi hors moteur. La compilation en éditeur et la scène Unreal restent à réaliser.

## Les Marées de verre

Le [guide du bassin](TIDE.md) présente le nœud Blueprint proposé pour reconnaître deux gestes et prévoir le mélange de la raie spectrale. Les 13 165 comparaisons du calcul C++17 avec Python ont réussi hors moteur. La compilation en éditeur et la mise en scène dans Unreal restent à réaliser.

## Sas des doubles

Le [guide du sas](MIRROR.md) décrit les deux nœuds Blueprint proposés pour prévoir une action et vérifier les réservations. Le calcul C++17 des indices, des refus et des étapes de traversée a réussi 10 084 comparaisons avec Python. Les essais en éditeur, le déplacement réel des acteurs et la sauvegarde restent à réaliser.

## Creuset astral

Le [guide du Creuset](CRUCIBLE.md) décrit les deux nœuds Blueprint proposés et les essais reproductibles du calcul C++17. La prévisualisation lit le stock, évalue le tracé et annonce les soldes. Les 16 581 comparaisons hors moteur ont réussi. L’intégration dans l’éditeur et la manifestation du dragon restent à vérifier ou à réaliser.

## Migration contract
Python remains the reference simulation until parity tests exist. Canonical catalogs remain in ../data. Preserve IDs, pack gates, versioned genomes and deterministic test vectors. Do not assume Python random and Unreal random produce identical results. Export a versioned portable seed algorithm before migrating generation.

## Planned modules
- Catalog subsystem: import and validate ingredients, creatures, abilities, recipes and pack manifest.
- Invocation subsystem: transactional stock consumption, deterministic genome generation.
- Habitat component: environmental indices, power, stress and containment.
- Creature actor: rig-specific skeletal mesh, animation and behavior.
- Economy subsystem: suppliers, stocks and construction.
- SaveGame: versioned snapshot and migration.
- First-person pawn and interaction component.
- UMG: inventory, bestiary, ritual interface and habitat controls.

## Vertical slice
Four rooms: storage, workshop, ritual chamber and habitat. Start with three original rigs and placeholder meshes. Implement purchase, summon, transfer, care, harvest and save before expanding the 358 archetypes.

## Acceptance
Editor and game targets compile; catalog counts match Python; pack locks enforced; transactions atomic; save round-trip; functional tests of complete loop. No claim of AAA visual readiness before assets and profiling.

## Les quatre temps du cercle · 0.16.0

Le [guide de la manifestation](MANIFESTATION.md) décrit le composant relié à l’autel après paiement, le maillage indépendant des collisions, le widget UMG natif, les paramètres Niagara et l’import facultatif de 32 sons. Il donne les commandes de compilation pour Windows et Linux ainsi que les critères des tests d’automatisation UE.

Les sept tests hors moteur ont réussi, dont 14 408 échantillons de l’horloge, 8 884 étapes de lecture et 720 classifications comparées à JavaScript. La compilation sous UE 5.6, les tests en éditeur et le rendu des assets restent à valider.
