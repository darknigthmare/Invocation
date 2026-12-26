# Le Creuset astral · Le Dragon des failles

**Jouable en 0.10.0** dans les éditions Three.js avec WebGL 2, par le plan **La demeure → Creuset**, la touche **Y** ou le cercle rituel. Durant une expédition, terminer la traversée. Dans la salle, l’horloge automatique est suspendue. La simulation Python reste la référence pour le calcul de la naissance et la dépense des ressources.

## Deux expériences à mener

1. Choisir l’ichor, glisser vers le bas et maintenir. En remontant la fiole, le filet ralentit puis se coupe. Relâcher interrompt le geste. Ajuster à **60 ml**, garder la graine **42** et relier les cinq étoiles de gauche à droite. Essayer de passer exactement par leur centre ou choisir **1 → 5**. La couronne parfaite donne quatre ailes, une queue épineuse et une stabilité de 100 %. Faire pivoter le dragon au pointeur. Prendre un cliché avec **F8**.
2. Encaisser la prime de **65 crédits** du contrat *Le Dragon des failles*. Bâtir la volière pour 100 crédits puis y installer le dragon pour rejoindre le Salon des murmures. Une chambre compatible, alimentée et libre convient aussi. Avec **Y**, revenir au Creuset, choisir **Reproduire** et ouvrir le réglage de la dose avec l’icône de la fiole. Le bouton **Reste** donne les 40 ml encore disponibles. Inverser le geste avec **5 → 1**. Le nouveau dragon mesure 75 % de la taille de référence et porte des plumes à la queue. Les deux invocations ont utilisé une fiole et deux cristaux.

Le bouton **Reproduire** remet la préparation sur l’établi. L’invocation suivante prélève les ressources uniquement après validation. Pour isoler une seule variable, garder les autres réglages et la classe de précision identiques. Une même recette peut donner un autre individu avec le même génome. Les soins, mutations et souvenirs ultérieurs lui appartiennent.

## Le carnet du Creuset

L’icône du livre et **Grimoire → Journal → Le carnet du Creuset** ouvrent les notes de la première veilleuse. Les quatre feuillets se révèlent dans n’importe quel ordre. Le joueur peut réunir toutes les preuves avec les trois cristaux de départ.

| Feuillet | Indice à retrouver | Exemple de partie |
| --- | --- | --- |
| La goutte immobile | Obtenir au moins 90 % de précision à 60 ml | Ichor, 60 ml, sens direct, couronne guidée |
| La girouette | Avoir tracé les deux sens | Ichor, 40 ml, sens inverse |
| Le passage | Avoir invoqué avec les deux liquides | Ectoplasme, 80 ml, sens direct |
| La clé de voûte | Avoir obtenu les trois tailles à la naissance | Les trois spécimens précédents suffisent |

Le carnet relit les recettes initiales de tous les dragons, même après la rotation du journal de 100 entrées. Un écho, une hybridation ou une mutation ne valide pas de condition supplémentaire. Le comparateur permet de voir deux dragons côte à côte et de consulter le liquide, la dose, le sens et la précision d’origine avec les caractères actuels. Aucun gain de crédits ne dépend de la lecture des feuillets.

## Règles reproductibles

| Paramètre | Valeurs | Conséquence |
| --- | --- | --- |
| Cristal | MIN-002 | Un cristal abyssal par réussite |
| Liquide | LIQ-001 ou LIQ-002 | Ichor primordial de braise ou essence ectoplasmique vert-de-gris |
| Dose | Entier de 20 à 100 ml | 75 % de taille jusqu’à 49 ml, 100 % de 50 à 70, 125 % à partir de 71 |
| Ordre | 1 à 5 ou 5 à 1 | Queue épineuse ou plumeuse |
| Précision | 0 à 69, 70 à 89, 90 à 100 | Classes 1, 2 et 3. La dernière donne quatre ailes, les deux autres en donnent deux |
| Graine | De −2⁶³ à 2⁶⁴ − 1 | Entier transmis comme chaîne entre navigateur et moteur pour préserver tous les chiffres |

Le serveur accepte de 5 à 300 couples entiers dans le carré de 0 à 1 000. Les centres des étoiles sont (120, 265), (290, 750), (500, 135), (710, 750), (880, 265). Chaque disque a un rayon de 120, bord inclus. Les positions hors des disques n’ajoutent aucune visite. Les retours au même disque avant d’en visiter un autre ne comptent qu’une fois. Pour chaque visite, conserver la plus petite distance au centre, arrondie à l’entier inférieur. Seuls les deux ordres complets passent la validation. Le navigateur complète les gestes rapides par interpolation. Il garde les points déjà dessinés entre deux gestes.

- Précision = 100 − partie entière de la somme des cinq distances divisée par six.
- Stabilité en pourcentage = 70 + 10 × classe − valeur absolue de la différence entre la dose et 60.
- Le génome v6 utilise la famille REP-110, le liquide, la dose, la graine, le sens et la classe. Deux scores dans la même classe reproduisent le même génome à paramètres égaux. Le tracé détaillé reste consultable. Un dragon né au cercle classique conserve son générateur d’origine.

## Stock et reprise

Chaque fiole fermée représente 100 ml. Le Creuset déduit d’abord le fond ouvert du même liquide, puis ouvre au besoin une seule fiole. Le reliquat va de 0 à 99 ml et reste distinct du stock des flacons fermés. Une dose peut utiliser deux fioles successives. Le bouton **Reste** apparaît dès que le reliquat atteint 20 ml. Une erreur de tracé, un manque de ressources ou un départ de la pièce ne dépense rien.

Le monde conserve les recettes et les reliquats. Au chargement, la simulation vérifie la naissance en remontant les mutations, puis rapproche les fonds de fiole de l’historique des distillations. Les anciennes parties reçoivent deux reliquats nuls. Le brouillon de l’interface conserve séparément la dose, la graine, le chemin et l’étape. Une préparation n’immobilise pas les stocks. Le joueur peut quitter la salle, vendre un ingrédient, revenir et constater ce manque avant l’invocation.

## Production et vérifications

Le décor comprend une terrasse nocturne, une cité, deux sculptures et une coupe mobile. Le verre tourne autour d’un réservoir sphérique. La hauteur du liquide suit le volume de la calotte restante. Le filet et les gouttes illustrent le débit. Le dragon partage la morphologie volante et dispose d’une tête, d’ailes et d’une queue articulées propres à REP-110. La simulation de liquide en espace libre, les collisions entre ailes, le profilage sur GPU physique et les essais sur appareils tactiles réels restent ouverts.

Voir les [tests de livraison](QA_MATRIX.md) et le [portage C++17](../../unreal/CRUCIBLE.md). Les nœuds de prévisualisation Unreal sont à compiler dans l’éditeur 5.6. La scène 3D décrite ici est celle du client web.
