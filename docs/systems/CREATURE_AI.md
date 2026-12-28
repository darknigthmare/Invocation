# IA des entités
Architecture : perception → mémoire → besoins → choix utilitaire → plan d'action → animation. Besoins normalisés : nutrition, repos, température, énergie, sécurité, territoire, stimulation, sociabilité. Chaque famille active uniquement les besoins pertinents.
Actions : dormir, manger, explorer, jouer, se cacher, communiquer, défendre, chercher une ressource, construire un nid, coopérer, négocier, tenter une évasion. Préconditions, coût, durée, interruption et cooldown pour chacune. Priorité aux urgences, hystérésis pour éviter oscillations.
Mémoire : événements horodatés, acteur, lieu, valence, intensité, décroissance. Relations dirigées par individu : confiance, peur, respect, affection, rivalité. Romance réservée aux adultes clairement identifiés et consentants, jamais liée au confinement forcé ; Chibi exclu.
Simulation distante : pas de rendu ni IK hors écran ; ticks agrégés, événements critiques conservés. Reprise sans téléportation visible. Budget par habitat, limitation des actions simultanées.
Tests : faim, panne, conflit, fuite, refus, routine, changement d'habitat, sauvegarde, simulation distante, absence de blocage. Journal de décision accessible en debug.

## Du comportement au mouvement · Édition web 0.18.0

Les besoins et les décisions appartiennent à la simulation. Les observations ci-dessous concernent la pose locale du résident. Aucune inclinaison de patte, déformation de pelage ou réaction d’une paupière ne modifie les relations, les besoins ou le génome enregistré.

### Reconnaître une réaction

Dans **La première garde**, ouvrir le portrait du Cerbère dans le **Salon des murmures**. Suivre la crête des arcades, le contour de la paupière inférieure et les trois mâchoires. Lors d’un accueil, les arcades se soulèvent et la paupière inférieure remonte. Au refus, le regard se resserre et les oreilles se couchent. Les [mèches](../../web/src/creature-fold.js) des trois têtes et du poitrail se courbent avec des décalages différents. Leur racine reste solidaire du visage. La respiration, la marche et la fatigue modulent le mouvement. Une pose arrêtée ne fait avancer aucun oscillateur.

Sur la première garde et les variantes à blason, le [matériau](../../web/src/creature-surface.js) combine la pigmentation de base et un film diélectrique dont la rugosité varie avec le grain. Les états d’alerte et d’accueil influent sur les teintes sous la surface des zones organiques. La fourrure du Cerbère et la robe du Fantôme réfléchissent une partie de la lumière aux angles rasants. Le reflet de la cornée reste une approximation liée à la caméra. Le film et les fibres utilisent les lumières de la scène. La diffusion dans une peau épaisse reste une approximation colorimétrique.

### Sur la rampe et à la porte

Ouvrir la **Galerie des Veilleurs** et cadrer un bipède puis un quadrupède en patrouille. Les deux cellules présentent un [socle](../../web/src/creature-habitat.js) d’ardoise et de laiton. La rampe monte de 7,2 cm sur 72 cm avant un palier. Une marche de 4,5 cm se trouve à droite du centre. Le maillage et le solveur utilisent les mêmes cotes. La plante pivote avec la pente. À l’approche du nez de marche, le pied se relève. Un dernier contrôle des coussinets et des griffes corrige la hauteur avant la résolution du genou. Le socle reçoit les ombres de contact. Il ajoute un maillage par cellule équipée, retiré avec le résident.

Dans le hall, le cercle habité conserve un sol plat. La représentation des bipèdes sur ce socle est plafonnée à 135 % et celle des quadrupèdes à 103 %. La galerie conserve son plafond de 103 %. Le comparateur garde les dimensions d’origine. Cette adaptation visuelle laisse la sauvegarde intacte.

Les ailes articulées du modèle bipède et des volants qui le partagent, ainsi que la queue des bipèdes et quadrupèdes, disposent d’une pose de repli. Le jeu projette des points extrêmes contre la demi-ellipse des barreaux du hall ou la vitre bombée de la galerie. Il mélange la pose animée et la pose resserrée selon la proximité du cadre. La queue transmet une ondulation depuis sa base jusqu’à la pointe. Les sondes restent les mêmes quel que soit le niveau de détail.

Ces contrôles ciblent deux décors et leurs limites visibles. Ils ne couvrent pas les obstacles arbitraires, les collisions entre résidents, les ailes spécifiques du dragon et du papillon ni les appuis des arachnides.

### Identifier les variantes

