# Le Comptoir des Brumes

**Jouable dans l’édition web 0.6.0.** Pendant la nuit, les cinq maisons marchandes acheminent leurs caisses par le vitrail du comptoir. La première lueur de la serrure indique qu’une caisse attend. Le joueur peut choisir de payer davantage au marché si son cercle est déjà prêt.

## Le choix du délai

Les achats immédiats et les commandes puisent dans le même stock marchand. Un prix à l’unité et un délai apparaissent sur la fiche du produit. Le bordereau affiche le total, l’économie et l’heure de la demeure avant tout engagement. Les noms des maisons et les teintes du contenu sont des repères visuels. Les mêmes règles économiques s’appliquent aux cinq fournisseurs.

| Niveau de l’ingrédient | Durée du trajet | Exemple de lot |
| --- | ---: | --- |
| I | 4 h | MIN-001 |
| II | 6 h | MIN-007 |
| III | 8 h | MIN-013 |
| IV et suivants | 10 h | MIN-019 |

Chaque unité commandée coûte les trois quarts du prix immédiat, arrondis au crédit supérieur. Le marchand réserve le lot et encaisse la somme dès la commande. Le montant et l’heure d’arrivée sont inscrits dans la partie. Le joueur peut suivre trois lots de produits différents en parallèle, chacun de une à dix unités selon le stock disponible.

## Un coffre, plusieurs lots

1. **En route.** La serrure prend une teinte ambrée. Une annulation avant l’arrivée restitue la totalité des crédits et du stock marchand. Le temps passe pendant l’exploration et les expéditions. Attendre fait avancer toutes les plantes, les pannes et les besoins des résidents.
2. **Livré.** Au cycle prévu, un événement apparaît dans le registre. Le plan signale le nombre de livraisons à traiter. Au comptoir, choisir un lot dans **Colis**. Ouvrir le coffre par un clic sur sa serrure, avec **E** ou depuis le panneau. Le lot reste disponible sans limite de temps.
3. **Ouvert.** Les dix cabochons du couvercle servent de compteur. Les fioles et cristaux évoquent la provenance du lot. Le contenu exact figure sur le bordereau. Quitter la pièce, fermer le jeu ou sélectionner un autre colis conserve cet état.
4. **Rangé.** Toucher le coffre une seconde fois transfère les quantités en réserve et libère la place. La première livraison donne accès à une prime unique de 30 crédits dans les contrats. Le registre conserve les événements récents, la progression du contrat est indépendante de sa limite de 64 entrées.

Le coffre présente le lot sélectionné. Les commandes sont identifiées individuellement. Les limites de capacité, le stock et le paiement sont contrôlés par la simulation. Les packs de créatures n’affectent aucun des 384 produits actuels. En expédition, les lots peuvent arriver et attendent le retour du joueur.

## La balance d’apothicaire

La balance s’ouvre depuis le rituel, une fiche de la réserve ou la touche **V**. Un poids de 10 g représente une unité de jeu pour tous les produits. Les cristaux de droite matérialisent les doses, y compris pour un liquide. Les objets des deux plateaux sont des représentations stylisées.

Le joueur place les poids de référence à gauche et mesure l’ingrédient à droite. Le fléau penche du côté le plus chargé. Le repère central passe de l’ambre au turquoise à l’équilibre. Un texte indique la masse à ajouter ou à retirer. Les boutons, le clavier et le clic direct sur les plateaux permettent de corriger les écarts. La réduction des mouvements place immédiatement le fléau dans sa position finale.

Une pesée suspendue est un brouillon. Une validation remplace la quantité du produit au cercle, dans la limite de dix unités par pesée. Les autres ingrédients restent en place. Si du stock est vendu ou consommé entre-temps, la reprise ajuste les quantités au disponible. L’annulation conserve le mélange précédent. Seule la manifestation consomme le mélange.

## Essai à reproduire

