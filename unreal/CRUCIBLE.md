# Le Creuset astral côté Unreal

La [prévisualisation C++17](Source/Abyssarium/InvocationAstralRules.h) calcule la précision de la couronne, les traits liés au geste et la dépense prévue pour le Dragon des failles `REP-110`. Elle fonctionne sans le moteur. La [bibliothèque Blueprint](Source/Abyssarium/InvocationAstralLibrary.h) relie ces calculs à l’inventaire existant. Sa compilation dans Unreal 5.6 reste à vérifier.

## Essayer la prévisualisation dans l’éditeur

Après la compilation du projet, exporter le catalogue et appeler `LoadCatalog` avant de remplir un composant `UInvocationInventory`. Dans un Blueprint, prévoir une réserve de liquide entamé par identifiant, initialisée à zéro.

1. Ajouter trois unités de `LIQ-001`, trois de `LIQ-002` et trois cristaux `MIN-002`. Chaque unité de liquide en stock représente une fiole fermée de 100 ml.
2. Appeler **Astral Crown** avec `bReverse` désactivé pour obtenir le tracé guidé. Pour un geste libre, envoyer 5 à 300 points entiers dans un carré de 0 à 1 000, origine en haut à gauche. Le moteur de calcul lit les échantillons fournis. Le widget doit échantillonner le trait avant de l’envoyer.
3. Relier le tableau à **Preview Astral Distillation**, avec l’inventaire, `LiquidId = LIQ-001`, `OpenMl = 0` et `DoseMl = 60`. Décomposer la structure obtenue.
4. Vérifier `bReady`, le score de 100, le grade 3, la stabilité de 100 %, la taille de 100 %, les quatre ailes et la queue `spined`. La prévision indique un fond de 40 ml, deux fioles fermées et deux cristaux. L’inventaire réel doit toujours contenir ses neuf unités.
5. Avec `LIQ-002` et le tracé inverse, la palette devient `verdigris` et la queue `feathered`. Pour vérifier l’utilisation d’un fond, saisir `OpenMl = 40` et une dose de 40 ml. Le nombre de fioles fermées doit rester inchangé. À 41 ml, il diminue de un et le fond prévu passe à 99 ml.

`bReady` exige une couronne correcte, une dose de 20 à 100 ml et les ressources nécessaires. En cas de manque, `Error` indique la ressource à obtenir et les soldes prévus restent identiques aux entrées. Le grade et les traits restent consultables. Un score nul peut correspondre à un tracé valide sur les bords des cinq disques.

Les deux nœuds sont en lecture seule. La vérification du pack et des expéditions, la graine du génome v6, la personnalité, le débit atomique à la manifestation, la sauvegarde des fonds et le modèle 3D du dragon restent à porter dans Unreal. L’autel existant conserve ses trois archétypes.

## Reproduire les essais hors moteur

Depuis la racine du dépôt avec Python et g++ disponibles, lancer la commande suivante.

```sh
python -B unreal/Tests/test_astral_parity.py
```

Le test compile [AstralProbe.cpp](Tests/AstralProbe.cpp) dans un répertoire temporaire, puis compare ses réponses à [la recette Python](../prototype/astral.py) et à [World.distill](../prototype/world.py). Il couvre les 120 permutations, les deux sens, les seuils de précision, les répétitions, les limites du tracé et tous les couples dose et fond autorisés, avec et sans fiole de réserve.

Lors de la livraison web 0.10.0, les 16 581 cas ont donné les résultats attendus sous g++ 14.2. Les mêmes entrées sont passées sous AddressSanitizer et UndefinedBehaviorSanitizer. Le programme contrôle aussi les 14 401 valeurs de distance au carré entre 0 et 14 400 et quatre stocks invalides. Ces essais portent sur le calcul portable. Le parcours de l’éditeur ci-dessus reste à effectuer.