Les six résidents emblématiques conservent leurs modèles dédiés. Chacun des 352 autres [profils](../../web/src/heraldry.js) possède un ensemble de proportions et une cadence stables dérivés de son identifiant. La fiche du blason indique la forme, le nombre de paires et le rythme. Les [croissances](../../web/src/creature-anatomy.js) prennent la forme de plumes, de pétales, de prismes, de volutes, de harpes ou de filaments. Selon la morphologie elles partent du crâne, de la capuche ou du dos. Leurs pointes se penchent à l’effort sans déplacer les bases. Elles partagent les maillages des articulations existantes.

Il s’agit de variantes paramétriques sur huit plans anatomiques. La validation artistique individuelle des 352 silhouettes reste à faire.

### Reproduire les contrôles

Depuis `web/`, exécuter `node --test test_resident_motion.js test_creature_detail.js test_guard_vfx.js`. Les [essais de mouvement](../../web/test_resident_motion.js) comparent les profils sur des points de leur géométrie, contrôlent les racines et les pointes des mèches puis vérifient les appuis et les appendices pendant une patrouille. Les deux tailles de génome sont 75 % et 150 %. Les sondes couvrent onze poses sur trois secondes dans chaque lieu. Ces échantillons ne garantissent pas l’absence d’intersection sur toutes les poses, toutes les mutations ou tous les niveaux de détail.

## La Confluence · Deux rives et un banc · 0.19.0

Dans **Première garde**, ouvrir **Confluence** en haut de la Galerie des Veilleurs. Le Diablotin et le Cerbère ont un chemin libre. Appeler le banc, lire les deux postures, puis choisir un geste pour chacun. **Saluer** convient à un sujet qui s’incline. **S’écarter** laisse de l’espace à celui qui se retire. Le soleil et la lune inversent le sens du passage avant le départ. On peut survoler le bassin, glisser pour ajuster le cadre et faire une photo avec **F8**. **Échap** revient aux cellules. Avec le mouvement réduit, chaque commande établit une pose fixe.

Les [relations](../../prototype/companions.py) relient deux identités de la partie. Les bipèdes et les quadrupèdes doivent avoir une cellule compatible, alimentée, sans faille, et être disponibles. À partir de trois candidats, les flèches permettent de changer de partenaire. À défaut de deux sujets disponibles, une répétition réunit deux échos sans affecter la simulation. Les échos reproduisent la silhouette d’un Diablotin à 150 % et d’un Cerbère à 75 %.

- Une réponse comprise rapporte un point de confiance et cinq de stimulation à son destinataire, dans la limite de 100. Un refus est respecté et n’entraîne aucune dépense.
- Le carnet du duo retient le total de rencontres, les réponses reçues de part et d’autre et le dernier cycle. Un résident solitaire ou territorial commence par réclamer de la distance. Après deux réponses comprises avec le même partenaire, il accepte un salut. Faim, fatigue et stress peuvent refaire passer le repos au premier plan.
- Chaque résident observe quatre heures de repos après une rencontre. Inverser le duo ou changer un seul partenaire conserve ce délai. Les choix en cours restent dans le marque-page. La rencontre validée appartient à la sauvegarde du monde. Les [tests du registre](../../prototype/test_companions.py) vérifient les changements de partenaires, les dossiers incohérents et les reprises. Le [parcours navigateur](../../web/confluence_smoke.py) recharge après un seul geste puis après la réponse des deux résidents. Il contrôle aussi la répétition gratuite.

### Contrôle des contacts · J04

Depuis `web/`, exécuter `WALK_FRAMES=600 node --test test_confluence.js`. Les [trajectoires](../../web/src/confluence-rules.js) répartissent la correction latérale selon les deux gabarits. Les plus longues foulées atteignent les points d’arrêt sur une demi-foulée complète. Chaque [cheville](../../web/src/creature-motion.js) vise la position au milieu de sa phase d’appui dans l’espace de la scène. Les ailes et la queue adoptent leurs poses de repli quand la distance se réduit.

Les [relevés](../../web/test_confluence.js) examinent les sommets transformés des deux corps articulés à chaque pose. Ils retiennent la plus petite séparation entre les volumes englobants sur les axes du sol. Le banc compte 24 raies de lune, chacune inscrite dans une sphère de rayon 0,38. La géométrie des nageoires est majorée sur l’amplitude complète de la déformation. Le rayon maximal calculé est de 0,364. Aucune des 276 paires du banc ne se touche au cours des 1 202 poses. Le minimum entre les enveloppes des raies est de 0,0319 unité.

| Diablotin et Cerbère | Poses | Corps | Ailes et second corps | Banc et corps | Appuis mesurés |
| --- | ---: | ---: | ---: | ---: | ---: |
| 150 % et 75 %, graines 1 et 6 | 601 | 0,255 | 0,525 | 0,437 | 1 815 |
| 75 % et 150 %, graines 0 et 0 | 601 | 0,184 | 0,356 | 0,324 | 1 815 |