Commander deux obsidiennes spectrales avec 500 crédits et un stock initial de cinq unités. Vérifier le solde de 488 crédits. Attendre quatre heures puis ouvrir. Sauvegarder et recharger avant le rangement. Vérifier cinq unités avant rangement et sept après. Encaisser la prime pour atteindre 518 crédits. Fixer la dose à 30 g, puis invoquer le diablotin. Il reste quatre obsidiennes.

## La caisse de voyage · 0.18.0

1. Au comptoir, choisir un ingrédient, une quantité et un second produit sous **Commande groupée**. Le même nombre d’unités est demandé pour les deux lots. Le prix total et l’heure du dernier arrivage sont annoncés. Les deux places, les stocks et les crédits sont vérifiés avant le premier débit. Chaque lot conserve son fournisseur, son heure et sa possibilité d’annulation avant livraison.
2. Attendre les deux livraisons sans ouvrir les coffres. Sous **Colis**, choisir **Grouper et porter**. Tous les lots livrés et encore fermés voyagent dans la même caisse, de deux à trois produits. Les commandes séparées sont aussi compatibles. Le comptoir ne peut plus les ouvrir pendant le trajet. Pour renoncer, revenir au comptoir et choisir **Reposer les lots**.
3. Dans [l’aile de verre](WING.md), la caisse suit le pion. Rejoindre la réserve par les ponts. Si le courant manque, le rétablir au sas. Enregistrer et reprendre avant **Déballer la caisse**. Vérifier que les stocks sont inchangés à la reprise puis augmentent de chaque quantité au déballage. Le nombre de livraisons augmente du nombre de lots et la prime de première livraison demeure unique.

Les [essais du comptoir](../../prototype/test_workshop.py) et [du transfert](../../web/test_server.py) contrôlent le refus d’un double rangement, le retour au comptoir et les commandes sans crédit suffisant. La balance emploie encore des unités de jeu indépendantes de la densité.

## À pied sous les verrières · 0.19

Après deux arrivages, ouvrir **Comptoir → Colis → Grouper et porter à pied**. La caisse porte une boussole sous verre. Son aiguille indique le prochain pont. La distance sous la balise est mesurée à vol d’oiseau jusqu’à la destination finale. En cas de panne, rejoindre le sas pour alimenter la réserve. Le temps de marche ne débite aucune heure.

- Marcher et tourner comme au sanctuaire. **E** suit la balise. Bouger volontairement ou appuyer de nouveau sur **E** interrompt le guidage. Sur écran tactile, les boutons portent les mêmes actions.
- **G** pose la caisse et **R** la lance. La charge ralentit la marche et réduit la portée. La boîte vide pèse 2,45 kg. Chaque lot ajoute 365 g d’emballage et 85 g par unité dans cette simulation.
- À moins de 2,1 m de la caisse, **R** la fait pivoter d’un quart de tour et **E** la reprend. La caisse posée est un obstacle. Revenir au comptoir permet de rendre les lots, même si on les a laissés sur un pont.
- Entrer dans la partie centrale de la réserve avec la caisse et utiliser **Déballer**. Une seule opération vérifie la liste complète avant d’ajouter les quantités. Une commande extérieure au groupe reste au comptoir.

Les [trajectoires](../../web/src/gantry-floor.js) sont intégrées à 120 pas par seconde. La paroi métallique et le parquet produisent des sons différents en fonction de l’impact. Le jeu enregistre le point de repos calculé à la prise de décision, en millimètres et dixièmes de degré. Les rebonds sont sa représentation animée. Une reprise après confirmation retrouve cette position finale même en mode mouvement réduit. La caisse n’est pas destructible.

Les [essais communs au moteur et à la vue](../../web/test_gantry.js) confrontent 21 248 points d’arrivée aux limites des 124 plans de l’aile. Ils suivent 2 192 passages de pièces et 1 868 franchissements assistés. Les sommets de la caisse, des fioles et du couvercle sont contrôlés à 25 ouvertures pour deux puis trois lots. Le [parcours de livraison](../../web/gantry_smoke.py) traverse la Verrière, recharge avant déballage et vérifie les quantités, le compteur et l’horloge. Les commandes restent accessibles en portrait à 320 pixels et en paysage à 667 × 320.
