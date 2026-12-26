# Le Sas des doubles côté Unreal

Le [calcul C++17](Source/Abyssarium/InvocationMirrorRules.h) prédit une action à partir de la graine du génome, du dossier et de l’état de la destination. La [bibliothèque Blueprint](Source/Abyssarium/InvocationMirrorLibrary.h) propose deux nœuds en lecture seule. La compilation dans Unreal 5.6 et l’essai en éditeur restent à faire.

## Scénario de vérification dans l’éditeur

Après compilation, placer un `AInvocationCreature` et un `AInvocationHabitat`. Régler les deux morphologies sur `Floating`, alimenter la chambre et laisser son emplacement libre. Créer une variable de type `FInvocationMirrorDossier` initialisée à sa valeur par défaut.

1. Appeler **Preview Mirror** avec `Before` relié à cette variable, `Action = Open`, les deux acteurs, `bPackEnabled` activé et `bExploring` désactivé. Saisir la chaîne décimale `12585670234224703265` pour `SeedDecimal`. C’est le génome du fantôme de la première garde. Le champ `GenomeSeed` de l’acteur actuel est limité à 32 bits. Le calcul demande les 64 bits complets, distincts de la graine de rituel 42.
2. Capturer la prévisualisation dans une variable avant de modifier le dossier. Pour chaque commande acceptée (`bAccepted`), conserver `After` pour la suivante. En cas de refus, lire `Error` et garder le dossier initial. Seule l’ouverture fixe les acteurs et la graine. Les appels suivants relisent le courant, la compatibilité et l’occupation de la chambre réservée. Actualiser les indicateurs du pack et de l’expédition à chaque appel.
3. En phase `Scan`, la référence attendue est le symbole 0 et quatre battements. Une valeur de −1 signale un indice masqué. `Prism` donne les symboles 3 à gauche et 0 à droite. `Pulse` donne deux battements à gauche et quatre à droite. Avec `ChooseLeft`, vérifier `bMissed`, une erreur au compteur et les deux mesures effacées. Reprendre les mesures puis sélectionner `ChooseRight` pour atteindre `Clear`.
4. Appeler `Advance` deux fois. À l’étape 2 de `Crossing`, couper le courant et vérifier le refus de l’avance suivante. Le dossier garde son étape. Réactiver le courant pour atteindre l’étape 3. La quatrième avance donne `bComplete`, `ReportSide = 1` et un dossier libre. Conserver les acteurs et les erreurs du dossier précédent pour traiter ce résultat.
5. Recommencer en désactivant le pack après ouverture. `Cancel` libère la réservation même sans courant ou pack. En expédition, toute commande attend le retour.

**Mirror Blocks Transfer** indique si un transfert ordinaire vise le sujet ou la chambre réservés. La vérification vaut aussi pendant une panne. Une inspection dans la chambre propre du résident est autorisée.

Pour le jeu final, la couche de simulation devra consulter cette réservation avant chaque transfert, vérifier les contraintes physiques de la chambre, déplacer le résident et enregistrer son premier rapport dans une même transaction. Le code actuel laisse les acteurs, les crédits et les sauvegardes intacts. Il ne modifie pas les règles d’attachement et de brèche de `AInvocationHabitat::Admit`. La scène, le double animé et la persistance du dossier restent à réaliser dans Unreal.

## Reproduire les essais hors moteur

Depuis la racine du dépôt sous Linux, avec Python et g++ disponibles, lancer les commandes suivantes.

```sh
python -B unreal/Tests/test_mirror_parity.py
SANITIZE=1 python -B unreal/Tests/test_mirror_parity.py
```

Le [test](Tests/test_mirror_parity.py) compile [MirrorProbe.cpp](Tests/MirrorProbe.cpp) dans un répertoire temporaire puis compare ses réponses à [World](../prototype/world.py) et aux [indices Python](../prototype/mirror.py). Les 10 084 comparaisons ont réussi sous g++ 14.2 puis avec AddressSanitizer et UndefinedBehaviorSanitizer. Elles couvrent les 144 combinaisons d’indices, de grandes graines jusqu’à 2⁶⁴ − 1, neuf états de dossier, sept commandes et les interruptions. Chaque réponse contrôle aussi quatre combinaisons de sujet et de chambre pour le transfert ordinaire. Le programme vérifie séparément le rejet de neuf graines mal formées et de sept dossiers incohérents.