Les marges sont en unités de scène. À chaque pose au moins un pied du bipède et deux pattes du quadrupède touchent le sol à la tolérance de pose. Le déplacement maximal d’une cheville entre deux mesures d’un même appui reste inférieur à 0,000004. Les 18 018 configurations du solveur de séparation sont indépendantes de ce relevé. La réception concerne ces deux trajets sur le disque de la Confluence. Elle ne couvre pas les corps arbitraires du catalogue, les arachnides ni un terrain librement édité.

### Trois portraits de métier

Les huit morphologies disposent à présent d’au moins un sujet à la géométrie et au timbre dédiés. Ces trois portraits complètent ceux du Diablotin, du Cerbère, du Fantôme, du Papillon des songes, de la raie et du dragon. Chaque ajout conserve son blason et les mutations du génome. Les six emblèmes historiques et les 352 profils de crête gardent ainsi leurs identifiants.

| Blason | Pièce mobile à observer dans [l’atelier des portraits](LIGHTING.md) | Voix |
| --- | --- | --- |
| [ARA-101](../../web/src/mist.js) · Tisseuse de brume | Les peignes suivent le visage, les gouttes accompagnent la toile à huit panneaux. Les orbites suivent la courbure du céphalothorax. | Frémissement des fils |
| [ART-101](../../web/src/porcelain.js) · Marionnette de porcelaine | Le croisillon commande les fils des poignets, des épaules et de la tête. Une mutation sans bras garde trois fils. La coiffe pivote avec le masque. | Claquement de porcelaine |
| [VEG-102](../../web/src/orchid.js) · Orchidée ambulante | Cinq grands pétales et trois pétales intérieurs se replient au repos. Les racines, les sépales et les bras floraux se déploient à des rythmes différents. | Murmure de pollen |

La [finition des surfaces](../../web/src/guild-surface.js) distingue les fines craquelures de l’émail, les nervures des pétales translucides et les segments de la chitine. Les fils sont des cylindres instanciés entre attaches mobiles. Le modèle reconstitue la tension visuelle entre ces points, sans calculer de nœuds ou de rupture. La [synthèse des voix](../../web/src/resident-voice.js) garde la graine de l’individu, sa confiance, sa fatigue et son stress. Le Cerbère fait aussi entendre ses deux gueules latérales avec des résonances distinctes.

Depuis `web/`, exécuter `node --test test_guild.js test_acoustics.js test_portraits.js`. Les contrôles suivent les fils sur 540 poses, le mouvement des pétales et de la toile, le cadrage d’une orbite sur douze combinaisons d’angle et d’écran, les extrémités, la crête et l’énergie des 81 réponses sonores. Un contrôle de géométrie ou d’amplitude ne vaut pas validation artistique des 358 archétypes.

### Les quinze familiers de poche · DLC08

Le [patron](../../web/src/pocket.js) se choisit avec l’identifiant **et** la morphologie. Une créature d’une ancienne partie dont le corps diffère conserve son squelette. Les [petites pattes](../../web/src/mascot.js) utilisent le même solveur que la garde, avec un bassin à 55 % de la hauteur habituelle et des poids de peau adaptés. Une tête secondaire sans yeux reçoit des paupières dorées. La taille, le nombre de bras et de pattes, les ailes et la queue proviennent toujours de la fiche du résident.

| Fiches | Signe distinctif à chercher en tournant le portrait |
| --- | --- |
| CHI-1 à CHI-3 | Oreilles et museaux des trois chiots, ailes festonnées du dragon, planétaire miniature de l’avatar |
| DLC08-A1 à A3 | Suaire festonné, trois cous et anneau de l’hydre, poings de pierre du golem |
| DLC08-A4 à A6 | Lamelles sous le chapeau, couvercle articulé et serrure, capuche et faucille |
| DLC08-B1 à B3 | Élytres du scarabée, nuée chargée d’éclairs, carapace de cristal |
| DLC08-B4 à B6 | Tambourin au poignet, plis des membranes de papier, fleur du jardinier |

Les [costumes](../../web/src/mascot-regalia.js) suivent leurs articulations. La trame du tissu et le fil doré du surjet s’estompent à distance. Le clignement déforme le contour des yeux en verre. Chaque voix produit neuf appels brefs avec un sous-titre propre. Les familiers ne participent à aucun contenu adulte.

Depuis `web/`, `node --test test_pocket.js` vérifie les 15 patrons, la fermeture des yeux, les variantes anatomiques, les mouvements des accessoires et le niveau des 135 appels. Les contrôles de placement et d’écoute automatisés ne constituent pas une validation artistique de l’ensemble du catalogue.

