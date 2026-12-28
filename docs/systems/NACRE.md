# La Chambre de nacre

Ambre laisse ses antennes battre contre la surface. Trois petites bulles se détachent du verre, puis une quatrième. À l’autre extrémité de la table, Écume répond en dépliant ses voiles. Deux perles remontent entre les dents de la cuve. Le joueur choisit ce que ces perles rapporteront.

Depuis la pause, ouvrir **Chambre de nacre**. On peut aussi y entrer par **Habitats → Évolution**. Pour apprendre sans donner de ressources, choisir un courant, un parcours, puis **S’exercer**. Les deux gardiennes et leurs voix sont accessibles dès l’entrée. Un premier succès dans chacun des quatre courants débloque une illustration à télécharger. Les exercices comptent.

## Apprendre à lire le plateau

La colonne donne la lettre et la ligne le chiffre. Le losange désigne Ambre et le croissant Écume. Une perle glisse tout droit jusqu’au bord, à un obstacle, à sa propre cible ou devant l’autre perle. Elle traverse la cible adverse si celle-ci est vide. En fusion, les deux perles peuvent partager leur destination. En division, elles commencent ensemble. Sur ce logement, toucher à gauche pour prendre Ambre, à droite pour prendre Écume.

| Geste | Commande équivalente |
| --- | --- |
| Choisir une perle | **1** ou **2**, ou son bouton |
| Pousser vers une case d’arrêt | Glisser dans une direction, toucher l’arrêt ou utiliser une flèche |
| Revenir d’un pas | **Retour arrière** ou **Reculer** |
| Annuler la main en cours ou la confirmation | **Échap** |
| Tourner le modèle | Glisser à l’horizontale ou utiliser les flèches gauche et droite |
| Conserver une tentative, prendre une photo sans interface | **F2** pour les sauvegardes, **F8** pour la photo |

Le guide recalcule une plus courte route depuis les positions actuelles. En cas d’impasse ou de limite des 96 poussées, reculer ou recommencer. Huit tables par courant demandent de trois à dix poussées au minimum. Un losange signale un record optimal. La validation de l’exercice mémorise le meilleur trajet et propose le parcours suivant.

## Choisir une transformation

Les participants doivent être dans des cellules alimentées et intactes, hors du sas, avec au moins 50 d’énergie et moins de 40 de stress. Les filtres de contenu restent actifs. Tant que le geste final n’est pas confirmé, les participants et leurs ingrédients sont préservés. L’achat manuel d’un ingrédient dans la réserve reste une transaction distincte.

| Courant | Choix et résultat | Prix à la confirmation |
| --- | --- | --- |
| Fusion | Deux morphologies différentes. Un descendant amorphe et deux parents conservés. Une famille permanente pour chacune des 28 paires, une alternative si sa fiche est active. | 2 × LIQ-003 et 1 × MIN-002 |
| Division | Un amorphe, puis les yeux, les bras, la queue ou la tête. Deux descendants de sa famille à 75 et 125 %. | 2 × LIQ-003 et 1 × ORG-002 |
| Assimilation | Un amorphe copie un trait compatible et différent de celui qu’il porte. Le donneur garde son trait. | 1 × LIQ-003 |
| Symbiose | Deux résidents sans autre lien actif. Le registre permet de les délier. | 1 × ORG-002 |

La fusion et la division coûtent à chaque parent 20 d’énergie et 10 de stress supplémentaire. Le registre ouvre la lignée, l’écoute et le choix d’une cellule pour chaque petit. Les deux frères ou sœurs sont présentés à échelle commune. Les mascottes peuvent partager une symbiose. Elles sont exclues des trois transformations.

Toutes les quatre heures passées ensemble en sécurité, la cellule la plus chargée cède au plus six points d’énergie, sans passer sous 35 ni inverser l’écart. Chaque partenaire gagne deux points de stimulation et perd trois points de stress, dans ses limites. Une coupure, une brèche ou un filtre suspend le compteur. Une rupture du lien conserve les pulsations et les transferts déjà enregistrés.

## Transmission et sauvegarde

Le génome de naissance porte la version 12. La graine dépend du courant, du choix, de la table, du rang du petit, des familles et des graines des parents, ainsi que de leur anatomie au moment de la transmission. Les identifiants locaux n’entrent pas dans ce calcul. Le premier parent transmet sa personnalité. En fusion, il propose la palette, les yeux et la tête. Le second propose la surface, les bras et la queue. Les incompatibilités laissent en place le caractère issu de la graine.

Une division conserve la forme de départ, puis fait avancer le trait choisi dans la liste des modules. Avec deux valeurs possibles, le second petit retrouve la valeur du parent. L’assimilation emploie la mutation ordinaire et son historique. Le registre distingue la projection avant paiement de la forme actuelle, qui peut évoluer par la suite.

Le bloc de sauvegarde est facultatif pour les anciennes parties. Toute poussée confirmée le met à jour. Une demande répétée avec une révision périmée est refusée. La restauration rejoue les parcours, reconstitue les anciennes anatomies et vérifie naissances, échos, chronologie et continuité des liens. Après un changement de filtre, rétablir les fiches masquées pour reprendre ou libérer la tentative. Après une mutation d’un parent, préparer une nouvelle empreinte.

## Contrôles effectués

- [Simulation](../../prototype/test_nacre.py) et [service](../../web/test_server.py) avec changement de profil en cours de partie, deux générations, une assimilation, une pulsation et un écho.
- [Commandes](../../web/test_current.js) sur les 31 961 états accessibles des 32 tables. Sur 255 688 directions vérifiées, 166 503 font bouger une perle. Les volumes des deux perles restent disjoints sur 157 536 échantillons des départs et arrivées partagés.
- [Parcours en navigateur](../../web/pearl_smoke.py) depuis la relève, avec reprise en 320 × 700 et texte à 130 %, passage en paysage, deux cellules neuves, les quatre résultats et téléchargement de l’illustration. Chromium et SwiftShader sur ordinateur. Les dimensions simulées ne mesurent pas la vitesse d’un téléphone.
- [Gardiennes](../../unreal/GARDIENNES.md) et [sons](AUDIO_VFX.md) avec contrôles indépendants des trajectoires et de la stéréo.

L’illustration `keepers.webp` est une œuvre fixe générée à partir d’une capture des deux modèles pour le registre. La cuve jouable et les gardiennes utilisent les maillages, lumières et matériaux 3D de la scène.
