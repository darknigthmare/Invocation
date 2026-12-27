# Alchimie et économie des ingrédients
Chaque lot possède ID de définition, masse, état, pureté, fraîcheur, contamination, provenance et historique. Les unités internes sont SI ; les affichages sont localisés. Les substances et transformations sont fictives.
Opérations : broyage (granulométrie), mélange (composition), distillation (fractionnement fictif), cristallisation (phase), fermentation (temps), imprégnation (affinité), filtration (pureté). Chaque opération déclare équipement, capacité, durée, entrées, sorties, pertes et conditions. Conservation de masse sauf transformation dimensionnelle explicitement journalisée. Les mélanges conservent leurs constituants ; pas de création de milliers de définitions redondantes.
Stockage : bocaux, fioles, caisses, armoires, chambres froides et coffres dimensionnels. Compatibilité contenant/matière, capacité, étiquetage, péremption, inventaire et recherche. Les commandes ont coût, délai, quantité, disponibilité et provenance. Ressources renouvelables par culture, sous-produits et échanges. Aucun blocage économique irréversible : ressources communes et récupération accessibles.
Tests : versement partiel, mélange, perte, casse, sauvegarde, transformation interrompue, inventaire plein, fournisseur indisponible, conservation des quantités, désactivation pack.
## Mortier de la Forge · J09

**Atelier → Préparer → Mortier de la Forge.** Placer un, deux ou trois crocs volcaniques. Tirer le pilon vers le bas ou utiliser la commande principale. Chaque passe complète fait éclater les fragments, puis le ressort ramène le pilon. La cendre apparaît en quatre passes. **Recueillir la cendre** place une unité de poudre par croc dans le sac. La recette rapide `infernal_ash` reste accessible.

**Lâcher et reprendre.** Au relâchement, le jeu enregistre la distance parcourue au centième de passe. Les crocs chargés appartiennent alors au plateau. Aucun autre atelier ne peut les dépenser. Le geste suivant commence à la position enregistrée, y compris après un transfert. **Restituer** reconstitue les crocs sur le plateau magique tant que la cendre n’a pas été recueillie. Une révision évite de répéter un ordre déjà appliqué.

Le [bilan des quantités](../../prototype/mortar.py) vérifie que le total des unités chargées est égal au contenu du plateau augmenté des unités restituées ou broyées. Les [essais](../../prototype/test_mortar.py) interrompent le travail aux 400 positions. La [scène](../../web/src/mortar-view.js) utilise des textures d’albédo, de normales, d’occlusion, de rugosité et de métal issues du même relief. Les [fragments](../../web/src/mortar-physics.js) ont un rayon de collision et une masse proportionnelle au cube de ce rayon. Le pas de simulation vaut 1/120 s. L’impact visuel reste local à la cuve. Un rechargement retrouve le grain posé sans relancer les éclats.

## Laboratoire de la Verrière

**Atelier → Préparer → Laboratoire.** Le laboratoire propose les 52 recettes déjà accessibles sur l’établi. Sélectionner la machine puis le produit. Chaque machine garde sa propre charge, même en quittant la pièce. Les robinets I et II versent chacun une dose. Tirer vers le bas pour contrôler la quantité. Une commande du registre permet de verser une partie ou le reste en un geste.

| Machine | Recettes | Geste | Repère |
| --- | ---: | --- | --- |
| Mélangeur | 20 | Tourner la roue vers la droite puis vers la gauche | Deux tours de 360°, enregistrés au degré |
| Résonateur | 19 | Faire glisser les aiguilles vers la gauche ou la droite | Trois fourches à huit crans. La haute entraîne la gauche, la gauche entraîne la droite |
| Transmuteur | 7 | Abaisser le soufflet, puis ouvrir la soupape | Trois zones de pression avec une tolérance de trois graduations |
| Assembleur | 6 | Faire glisser les quatre agrafes dans l’ordre du plan | Les encoches indiquent la pièce. Le registre conserve le pourcentage d’insertion |

**Commande assistée.** E ou le bouton doré exécute le prochain geste. Les commandes de réglage restent accessibles au clavier, au tactile et par navigation dans les boutons. F8 cadre la machine seule. Le jeu décrit le son des pièces à l’écran quand les sous-titres sont actifs.

### Bilan du lot

- La [simulation](../../prototype/retort.py) retire les ingrédients au chargement. Chaque ouverture de valve déplace une quantité depuis sa capsule vers la cuve. Un geste reçu deux fois porte une révision déjà utilisée. Le second envoi est refusé.
- Une dose vaut une unité d’inventaire. Les deux liquides partagés valent chacun 100 ml par unité. Pour les autres matières, la graduation exprime le pourcentage d’une dose. Le registre indique séparément la part versée par capsule et la moyenne dans la cuve. Le filtre retient l’excédent lors de la conversion de deux charges en un produit. Ce modèle de jeu ne mesure pas la masse réelle des composants.
- **Siphon d’ichor.** Si la fiole des Marées contient une mesure déjà versée, brancher le siphon pour préparer du gel. Sur une fiole de 100 ml, en verser 41, la lâcher, puis la reprendre. Les 3 ml perdus sont décomptés une seule fois. Avec une seconde fiole pleine, le laboratoire peut charger la dose entière et laisser 97 ml disponibles. S’il manque un seul millilitre ou la chitine, l’opération conserve la fiole telle quelle.
- **Récepteur.** Avant le premier soutirage, restituer remet tous les ingrédients propres en réserve. Dès la première graduation reçue, seule la fin du soutirage est possible. L’essence ectoplasmique est utilisable au millilitre près par les Marées et le Creuset. Les autres produits rejoignent la réserve en fin de course.
- Le carnet compte les recettes réalisées sur cette machine. Les quatre recettes initiales et les 48 recettes expérimentales gardent le rendement de l’établi. L’équilibrage individuel des prix et le suivi de fraîcheur par lot restent ouverts.

### Contrôles de réception

Les [tests de simulation](../../prototype/test_retort.py) comparent les 52 produits et les stocks à la préparation rapide, avec rechargement et tentative de répétition à chaque geste. Ils parcourent les 100 niveaux de soutirage de l’essence et l’utilisent dans une Marée avant la fin du lot. Les [tests du registre](../../web/test_retort.js) vérifient les 9 728 configurations du résonateur, les quatre sens de glissière et le cadrage des pièces.

Le [parcours navigateur](../../web/retort_smoke.py) produit quatre lots. Il passe par le marché et rétablit deux machines après un rechargement. Le transfert autonome se lance dans `web` avec `npm run build:static` puis `python -B rooms_static_smoke.py --workshop`. Deux profils Chromium sur deux origines locales retrouvent les réserves, un versement de 26 ml, un tour arrêté à 253°, une Rose au premier battement, un tissage et une partition. Le deuxième profil termine les opérations. Ces essais utilisent un seul ordinateur.