## Les automates du cabaret

Les 15 entrées de DLC10 ont chacune une sculpture, une couleur d’émail, un mouvement caractéristique et un timbre. Le [garde-manger](../../web/src/pantry.js) réunit les oiseaux, le grille-pain, la part de pizza, la chaise, la tasse, la bouilloire et l’aspirateur. La [papeterie](../../web/src/office.js) réunit le bureaucrate, le danseur, le ticket, la chaussette, les feuillets et le cadenas sous son drap. Dans la vitrine, tourner le modèle permet de suivre le verso de la bobine et les planètes du poulet.

Le [socle](../../web/src/cabaret.js) reçoit les manivelles déjà employées pour les artefacts. Les genoux lumineux suivent le coude de chaque manivelle. Un modèle à zéro patte flotte. Les deux canards ouvrent le bec et le point d’alimentation de l’aspirateur suit sa brosse. Le masque du fantôme et celui du golem tournent sur un axe avancé de 20,3 cm dans le repère du modèle. La teinte de la lignée reste présente sous la gravure. L’impression des tickets, la laine et l’émail usé ont des réponses différentes à la lumière.

Dans `web/`, `node --test test_cabaret.js` couvre les arêtes biseautées, les dimensions et la normale de chaque face, 45 assemblages, les 15 articulations en mouvement et 135 réactions vocales. Pour limiter les deux audits au pack, employer depuis la racine du dépôt

```sh
fiches=$(awk -F, '$4=="DLC10"{print $1}' data/creatures/index.csv | paste -sd , -)
node web/rig-audit.mjs --only="$fiches"
node web/contact-audit.mjs --dense --only="$fiches"
```

Deux tailles extrêmes par fiche donnent 2 580 vérifications d’ancrage, dont 860 contrôles sur le maillage actif. Les 25 920 poses dans le hall et la galerie couvrent 421 315 344 positions de sommets et 5 760 contrôles d’appui. Aucune erreur de placement ou de contact relevée sur cet échantillon. Les potentiels 150 archétypes de la bible demeurent une cible du pack.

## Les quatorze visiteurs du Multivers

Dans le grimoire, activer DLC11 puis ouvrir une fiche dans **Blasons**. Le [costume](../../web/src/wayfarers.js) s’adapte aux deux ou quatre bras du génome. Les deux à six yeux suivent le joueur depuis le masque. Pendant le repas, le point de contact et la ration suivent la mandibule. Les bottes partagent le squelette des jambes, y compris les boucles et le bout du pied. La teinte et la surface d’une mutation restent visibles sous les broderies.

- Le chasseur porte une fourche divinatoire. Le visiteur biomécanique respire par six branchies. Sous le [premier ciel](../../web/src/lost-court.js), la clef du puzzle tourne entre deux cages, le parasite replie ses huit fouets et le chevalier ravive son brandon.
- Sous le [second ciel](../../web/src/second-heaven.js), le spectre tisse sa traîne de signaux, les épaulières du colosse se disloquent et l’automate de crypte entraîne son balancier. Au-dessus du gardien du phare, le feu balaie le verre. Une turbine, un éventail de glace, une fleur, un livre animé et deux hochets accompagnent les cinq derniers pensionnaires.

Les mailles de damas, le laiton oxydé et le verre irisé utilisent trois zones du matériau commun. Les décors rigides autour d’un même pivot sont assemblés avant l’envoi à la carte graphique. Pour la graine 42, six yeux, quatre bras, deux jambes, tête cornue et queue épineuse, les 14 modèles totalisent 370 maillages visibles au repos contre 520 avant regroupement et reprise des pieds. Le nombre de triangles à pleine définition passe de 686 814 à 726 478. Ces mesures décrivent la géométrie des résidents seuls.

`node --test web/test_wayfarers.js` couvre notamment 42 variantes anatomiques, les 14 mouvements distinctifs, les mandibules et 126 réactions vocales. Pour refaire les audits des visiteurs seuls, lancer depuis la racine

```sh
fiches=$(awk -F, '$4=="DLC11"{print $1}' data/creatures/index.csv | paste -sd , -)
node web/rig-audit.mjs --only="$fiches"
node web/contact-audit.mjs --dense --only="$fiches"
```

À 75 et 150 %, les 2 844 contrôles d’ancrage incluent 948 rapprochements avec le maillage actif. Les premiers passages ont montré que le verre du chevalier traversait la paroi courbe du hall. Ses lames se replient dans cette cellule et se déploient à nouveau dans la galerie. Après correction, les 24 192 poses couvrent 545 428 080 positions de sommets et 8 064 contrôles d’appui sans défaut détecté. L’échantillon couvre les 14 fiches intégrées de DLC11. Les 200 archétypes et 600 composants visés par la bible restent des objectifs.

