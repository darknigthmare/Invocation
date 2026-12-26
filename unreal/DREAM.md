# La Volière des songes · Prévision du prisme dans Unreal

Le nœud Blueprint proposé `PreviewDream` calcule l’effet d’une heure et le plus court chemin pour les trois nids. Le [calcul C++17](Source/Abyssarium/InvocationDreamRules.h) a été testé hors moteur. La [bibliothèque Blueprint](Source/Abyssarium/InvocationDreamLibrary.h) reste à compiler et à essayer dans Unreal Engine 5.6. Pour jouer au rituel complet, consulter le [chapitre de la Volière](../docs/systems/DREAM.md).

## Entrées

Fournir à `Nests` trois structures `FInvocationDreamNest` dans l’ordre I, II, III. Leur indice dans le tableau commence à 0. Régler `Prism` entre 0 et 2. Sa valeur désigne le symbole projeté sur le premier nid.

| Champ | Valeurs admises |
| --- | --- |
| `Kind` | −1 pour un nid libre, 0 pour Lune, 1 pour Soleil, 2 pour Étoile |
| `Step` | 0 à 3 pour une chrysalide, toujours 0 pour un nid libre |
| `Prism` | 0 pour Lune, 1 pour Soleil, 2 pour Étoile |

## Lire la réponse

Vérifier `bValid` puis, en cas de refus, lire `Error`. Pour une entrée valide, les quatre premiers tableaux suivent l’ordre des nids.

- `Light` indique le symbole reçu à la position actuelle.
- `Required` indique le prochain symbole attendu. La valeur −1 désigne un nid libre ou une chrysalide prête à éclore.
- `StepAfterHour` indique la progression après une heure avec ce réglage. Le nœud laisse le temps et les nids inchangés.
- `Palettes` prédit la robe du papillon. Une chaîne vide désigne un nid libre.
- `ShortestSequence` donne les positions successives du prisme pour achever toutes les chrysalides. Chaque valeur occupe une heure entière. Une liste vide signifie que tous les nids sont libres ou prêts.

La recherche en largeur traite une fois au plus chacune des 64 combinaisons de progression possibles pour trois robes fixées. À durée égale, elle examine d’abord la position actuelle puis les deux suivantes dans le sens croissant. Le conseil repart de l’état courant. Si la première valeur diffère de `Prism`, modifier le réglage avant d’écouler l’heure conseillée.

## Essai à reproduire

Avec les nids `(0, 0)`, `(1, 0)`, `(2, 0)` et le prisme à 0, les lumières reçues et demandées valent toutes deux `[0, 1, 2]`. La première heure donnerait `[1, 1, 1]` et la suite optimale complète vaut `[0, 0, 2, 1]`. Renvoyer les trois étapes à 1 avec le même prisme. La deuxième heure doit donner `[1, 1, 2]`. Une chrysalide Étoile demande deux passages distincts sous la même lumière.

Depuis la racine du dépôt, exécuter `python -B unreal/Tests/test_dream_parity.py` avec g++ disponible. La version 0.13.0 a passé **6 613 comparaisons**. Pour chacun des trois nids, le test distingue un nid libre et douze états occupés. Les 13³ dispositions et les trois réglages donnent 6 591 prévisions, auxquelles s’ajoutent 22 cas invalides. Le [test Python](Tests/test_dream_parity.py) avance les nids avec la simulation et calcule les chemins minimaux par récursion. Les 6 591 itinéraires ont aussi été comparés aux conseils du [client web](../web/src/dream-rules.js).

La simulation Python reste responsable des coûts, de l’horloge, de l’éclosion, du génome v8, des sauvegardes et du contrat. Le nœud ne crée aucun acteur. Les maillages animés, l’éclairage et l’intégration jouable de cette scène sous Unreal restent à réaliser.
