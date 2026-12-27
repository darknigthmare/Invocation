# Les Marées de verre · Aperçu Unreal

L’action jouable `tide_cast` est celle du client web. Le futur nœud Blueprint `PreviewTide` prédit la forme, les traits de la raie et les reliquats des deux fioles. La règle C++17 fonctionne hors moteur. La compilation du nœud sous Unreal Engine 5.6 et l’intégration graphique restent à vérifier.

## Préparer le nœud

La [bibliothèque](Source/Abyssarium/InvocationTideLibrary.h) lit en une fois le stock des deux liquides et de l’obsidienne. Elle laisse l’inventaire intact.

1. Relier un `UInvocationInventory` contenant les flacons fermés d’ichor `LIQ-001`, d’ectoplasme `LIQ-002` et les obsidiennes `MIN-001`.
2. Relier les deux fonds de fiole à `OpenIchorMl` et `OpenEctoplasmMl`. Chacun vaut de 0 à 99 ml et doit rester commun au [Creuset](CRUCIBLE.md).
3. Régler `IchorMl` entre 20 et 80. L’ectoplasme complète les 100 ml. Régler `Turns` de 0 à 8. Quatre tours évitent toute contamination à la première immersion.
4. Fournir dans `Path` un trait de 7 à 256 couples entiers du carré de 0 à 1 000, axe Y vers le bas. Le geste se termine près de son origine. La règle normalise le tracé, mesure sa longueur et son aire signée, puis examine le nombre de tours autour de sondes. L’anneau et le huit acceptent les deux sens.
5. Lire `bReady` avant d’afficher les soldes. En cas de manque, `Error` indique le motif du refus, les soldes restent inchangés et les traits prévus restent disponibles si le geste était valide.

## Essais à reproduire

Avec une fiole fermée de chaque liquide, deux obsidiennes et les deux fonds vides, tracer l’anneau guidé de [tide_trace.py](../prototype/tide_trace.py). Un mélange de 50 ml de chaque liquide après quatre tours doit donner `ring`, `violet`, deux yeux, une queue `long`, une taille et une stabilité de 100 %. Il resterait 50 ml dans chaque fiole, aucun flacon fermé et une obsidienne.

Simuler ensuite ces soldes comme entrées. Avec un huit, 51 ml d’ichor et un seul tour, l’aperçu signale un manque de liquide. Avec 50 ml, l’opération devient possible. La raie aurait quatre yeux, une queue `spined`, une taille de 125 %, une stabilité de 70 % et apporterait 30 points de contamination à la première immersion. Les deux reliquats et la dernière obsidienne seraient consommés.

## Vérification hors moteur

Depuis la racine du dépôt avec Python et g++ disponibles, lancer `python -B unreal/Tests/test_tide_parity.py`. Le test compile la [règle C++17](Source/Abyssarium/InvocationTideRules.h) puis compare chaque réponse au calcul Python. La campagne de la version 0.12.0 a vérifié 13 165 cas.

| Cas | Nombre |
| --- | ---: |
| 61 doses × 9 nombres de tours × 2 signes | 1 098 |
| Tous les couples de reliquats, avec des stocks variables | 10 000 |
| Tracés décalés, tournés, inversés et déformés | 2 048 |
| Limites des paramètres et gestes incomplets ou hors cadre | 19 |

La génération de la graine v7, la création du résident, la première immersion, la persistance et la prime restent gérées par la simulation Python. Aucun résultat de performance Unreal ni de compilation en éditeur ne découle de ces essais.

## Le Trèfle · 0.18.0

Trois boucles autour du même centre donnent le motif `trefoil`, quatre yeux et une taille de 150 %. L’anneau et le huit gardent la priorité pour respecter les parties existantes. La [campagne C++17](Tests/test_tide_parity.py) couvre désormais 14 098 aperçus dont les orientations, départs et sens de rotation du Trèfle. Le contrôle utilise g++ hors moteur. La nouvelle maquette et la fiole manipulable se jouent dans l’édition web.

## Gestes inclinés · 0.19.0

La lecture complémentaire des boucles partage ses seuils avec Python et JavaScript. Les 8 900 tracés synthétiques communs aux trois versions portent à 22 998 le nombre d’aperçus vérifiés hors moteur par `python3 unreal/Tests/test_tide_parity.py`. Un essai avec les périphériques d’entrée d’Unreal reste nécessaire.
