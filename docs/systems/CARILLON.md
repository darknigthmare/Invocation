# Le carillon des dons

Depuis **J → Pouvoirs**, ouvrir le carillon ou sélectionner une capacité. Le bouton de la fiche en habitat choisit directement le résident. Une projection du grimoire est disponible sans invocation préalable. Une partie commencée est toujours proposée en premier.

## Six temps au beffroi

À chaque temps, viser une cloche, puis choisir un geste. La gravure I correspond à l’étain, II au cuivre et III à l’argent. Les six losanges du bas indiquent les feux. Les trois du haut marquent les protections. Les cloches prennent l’onde après le geste. Il faut conserver au moins quatre feux par cloche à la fin de la sixième onde.

| Geste | Conséquence immédiate | Souffle |
| --- | --- | --- |
| Éclairer | Deux feux | +1 |
| Garder | Un feu et deux protections | +1 |
| Don | Effet de la carte active | −2 avant les éventuels retours |

Chaque tentative commence à deux souffles, avec un maximum de trois. Une onde consomme la protection avant la lumière. Une cloche éteinte peut être rallumée. Le passif vérifie la situation au début du temps. La résistance répond aux rafales des temps deux et cinq. L’ordre de résolution est geste, passif, résistance, onde. Les gains sont plafonnés à chaque étape. La prévision et la validation partagent le même calcul. Les deux voisines suivent la boucle étain, cuivre, argent.

Les touches 1, 2 et 3 choisissent la cloche. A, G et D changent le geste. E joue le temps. On peut aussi viser une cloche dans la scène ou toucher sa jauge. F8 prend une photo sans interface. Échap suspend la partition. Après rechargement, choisir **Reprendre le carillon**. L’abandon demande deux actions après le premier temps.

## Sceaux de cuivre

Chaque dessin du [registre des dons](../../web/src/gift-seals.js) sert aussi au [sceau en trois dimensions](../../web/src/belfry-seal.js). À gauche paraît le passif, au centre le don actif, à droite la résistance. Un gain allume le sceau. Une jauge au plafond atténue la lueur. Les mentions « en action » et « au plafond » restent lisibles avec les animations coupées. Le navigateur a produit 105 empreintes différentes à 24 pixels et à 64 pixels. Cette mesure distingue les pixels. Elle ne mesure pas la reconnaissance par un joueur.

## Capacités et naissance

Le [registre](../../data/abilities/catalog.csv) conserve les 105 identifiants historiques et leur état de conception. Les [effets jouables](../../prototype/chime_gifts.py) couvrent les 42 actifs, 42 passifs et 21 résistances des 21 familles. Les huit commandes habituelles de soin en habitat sont toujours disponibles. Les effets des cartes s’appliquent aux cloches.

Les [profils](../../prototype/power_profiles.py) conservent les trois tirages préexistants, y compris les parentés entre extensions et noyau. La projection montre les quatre combinaisons par fiche accessible. Les filtres suspendent une partition masquée. Les commandes gardent leur numéro de temps et leur identifiant de session.

Avec la [Rose des liens](RITUAL_ENGINE.md), déposer un **cristal abyssal** dans le sixième godet. L’orientation de la pointe du Sceau choisit la facette. Le mode ciblé affiche les deux dons par leur nom. La résistance est commune à la famille. Le bouton d’orientation automatique des traits change aussi cette pointe.

| Axe de la pointe | Actif | Passif |
| --- | --- | --- |
| Nord ou sud | I | I |
| Nord-est ou sud-ouest | I | II |
| Est ou ouest | II | I |
| Sud-est ou nord-ouest | II | II |

À l’armement, la figure conserve la facette. Pour une naissance ciblée ou libre, la famille est d’abord tirée selon le plan, puis le moteur détermine une graine compatible avec la facette. La même graine redonne les mêmes dons aux échos. La copie d’une ancienne figure sans facette conserve son interprétation d’origine, y compris si elle utilisait déjà ce cristal.

## Les lauriers

En répétition la projection ou le résident ne dépense rien. La Brise, le Ressac et la Tempête offrent chacun un laurier par résident. L’épreuve exige un habitat adapté, alimenté, sans faille, un résident hors du sas, disponible, avec au moins 15 d’énergie, 20 de satiété et moins de 60 de stress. Seule la première victoire sur chaque difficulté applique les changements, dans les limites habituelles des jauges.

| Énergie | Repos du pouvoir | Stimulation | Stress | Confiance |
| --- | --- | --- | --- | --- |
| −15 | 5 h | +8 | −6 | +1 |

La [sauvegarde](../../prototype/recital.py) conserve les choix, le cycle d’acquisition et la difficulté. Le chargement refait les calculs pour contrôler les lauriers. Les anciennes parties sans partition ni laurier gardent leur forme canonique.

## Vérification

- `python -B tools/carillon.py` trouve et rejoue 1 512 solutions, soit les quatre couples de dons de chaque famille, trois difficultés et six orientations. Chacune des 105 cartes a produit une variation mesurable. La recherche borne le nombre de candidats et vérifie chaque solution. Elle ne sert pas à estimer la difficulté pour les joueurs.
- Les [tests du cristal](../../prototype/test_rose.py) vérifient les 1 432 naissances ciblées et la compatibilité des figures. Les [tests du carillon](../../prototype/test_carillon.py) comparent les combinaisons des 358 fiches, trois lauriers successifs, les retours de filtre et les tentatives de réemploi.
- `cd web` puis `node belfry-audit.mjs --dense` mesure 716 sujets aux deux tailles limites, soit 115 992 poses et 1 783 365 975 sommets. Une première passe a détecté une araignée en porte-à-faux. Le plateau centre désormais le pivot sur les huit pattes et réserve la place du pas. Les 1 044 poses d’appui ont un contact. Aucun sommet en pénétration au seuil de 2 mm. Les écarts minimaux mesurés sont de 3,89 mm au plateau et 40,87 mm aux volumes des cloches. Les bougies proches gardent 398 mm de marge. Ce relevé utilise trois séquences par spécimen.
- [Chromium avec WebGL2 logiciel](../../web/carillon_smoke.py) vérifie la sélection dans la scène, le clavier, la reprise après deux temps, les six prévisions, F8, le laurier unique et le retour à une projection gratuite. Les fenêtres étroites simulent des dimensions de téléphone.