## Les quinze machines du courant

Dans **Grimoire → Packs**, activer DLC09. **Blasons → Portrait en 3D** montre les quinze automates et leurs variantes. Les [matières](../../web/src/machine-finish.js) sont partagées par quatre familles de pièces. Des pistes de cuivre, des ailettes de titane, des guides lumineux et de la céramique de protection sont gravés sur les maillages. Les détails les plus fins s’atténuent à distance.

- Cinq [masques](../../web/src/pantheon.js) ont un mécanisme expressif. La mâchoire de la techno-liche s’ouvre, sa voisine aux souvenirs fracturés sépare ses plaques. Les antennes de l’androïde, la visière de la sentinelle et le cœur du démon bougent autour de leur propre pivot.
- Quatre [projecteurs](../../web/src/cloud-forms.js) dessinent un spectre numérique, un prisme de lumière, un essaim de trois éclaireurs et un gardien des archives. Un corps sans jambes repose sur une couronne à induction.
- Le serveur ouvre ses tiroirs et le léviathan ondule le long de sept vertèbres. Deux [golems](../../web/src/engines.js) se distinguent par leurs cheminées de fonderie et leurs faisceaux de fibres.
- Le [cerbère et l’araignée de réseau](../../web/src/dynamo.js) conservent leurs appuis respectifs, quatre et huit. Les pivots du cou portent les trois visières du cerbère. Les deux coques latérales ferment leurs orbites dans la variante à deux yeux.

Les 13 corps articulés disposent chacun d’une posture de salut et d’un rythme de jeu. Les poignets entraînent les sondes, les pinces ou les poings. Chaque voix fournit neuf réactions sous-titrées. [L’essai des modules](../../web/test_dynamo.js) couvre aussi les mutations sans yeux et sans bras. Le [contrôle des ancrages](../../web/rig-audit.mjs) donne 2 550 vérifications dont 850 sur les sommets à proximité immédiate des pivots. Le passage dans les deux cellules couvre 25 920 poses et 465 358 608 positions de sommets à 75 et 150 %. Aucune pénétration de paroi ni perte d’appui mesurée sur ces échantillons. Ces contrôles ne remplacent pas la revue artistique.

```sh
fiches=$(awk -F, '$4=="DLC09"{print $1}' data/creatures/index.csv | paste -sd , -)
node --test web/test_dynamo.js
node web/rig-audit.mjs --only="$fiches"
node web/contact-audit.mjs --only="$fiches" --dense
```

## Les colonies de nacre · 0.19

Les seize mimétiques du noyau et les douze mutations de DLC03 partagent une cloche qui assure la propulsion. Chaque jet s’insère sous une côte et se replie au repos. Deux griffes articulées par paire de bras, des cils à la place des yeux absents et un éventuel filament caudal traduisent les caractères transmis. Le point d’alimentation suit l’ouverture entre les deux palpes.

- Les [mimétiques](../../web/src/coralline.js) imitent la pierre, le mobilier, l’eau et le verre. La colonie mobile referme ses sept plaques. L’essaim se divise en quatre courants. La membrane du prisme suit les facettes taillées.
- Les [formes de mutation](../../web/src/exuviae.js) séparent l’exuvie de la peau vivante. Les deux poches du symbiote battent en décalage. Le régénérateur développe des pousses en vague. Le bouclier pivote pour révéler l’envers de chaque écaille.
- Les [28 visages](../../web/src/coral-face.js) combinent une couronne, un appareil de prise et un profil de paupières propres. La [matière](../../web/src/nacre.js) distingue les reliefs nacrés, la gelée lumineuse, la couche réfléchissante et le minéral poreux. Les ridules s’atténuent sous la taille du pixel.

Les premiers portraits laissaient parfois une bulle ou une lamelle passer devant le regard. Le [contrôle](../../web/gaze-audit.mjs) place l’observateur dans l’axe anatomique de la tête et interroge le premier triangle rencontré sur chaque rayon. Le premier échantillon comptait 46 occultations sur 2 688. Après correction des trajectoires de quatre colonies, les 21 504 rayons touchent la cornée sur 5 376 poses. Cette mesure ne garantit pas la visibilité d’un œil vu de profil.

