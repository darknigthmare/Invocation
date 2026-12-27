# La Crypte des Échos

**Jouable dans l’édition web 0.5.0.** Le joueur s’interroge sur ce qui distingue un individu d’un autre. Si deux créatures ont la même apparence, les mêmes pouvoirs et le même tempérament, reconnaîtra-t-il celle qu’il a élevée ?

## L’empreinte

La galerie est accessible par le plan ou le raccourci **8**. Entre deux bassins, les gardiens encadrent trois anneaux concentriques. Le repère de lecture est au sommet. Le joueur peut tourner autour de la projection et la photographier. **E** replace la caméra devant l’autel pour examiner le reliquaire.

Le reliquaire retient une seule empreinte à la fois. Il faut un résident dans une cellule compatible et alimentée, avec son pack actif. Un spécimen en fuite ou en attente de transfert est indisponible. Un écho ne peut pas donner un nouvel écho. Une fois la restauration réussie, l’original reste disponible pour les soins et les autres activités, mais son empreinte est épuisée.

| Geste du joueur | Ce qui change | Ce qui est préservé |
| --- | --- | --- |
| Choisir un résident | Les trois anneaux partent sur la Lune. La cible dépend de la graine du génome. | Résident, inventaire et crédits |
| Tourner un anneau | Le symbole suivant ou précédent se place sous le repère. Une coche signale une correspondance. | Les deux autres anneaux |
| Quitter la pièce | La projection disparaît de la vue. La simulation de la demeure continue. | Empreinte et positions des trois anneaux |
| Délier le sceau | Le reliquaire redevient libre. | Original et ingrédients, même après un alignement complet |
| Restaurer l’écho | Une obsidienne spectrale et une essence ectoplasmique sont prélevées. Le nouvel individu apparaît au cercle. | Identité, habitat et état de l’original |

Les six marques sont la Lune, le Soleil, l’Étoile, l’Œil, la Flamme et l’Onde. L’empreinte demande trois marques distinctes parmi les cinq dernières, soit 60 configurations. Les cibles sont conservées dans la partie. Une coupure, un changement de pack ou un manque d’ingrédients peut empêcher la validation. Le joueur peut rétablir les conditions requises et reprendre son alignement.

## Identité et lignées

La restauration reprend le génome, le tempérament et l’anatomie **au moment de la validation**. Une mutation de l’original avant la validation peut donc modifier l’apparence de l’écho sans déplacer les symboles demandés. Après la restauration, les deux individus évoluent séparément. L’écho débute sans nom, note, souvenir, récolte ni historique de mutation. Son liseré turquoise est un indice visuel, sans effet sur le génome.

Le champ `echo_of` conserve l’identifiant de la source. Seule l’hybridation renseigne la filiation génétique dans `parents`. Le grimoire présente ces liens séparément. Les générations restent accessibles indépendamment du journal limité à cent créations. Les branches d’un pack désactivé sont masquées jusqu’à sa réactivation.

## Essai à reproduire

1. Créer un diablotin INF-3 avec une obsidienne spectrale et la graine 42. Le transférer dans l’enclos physique, le nommer et le nourrir.
2. Choisir son empreinte. Pour cette préparation, régler l’anneau intérieur sur l’Onde, le médian sur le Soleil et l’extérieur sur l’Étoile. Sauvegarder après le premier réglage, quitter et reprendre.
3. Déclencher la restauration. Dans le grimoire, ouvrir **Lignées** puis comparer les deux individus. Vérifier la similitude physique et la différence des identifiants. Le nom et le repas restent propres à l’original.
4. Si l’enclos est plein, bâtir une seconde cellule de bipède et transférer l’écho. Réclamer les 50 crédits du contrat **Résonance retrouvée**. Recharger et vérifier qu’aucune seconde prime n’est proposée.

## L’ambre des absents · 0.19.0

Dans **Crypte → Examiner**, choisir une source, puis **Graver une empreinte en ambre**. La gravure est gratuite et unique pour cette source. Elle retient le nombre de mutations à cet instant. Faire évoluer le résident dans sa cellule puis revenir. **Empreinte gravée** et **Actuelle** permettent de choisir l’anatomie à transmettre. En observation, la projection suit le choix. Délier le sceau efface les positions des anneaux et conserve la gravure.

Pour rendre sa liberté au résident, ouvrir **La voie du départ** et confirmer le départ définitif. La pièce doit être sous tension, sans faille. Le résident ne doit pas traverser le sas. L’habitat est libéré, l’original quitte la population active et son histoire reste consultable dans les lignées. Ni le temps ni les soins ne modifient ensuite cette fiche. L’ambre reste disponible même quand la cellule accueille un autre résident. Un pack désactivé masque son contenu jusqu’à sa réactivation.

Sélectionner **Au départ** ou la première empreinte, aligner les anneaux et payer l’offrande habituelle. Le nouveau spécimen a sa propre identité. Il commence sans les souvenirs, les annotations, les liens du salon ou les produits de l’original. Son origine reste lisible dans le grimoire. Une seule restauration est possible pour les deux apparences réunies.

Les [contrôles de conservation](../../prototype/test_reliquary.py) rejouent les deux choix après import portable. Le [parcours navigateur](../../web/amber_smoke.py) exporte une partie après le départ puis la reprend dans un autre profil.
