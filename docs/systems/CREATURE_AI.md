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