Depuis `web`, lancer `EYE_FRAMES=96 node gaze-audit.mjs` et `node --test test_tidepool.js`. Les 252 vocalisations ont des légendes distinctes. Les combinaisons essayées atteignent au plus 59 maillages visibles et 61 238 triangles. Le [banc d’ancrage](../../web/rig-audit.mjs) couvre les 28 familles à 75 et 150 %, soit 5 010 vérifications dont 1 670 sur le maillage actif. Le contrôle dans le hall et la galerie couvre 48 384 poses et 855 895 896 sommets transformés, sans franchissement des parois. Ces organismes en suspension ne posent pas de pieds au sol.

## Écailles et carapaces

Les [sept reptiles quadrupèdes](../../web/src/reptiles.js) du noyau ont des membres liés à quatre appuis, des mâchoires articulées et des queues qui se replient dans le hall et la galerie. Le basilic ouvre sa collerette, le varan sort une langue bifide, le crocodile découvre ses dents, le gecko écarte ses doigts à pelotes, la tortue porte un dôme de plaques, le caméléon oriente séparément ses yeux et l’iguane déploie son fanon. Le génome commande les crânes, les yeux et les variantes. Dans la combinaison à trois têtes et deux yeux, les museaux latéraux reniflent sans cornée. La nourriture suit la mâchoire centrale.

Le [registre](../../web/src/bestiary.js) associe chaque anatomie à un identifiant et au type de corps attendu. Un ancien génome dont le type diffère conserve son corps de repli. Les [sections de volume et les plaques](../../web/src/morphology.js) partagent le regroupement des maillages et la réduction des détails du jeu.

Les [trois tests](../../web/test_reptiles.js) vérifient les sept formes, 63 réactions, les appuis, les regards, les variations de détail et le changement de direction artistique. Le maximum observé pour les variantes testées est de 33 maillages et 47 838 triangles en portrait. Sur les quatorze génomes de 75 et 150 %, les bancs ont relevé 1 596 positions, examiné 532 contacts et parcouru 142 079 184 sommets sur 12 096 poses. Aucune sortie du cadre, traversée du sol ou perte d’appui attendue. Le [contrôle de visibilité](../../web/gaze-audit.mjs) suit l’axe de chaque tête sur 2 688 poses. Les 10 752 rayons rencontrent d’abord une cornée. Ce test ne couvre pas une vue de dos.

Depuis `web`, reproduire ces essais avec les commandes suivantes.

```sh
ids=REP-101,REP-102,REP-104,REP-105,REP-106,REP-107,REP-108
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs REP-101 REP-102 REP-104 REP-105 REP-106 REP-107 REP-108
```

## Anneaux, ouïes et nageoires

Les [seize corps serpentins](../../web/src/serpents.js) complètent la raie manta. La spirale souple, les nageoires médianes, le fouet de la méduse et les plaques du crabe répondent à deux déformations déphasées d’un quart de cycle. Les photophores reçoivent le même déplacement que la peau. La souplesse varie avec le jeu et le sommeil. Les [têtes](../../web/src/branchial-head.js) articulent un bec, des mandibules, des crocs, un masque ou un pavillon buccal. Les onze serpents de la gorgone n’ajoutent aucun œil au génome. Chez l’hydre à quatre yeux, les deux regards latéraux disposent chacun d’une cornée.

Les [tests](../../web/test_serpents.js) parcourent 64 variantes avec deux ou quatre yeux, les deux types de queue, les bras présents ou absents et les changements de détail. Les seize identités produisent 144 réactions sonores sous-titrées. Le maximum relevé est de 46 maillages et 64 210 triangles. Les 32 génomes aux tailles extrêmes ont passé 2 820 vérifications d’attaches et 940 contacts. Le contrôle dans les deux salles a parcouru 408 314 736 sommets sur 27 648 poses sans franchir le sol, le cadre ou la voûte. Sur 6 144 poses, les 18 432 rayons de visée atteignent une cornée en premier.

```sh
cd web
ids=DLC02-A6,DLC07-A1,AQU-101,AQU-102,AQU-103,AQU-104,AQU-106,AQU-107,AQU-108,AQU-109,AQU-110,REP-103,REP-109,ELE-109,MIN-107,DLC05-B5
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
```

## Rémiges, élytres et membranes

Le [second groupe de vol](../../web/src/flyers.js) comprend les deux anges déchus, le dragon de braise, le démon dragon, la guêpe de cendre, la luciole du néant et le papillon des cauchemars. Leurs [ailes](../../web/src/flight-feathers.js) combinent un mouvement d’épaule, une flexion déphasée de l’extrémité et un repli propre aux espaces étroits. Le rythme et le plan de battement varient par espèce. Les voiles des dragons épousent leurs doigts et les yeux composés des insectes gardent leur point de regard. Les [motifs de surface](../../web/src/plumage.js) restent attachés aux rémiges, aux membranes et aux ocelles pendant le vol.

Les [deux tests](../../web/test_flyers.js) couvrent les 63 appels et les passages entre deux ou quatre ailes, deux ou quatre yeux, bras présents ou absents, hall, galerie et portrait. Le maximum observé est de 37 maillages et 69 956 triangles en plein détail. Aux deux tailles extrêmes, 1 608 vérifications d’attaches, 536 mesures de contact et 4 032 rayons de visée passent. Le contrôle aux trois niveaux de détail a relevé 253 339 488 sommets sur 12 096 poses sans franchir le sol, le cadre ou la voûte.

Au beffroi, l’aile basse du papillon pouvait traverser la scène de 4,3 cm. La hauteur de projection tient désormais compte de la descente de l’aile. Le second contrôle des trois types de corps sur 80 spécimens a couvert 12 960 poses et 212 766 780 sommets sans contact interdit avec la scène, la cire ou les cloches.

```sh
cd web
ids=DLC05-A1,DLC05-A6,DLC07-A5,DLC07-A6,INS-103,INS-107,ONI-102
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
node belfry-audit.mjs --rig=flying,serpentine,quadruped --dense
```

## Dix-sept familles sur huit appuis

La [charpente](../../web/src/weavers.js) et les [carapaces](../../web/src/elytra.js) séparent l’abdomen, la prise et la marche. La mante déplie ses faucilles, la cigale ouvre ses élytres et la fileuse tend ses fils. L’horlogère porte deux aiguilles et trois rouages. Les variantes à dard portent une chaîne de six segments solidaires de l’abdomen. Chaque pied se verrouille pendant son appui, y compris au demi-tour. Le geste de prise garde les poignets sous les yeux du groupe central.

Les [trois tests](../../web/test_weavers.js) suivent les 153 appels, les huit genoux, la continuité du dard et les passages entre trois niveaux de détail. Les [marches](../../web/test_stilt.js) couvrent les virages dans les deux enclos. Aux tailles extrêmes, le contrôle a compté 4 974 vérifications d’attaches et 1 658 contacts. Le passage dense couvre 29 376 poses et 9 792 contrôles d’appui. Après correction de la hauteur de l’acarien et de l’approche des pinces, aucune traversée des limites et aucune occultation sur les 26 112 rayons de face. Le passage des 38 spécimens du beffroi couvre 6 156 poses.

```sh
cd web
ids=INS-101,INS-102,INS-104,INS-106,INS-108,INS-109,INS-110,ARA-102,ARA-103,ARA-104,ARA-105,ARA-106,ARA-107,ARA-108,ARA-109,ARA-110,MIN-103
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
node belfry-audit.mjs --rig=arachnid --dense
```

Les [soies](../../web/src/bristles.js) de la mygale et du solifuge prennent racine sur les triangles des pattes et de l’abdomen. Chaque surface reçoit des brins en proportion de son aire. Les 5 655 brins de chaque animal donnent 1 528 poils de garde à distance. Le changement de détail conserve les deux racines et la pointe de chaque brin retenu, avec les poids des os de la patte. Le second contrôle des deux espèces couvre 105 077 952 sommets sur 3 456 poses.

## Dix-huit effigies de cuivre, de papier et de cire

Les [neuf biomécaniques](../../web/src/mechanisms.js) ont chacune une source de mouvement. Le troisième battement trahit le stress de la machine vivante. L’aiguille du manomètre suit la pression dans l’automate de cuivre. Les vérins se décalent au rythme de la pompe hydraulique. Les [neuf objets possédés](../../web/src/relic-shell.js) plient leurs éventails, agitent leurs mèches ou tendent leurs bandes. Les [finitions](../../web/src/effigy-finish.js) partagent un matériau par squelette. Les UV distinguent la cire, le papier, la céramique, le vitrail, les fils et le cuivre tourné.

Le [porteur](../../web/src/clockwork.js) conserve les deux ou quatre pieds du génome. Sans pied, il met un régulateur en rotation sous la coque. À l’essai sur les 36 combinaisons de marche, sept familles glissaient en virage. La limite du [vérin](../../web/src/stilt.js) se calcule maintenant à partir de la portée de ses deux bielles, de sa hauteur et de sa position de repos. Les 55 [essais de marche](../../web/test_stilt.js) passent aux deux tailles extrêmes et dans les deux enclos. Les [autres tests](../../web/test_effigies.js) incluent les 162 appels et la continuité des cinq maillons du câble. Le maximum relevé en portrait est de 60 maillages et 56 318 triangles.

Le passage dense couvre 31 104 poses et 473 043 024 sommets, dont 5 760 contrôles d’appui. Les 2 790 vérifications d’attaches, les 930 contacts et les 6 912 rayons du regard ont abouti sans erreur. Au beffroi, le test des 94 spécimens mécaniques couvre 15 228 poses.

```sh
cd web
ids=BIO-1,BIO-2,BIO-3,BIO-101,BIO-102,BIO-103,BIO-104,BIO-105,BIO-106,ART-102,ART-103,ART-104,ART-105,ART-106,ART-107,ART-108,ART-109,ART-110
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
node belfry-audit.mjs --rig=articulated_object --dense
```

## Racines, lames et dispersion des spores

Les [quinze silhouettes du sous-bois](../../web/src/undergrowth.js) rassemblent huit [espèces fongiques](../../web/src/mycelium.js) et sept [espèces végétales](../../web/src/grove.js). Les rhizomes ondulent sous le corps, les feuilles se plient avec leurs nervures et un insectivore ouvre deux mâchoires garnies de treize dents chacune. Le bord d’un chapeau et celui de sa face inférieure suivent la même courbe. [Cinq surfaces](../../web/src/botany.js) partagent un lot de rendu, avec transmission dans les feuilles et les lamelles fines. Le gradient de lumière suit la plante même lorsque le vent courbe le tronc.

Un test frontal a révélé que le chapeau, les polypores et les lèvres de l’essaim cachaient certains petits yeux. L’inclinaison du chapeau, l’ouverture de la collerette avant et la course de la lèvre supérieure dégagent le regard. Les 11 520 rayons des 30 sujets passent dans les trois niveaux de détail. Les [tests automatisés](../../web/test_wilds.js) couvrent aussi 135 appels et les transitions entre portrait, galerie et hall. Jusqu’à 53 maillages et 60 248 triangles sur les formes testées.

Les deux enclos passent les 25 920 poses et 456 545 808 sommets, les 2 562 vérifications d’attaches et les 854 contacts. Au beffroi, la hauteur du socle tient compte du flottement et du facteur d’agrandissement. Le colosse de lichen garde 2,9 cm de marge dans le cas le plus bas. Sur les 126 spécimens amorphes, les 20 412 poses ont respecté la scène et les cloches.

```sh
cd web
ids=FON-1,FON-2,VEG-1,VEG-2,FON-101,FON-102,FON-103,FON-104,FON-105,FON-106,VEG-101,VEG-103,VEG-104,VEG-105,VEG-106
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
node belfry-audit.mjs --rig=amorphous --dense
```

## Les dix habitants des fosses

Les [gueules](../../web/src/hadal.js) s’ouvrent autour d’une gorge qui porte la ration. Les dents de la baudroie et du grand avaleur se courbent vers l’intérieur. Le calmar et le nautile ont deux pièces de bec, des bras de prise et une couronne de filaments indépendante. Le [manteau](../../web/src/bathyal.js) du nautile suit une spirale logarithmique. Les panaches du gardien hydrothermal se rétractent sous la contrainte. Les neuf cloches du siphonophore et les onze anneaux du ver propagent une onde le long de leur chaîne.

Les groupes rigides confiés à [un squelette commun](../../web/src/limb-batch.js) gardent leurs propres pivots. Le corps et les points lumineux utilisent les mêmes os et au plus deux lots pour l’ensemble des pièces inscrites par racine avec `c.cluster(racine, pièce)`. Un maillage avec ses propres cibles de déformation, une paupière ou une jambe déjà pondérée reste en dehors de ce regroupement. La caméra lit la pose lors du cadrage. Les niveaux de détail conservent les poids. Chaque nouveau groupe emploie la même procédure, sans dessin propre à une espèce dans le moteur.

Sur les 30 variantes des [tests](../../web/test_hadal.js), le maximum est passé de 85 à 31 maillages opaques ou lumineux écrivant la profondeur, avec un maximum de 57 152 triangles avant et après. Le contrôle numérique d’une chaîne de onze articulations sur 24 instants compare 78 144 positions. L’écart maximal est de 0,000060 mm à l’arrondi supérieur. Les tests couvrent les 90 appels, 1 758 vérifications d’attaches, 586 contacts, 7 680 rayons du regard et 17 280 poses dans les deux enclos. Les 316 119 024 sommets testés avant et après le regroupement respectent les limites.

```sh
cd web
ids=ABY-101,ABY-102,ABY-103,ABY-104,ABY-105,ABY-106,ABY-107,ABY-108,ABY-109,ABY-110
node rig-audit.mjs --only="$ids"
node contact-audit.mjs --only="$ids" --dense
EYE_FRAMES=96 node gaze-audit.mjs ${ids//,/ }
node belfry-audit.mjs --rig=amorphous --dense
```
