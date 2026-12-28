# La lumière des verrières · Édition web 0.18.0

Dans **Paramètres**, choisir **Haute** et activer **Éclairage cinématique**. Les cinq commandes qui suivent agissent indépendamment selon la qualité choisie. **Ombres portées** règle l’assombrissement des surfaces. **Diffusion et rayons** règle la lumière visible dans l’air ou dans l’eau. Les préférences sont locales au navigateur. Les inventaires, les graines et les sauvegardes restent inchangés.

## Quatre scènes pour voir la différence

1. **Sanctuaire.** Depuis le cercle, se décaler jusqu’à voir la rosace de biais. Passer de l’aube à midi avec l’horloge. Les traits bleus traversent la poussière selon la même pente que la tache du vitrail sur les dalles.
2. **Serre.** Regarder les arches depuis l’allée centrale. Désactiver les ombres, puis la diffusion. Les nervures de la verrière et le feuillage projettent leur silhouette sur le sol. La brume entre les plans répond à la distance et à la direction du regard.
3. **Volière.** Avec **Maj + N**, observer un papillon en portrait et le tourner lentement. Les reflets changent avec l’angle, les motifs pigmentés suivent l’aile. En contre-jour, la lumière passe plus facilement entre les nervures qu’à travers un ocelle.
4. **Marées.** Avec **F** hors du salon, doser le mélange et faire tourner la roue. Inverser le geste pendant que des gouttes sont en vol. Elles gardent la vitesse et la couleur acquises à leur départ. **Effets de mouvement** coupe ces projections. La réussite du rituel dépend des gestes et des ingrédients.

**F8** exporte une photo sans interface. La désactivation du mouvement permet de retrouver la même pose du papillon d’une capture à l’autre.

## Les trois résidents de la première garde

Commencer **La première garde** pour comparer les silhouettes dans la galerie. Dans le **Salon des murmures**, passer en portrait et guider le regard. Pour voir la brisure du sceau, invoquer ces mêmes espèces au cercle du sanctuaire. Les trois résidents du scénario occupent déjà leurs cellules à l’arrivée du joueur.

| Résident | À observer sur le modèle | Signature au cercle |
| --- | --- | --- |
| Diablotin INF-3 | Les doigts de l’aile et la membrane rouge se replient ensemble après le mouvement du poignet. Les nervures épaississent les zones qui transmettent le moins de lumière. | Deux éventails de braises s’ouvrent de part et d’autre des ailes. |
| Cerbère INF-4 | La collerette accompagne chaque mâchoire. Les quatre empreintes s’allègent tour à tour quand le résident patrouille. | Trois spirales montent vers les gueules. Celle du centre monte plus haut. |
| Fantôme SPE-1 | Les losanges brodés épousent les plis de la robe. L’ombre diffuse sous l’ourlet s’atténue quand le spectre s’élève. | Deux cadrans tournent en sens opposés derrière la capuche. |

Les [matériaux](../../web/src/watch-surface.js) distinguent peau, plaques, laiton, ivoire et étoffe par des zones de coordonnées UV. Les ornements sont intégrés aux maillages de leurs articulations. Un seul plan transparent par résident porte toutes ses ombres de contact. Ce calcul local reste disponible quand la carte d’ombres est désactivée. Le repli des ailes interpole les positions et les normales d’une seconde pose.

## Pelage, regard et appuis

Approcher la caméra du Cerbère et tourner autour de ses trois têtes. Chaque joue porte neuf mèches effilées réparties sur trois couches. Une seconde épaisseur descend sur le poitrail. Leur arête prend la lumière et les stries longitudinales s’estompent à distance. Les [reflets des yeux](../../web/src/creature-surface.js) glissent sur la cornée avec le point de vue. La paupière masque aussi le reflet à la fermeture. Ces deux sources de lumière simulées sont fixes par rapport à la caméra.

En patrouille, le Cerbère lève les pattes par diagonale. Le [solveur de cinématique inverse](../../web/src/creature-motion.js) calcule la position du genou à partir des longueurs de la cuisse et de la jambe. Les trois os pondèrent les sommets de la peau. La plante reste horizontale et son empreinte suit sa hauteur. L’appui au sol résiste à la rotation du tronc, puis cède si la cible s’éloigne de plus de 0,21 unité locale. Le gonflement des cuisses suit l’effort. La respiration déforme la cage thoracique des bipèdes et quadrupèdes organiques. Le sol de référence reste horizontal. Une pente ou une marche exigerait un sondage du terrain.

En dehors des six modèles emblématiques, les [marques d’espèce](../../web/src/heraldry.js) associent aux 352 profils restants une encre, un dessin et une fréquence. Comparer les flancs et le cercle de deux résidents apparentés. Le motif se répète selon les coordonnées des pièces de peau, des robes ou des coques mécaniques. Les plaques, l’ivoire, les membranes et les yeux restent lisibles. Ces variations partagent les mêmes bases anatomiques.

## Détail des maillages

Les [modèles](../../web/src/creatures.js) de **La première garde**, graine **42**, donnent les mesures ci-dessous. Le tableau compte les triangles indexés, plan de contact compris. Les halos et les particules des repas sont comptés séparément.

| Résident | Maillages | Détail complet | Intermédiaire | Réduit |
| --- | ---: | ---: | ---: | ---: |
| Diablotin INF-3 | 14 | 49 736 | 24 208 | 12 242 |
| Cerbère INF-4 | 17 | 53 510 | 27 038 | 14 990 |
| Fantôme SPE-1 | 12 | 34 162 | 16 970 | 8 358 |

Le [choix du détail](../../web/src/creature-detail.js) tient compte de la distance, du zoom et de la taille du résident. Deux seuils distincts pour l’approche et l’éloignement évitent les bascules répétées. À une qualité inférieure à 0,85, le niveau intermédiaire devient le plus fin disponible pendant le jeu. À 0,55 ou moins, le jeu emploie le niveau réduit. Une photo rétablit les sommets d’origine pour la capture.

Chaque variante est construite au premier usage. La réduction conserve les bords des îlots UV, les poids des os et les poses de déformation. Les nageoires et les rubans recalculés à chaque image gardent leur géométrie dynamique. Les variantes occupent de la mémoire jusqu’au retrait du résident. Le nombre de triangles ne suffit pas à prédire la cadence sur un appareil donné.

## La brisure du sceau

Les [42 éclats](../../web/src/seal-shards.js) occupent la passe de sol existante. Les rubans et les glyphes gardent chacun leur passe. La [manifestation](../../web/src/manifestation.js) utilise l’horloge commune de 3,6 secondes.

| Temps | État du cercle |
| --- | --- |
| Anticipation, de 0 à 0,55 s | Six pierres lumineuses se forment entre deux repères successifs du sceau. |
| Apparition, de 0,55 à 1,45 s | Le souffle incline les flammes proches sans déplacer les mèches. Les pierres se détachent entre 0,62 et 0,84 s, pivotent et suivent des arcs de hauteurs différentes. |
| Stabilisation, de 1,45 à 2,40 s | Chaque éclat retombe et effectue un seul rebond avec 24 % de sa vitesse verticale initiale. |
| Résidu, de 2,40 à 3,60 s | Les éclats se résorbent et les cierges reprennent leur mouvement ordinaire. |

La trajectoire est calculée à partir du temps écoulé et d’une pesanteur de 9,81 m/s². Elle reste identique après un saut d’image. Les éclats ne se heurtent pas entre eux. La disparition du sceau temporaire laisse le sol intact. Aucun dégât, objet à ramasser ou état de sauvegarde ne dépend de cet effet.

Les échos restaurés conservent la signature spectrale commune. Les autres espèces utilisent les motifs de leur famille sans les éclats. Pour les 352 profils marqués, la même encre colore aussi les lobes du cercle. **Atténuer les éclats du cercle** réduit le gain des trois passes à 26 % et celui du souffle lumineux à 15 %. Désactiver le mouvement masque la manifestation. Depuis `web/`, exécuter `node --test test_guard_vfx.js test_manifestation.js test_creatures.js test_subsurface.js` pour contrôler les poses, les matériaux, les contacts, les budgets et les temps de chute.

## Huit techniques, un seul chemin de rendu

| Technique | Usage dans le jeu |
| --- | --- |
| Albédo | La pierre avait déjà sa couleur de base. Sur les [ailes du papillon](../../web/src/butterfly.js), le pigment est désormais indépendant du temps et du regard. L’irisation est calculée séparément. |
| Instanciation GPU | Les écailles de l’éclosion, les bulles et le sas utilisaient déjà des instances. Un lot de triangles animé dans le vertex shader gère les nouvelles gouttes. |
| Cartographie des ombres | Une [caméra orthographique](../../web/src/light-field.js) enregistre la profondeur depuis la lumière. Neuf comparaisons par point récepteur adoucissent la limite de l’ombre. |
| Diffusion atmosphérique | [Le volume](../../web/src/scattering.js) utilise l’extinction de Beer-Lambert et une diffusion simple avec une phase de Rayleigh et un lobe dirigé de Henyey-Greenstein. La profondeur de la scène borne la distance intégrée. |
| Diffusion sous la surface | Les [membranes](../../web/src/subsurface.js) transmettent une partie de l’éclairage arrière selon l’absorption des pigments et l’épaisseur. La raie utilise sa section au repos. Les ailes du papillon, du dragon et des autres modèles ailés utilisent un masque et une épaisseur estimée. Les mutations métalliques sont exclues. |
| Gerbe de particules | Les [gouttes](../../web/src/spray.js) partent des dents de la roue. La pesanteur vaut 9,81 m/s². Un tampon circulaire de 60 groupes de trois gouttes limite leur nombre à 180. Durée maximale de 0,56 s. Un seul appel de dessin pendant la projection. |
| Rayons volumétriques | Chaque échantillon consulte la même carte que les ombres. Le sanctuaire limite les calculs au volume traversé par la rosace, échantillonne les couleurs du vitrail et intègre séparément sept faisceaux fins. La profondeur empêche les rayons lointains de recouvrir le premier plan. |
| Conversion filmique | [Three.js](../../web/src/scene.js) utilisait déjà ACES Filmic. L’[optique](../../web/src/optics.js) combine la scène, le volume et les halos en lumière linéaire avant la conversion filmique et la sortie sRGB. Le mode direct conserve ACES sur les matériaux compatibles. |

## Budget par image

| Qualité | Carte de profondeur | Échantillons du volume | Largeur et hauteur du volume |
| --- | --- | ---: | --- |
| Performance | Aucune | 0 | Aucune passe |
| Équilibrée | 512 × 512 | 8 | Un tiers de chaque dimension |
| Haute | 1 024 × 1 024 | 12 | La moitié de chaque dimension |
| Très haute | 1 536 × 1 536 | 16 | La moitié de chaque dimension |

- En **Adaptative**, le budget suit la résolution interne. Sans extension WebGL 2 `EXT_color_buffer_float`, au-delà de 4,5 millions de pixels ou au niveau minimal, le jeu libère les cibles et utilise le rendu direct. Le sanctuaire conserve alors les faisceaux simplifiés de l’édition précédente.
- Les ombres seules n’allouent aucun volume. Les rayons seuls ont toujours besoin de la carte de profondeur pour tester les obstacles. Les deux interrupteurs désactivés laissent les halos et la conversion filmique. La carte du sanctuaire vide reste réutilisable tant que le soleil et la résolution de la carte restent fixes.
- Les profils couvrent le sanctuaire, la serre, la crypte, les expéditions, la galerie, le salon, le sas, le Creuset, les Marées et la volière. La maquette, Myr en détail, le comptoir et le studio du comparateur gardent leur éclairage dédié.

## Limites et reprise des essais

Il s’agit d’une approximation temps réel avec une direction dominante par scène. Les ombres modulent la couleur composée, avec une atténuation réduite sur les hautes lumières. Les objets translucides, les halos et le ciel ne projettent pas d’ombre opaque. Les déformations calculées uniquement dans certains shaders décoratifs, comme le vent sur les feuilles, peuvent s’écarter de la silhouette de référence. Les tissus utilisent la transmission simple à travers des couches minces. La diffusion multiple dans un volume de peau épais reste à étudier.

Depuis `web/`, exécuter `npm test`, `npm run build` puis `python -B lighting_smoke.py` avec Chromium et Playwright. Le [rapport de validation](QA_MATRIX.md) sépare les vérifications WebGL 2 sous SwiftShader des mesures à faire sur carte graphique et sur téléphone. L’adaptation des matériaux et du brouillard dans Unreal Engine 5.6 reste un chantier distinct.

## Détail des résidents · 0.17.0

La [géométrie adaptative](../../web/src/creature-detail.js) maintient trois maillages pour les surfaces paramétrées. Le niveau complet sert de source. Les deux autres conservent les bords, les attributs de sommet et les cibles de déformation. Chaque niveau est produit à sa première utilisation. La taille apparente dans la caméra et la qualité interne fixent le seuil. Deux seuils de retour distincts évitent les bascules à chaque image. Le parcours ignore les groupes masqués. La photo retrouve les surfaces complètes et le jeu reprend le niveau courant après capture.

Les [zones de fourrure et la cornée](../../web/src/creature-surface.js) partagent les lots de dessin du visage et du poitrail. Les reflets de l’œil suivent la normale de la surface. Les [membres](../../web/src/creature-motion.js) conservent les longueurs des deux segments et visent un appui horizontal. Les variations de volume utilisent des normales propres aux cibles musculaires. Le banc couvre les bipèdes et les quadrupèdes sur sol horizontal. Les marches, les pentes et l’évitement entre résidents restent ouverts.

## Les eaux du Trèfle · 0.18.0

Pour examiner la lumière, ouvrir les paramètres et choisir la qualité **Haute**. Dans la crypte (**8**), regarder le vitrail depuis la passerelle. Dans la Volière (**Maj + N**), viser le reflet de la lune. Pour isoler chaque effet, conserver le cadrage, couper les mouvements et changer un seul réglage entre deux photos **F8**.

### Du relief aux reflets

Les deux cartes de 512 × 512 pixels utilisent le même [relief périodique](../../web/src/hall-art.js). La première porte les deux pentes de la normale, les variations de pigment et la hauteur. La seconde compare les hauteurs à trois distances pour dériver l’occlusion des cavités, la rugosité, la fraction de métal intact et la hauteur. Le [calcul de la matière](../../web/src/mineral.js) reconstruit les tangentes locales et combine une distribution GGX et un terme de Fresnel de Schlick. Les programmes du sanctuaire, de la crypte, de la Galerie, de la maquette de l’aile, du comptoir et du Salon des murmures les utilisent. Les teintes et paramètres dépendent du matériau. Les plantes de la serre ont une transmission approchée qui tient compte de l’orientation des feuilles. Les couches de fourrure, de peau et de cornée sont détaillées dans [les gestes des résidents](CREATURE_AI.md).

La [seconde caméra](../../web/src/planar.js) réfléchit le point de vue et son décalage quand une fiche est ouverte. Son plan de coupe élimine la géométrie sous la surface. Les canaux de la crypte partagent une seule image. Le sanctuaire, la Galerie, la serre et la Volière ont chacun leur propre plan. Une seule scène est rendue à la fois. Le reflet reste à demi-résolution au maximum. Son grand côté est limité à 640 pixels en Haute et 960 en Très haute. Les rides perturbent la lecture et des caustiques procédurales éclairent les fonds de la crypte et de la Volière. Ces caustiques approximent la concentration de la lumière par les vagues.

### Budget des effets

- **Reflets plans.** À partir du facteur de qualité 1, une passe supplémentaire est réservée aux pièces concernées. En Équilibrée ou sous le plan, le matériau reprend son reflet simplifié. La texture est détachée avant toute nouvelle passe de réflexion.
- **Occlusion ambiante.** Dix lectures du tampon de profondeur autour du pixel estiment les contacts proches. L’effet décroît entre 14 et 24 mètres et épargne les hautes lumières. Il ignore les objets hors champ. Le désactiver conserve les creux propres aux cartes de matière.
- **Ombres portées.** Quatre sondes évaluent l’éloignement du premier obstacle. Le filtre de pénombre utilise ensuite six ou douze comparaisons de profondeur selon la qualité.
- **Diffusion et rayons.** Le [bruit volumique](../../web/src/air-density.js) rassemble quatre octaves périodiques dans un volume de 32³ octets. La [brume](../../web/src/scattering.js) suit la hauteur du sol et le trajet de la lumière. Une seule diffusion est simulée. La texture est libérée avec le volume et ne dépend pas de la graine des résidents.
- **Halo des sources lumineuses.** Quatre réductions successives isolent les zones lumineuses avant la courbe ACES Filmic. Le halo peut aussi concerner un reflet intense. Sa désactivation évite les quatre dessins et conserve les tampons communs.

Le mode Performance, l’absence de cible HDR flottante ou une image de plus de 4,5 millions de pixels suspendent le traitement cinématique. Les réglages sont conservés. Depuis `web/`, lancer `node --test test_surfaces.js test_lighting.js`, puis après la compilation HTTP, `python -B surface_smoke.py`. Les essais couvrent les projections asymétriques, les replis, le retour aux réglages initiaux, le changement de définition et la désactivation séparée des effets. Les coûts en temps et en mémoire sur appareil physique restent à mesurer.

## Les voix de verre · 0.19.0

### Atelier des portraits

Depuis le **Grimoire**, ouvrir **Blasons**, choisir un archétype puis **Portrait en 3D**. La sélection respecte le pack et le filtre de ressource du blason. À l’accueil, le modèle est une étude de graine 42. En partie, la première créature présente de cet archétype prend sa place. L’étiquette du portrait les distingue. Un changement d’attitude dans l’atelier ne modifie aucun besoin du résident.

- Tourner le modèle par glissement ou avec les flèches. Approcher du regard avec la molette, le curseur ou le bouton en forme d’œil. Sur une tête sans yeux, le cadre suit le centre de la coiffe.
- Les touches **1**, **2** et **3** sélectionnent Aube, Clair de lune et Éclipse. Chaque source principale a sa propre direction et sa couleur. Un contre-jour révèle les reliefs du pelage et des ailes. La pièce utilise un environnement HDR synthétique en qualité Équilibrée ou supérieure avec le rendu cinématique.
- Choisir une des cinq attitudes, écouter sa voix, figer le mouvement et presser **F8**. Le PNG reprend le cadre choisi, sans interface et avec la géométrie complète. Le plafond de la photographie est de quatre millions de pixels. **Échap** revient au blason en cours.

### Gros plan des trois résidents

La [tuile d’épiderme](../../web/src/dermis.js) de 256 × 256 pixels est partagée. Les deux premiers canaux codent les pentes dans le repère tangent. Le troisième atténue les creux des pores et le quatrième modifie la rugosité. Les plaques, la soie, les bijoux et les mèches conservent leurs réponses de surface. Les variations d’épaisseur de la peau et la transmission sont des approximations locales.

Pour reproduire le contrôle, lancer la garde de la Galerie et chercher **INF-3**, **INF-4** et **SPE-1** dans les blasons. Comparer les trois éclairages à chaque fois. En passant d’Accueil à Jeu puis Vigilance, observer les points suivants.

| Sujet | Détail mobile | Contrôle du raccord |
| --- | --- | --- |
| Diablotin | La flexion du coude augmente le volume du biceps entre les insertions. | Le sourcil et la cornée suivent la même déformation. Les gemmes du torse accompagnent la respiration. |
| Cerbère | Les trois têtes inclinent différemment leurs oreilles et clignent indépendamment. | Chaque paire d’yeux partage une horloge. Les quatre touffes comprennent 1 044 brins fins sur 84 mèches principales. Les deux niveaux allégés gardent les mèches. |
| Spectre | Le voile et le cadran suivent le balancement. | La coiffe sans visage préserve le cadran. Le cadrage reste centré quand le modèle se penche. |

Le [banc de poses](../../web/test_portraits.js) vérifie les cibles de déformation, la conservation de la position des attaches, le partage des cartes, le déphasage des paupières, les trois incidences lumineuses et le cadrage. Les essais dans le navigateur vérifient l’accès au catalogue et à une partie, la voix coupée, l’export PNG et le retour aux blasons.

### Deux prises de mesure

Activer l’affichage des performances et ouvrir **Comparer les détails**. Chaque prise recrée le même sujet, effectue 12 images de préparation puis mesure 120 intervalles complets. La caméra s’éloigne et revient sur le sujet. La première prise impose la géométrie complète, la seconde utilise la distance et la qualité choisie. Le redimensionnement de la zone ou le masquage de l’onglet interrompt la mesure. L’export JSON inclut la définition, le niveau de chaque image, les intervalles en millisecondes et les statistiques du [chronomètre GPU](../../web/src/render-profile.js) si le navigateur l’autorise. Les temps d’envoi, du GPU et de présentation se recouvrent.

Depuis `web/`, exécuter `npm run build` puis `python -B portrait_smoke.py --benchmark`. Le parcours automatisé utilise une petite fenêtre. Pour comparer des appareils physiques, fixer les mêmes dimensions réelles du tampon, le même modèle, le même éclairage et les mêmes options, puis répéter après stabilisation de la température. Chromium avec SwiftShader vérifie le protocole et le nombre de triangles. La comparaison entre téléphone, GPU intégré et carte dédiée reste ouverte.

Relevé de contrôle du 27 décembre 2026 sur **INF-3**, graine 42, dans le parcours automatisé à 0,55 sous Chromium et SwiftShader. Les 120 intervalles complets de chaque prise ont été recalculés depuis le JSON. Les 28 appels de dessin sont identiques, avec 400 points d’encens. Les temps dépendent de la charge du serveur de test.

| Géométrie | Triangles par image | Médiane des intervalles | 95ᵉ centile | Médiane de la requête graphique |
| --- | ---: | ---: | ---: | ---: |
| Complète | 94 940 | 666,6 ms | 766,6 ms | 634,39 ms |
| Allégée | 58 632 | 383,3 ms | 450,0 ms | 361,57 ms |

### Reflets de proximité et lumière indirecte

Dans les réglages, activer **Éclairage cinématique** et choisir **Haute**, **Très haute** ou **Adaptative**. Au facteur 1 ou au-dessus, les deux [effets en espace écran](../../web/src/bounce.js) partagent un tampon à demi-largeur et demi-hauteur tant que l’image ne dépasse pas quatre millions de pixels. Le tampon est libéré quand les deux effets sont coupés. La demi-résolution est ramenée à la taille de l’écran par un filtrage sur neuf voisins pondérés par leur distance à la surface.

| Réglage | Haute | Très haute |
| --- | --- | --- |
| Lumière indirecte | 10 directions par point | 16 directions |
| Reflets de proximité | 20 pas maximum | 28 pas maximum |

Le premier effet estime un rebond diffus sur les surfaces voisines. Les normales sont reconstruites du côté appartenant à la même surface. L’orientation de la source et du récepteur, la distance et un test d’occultation à mi-chemin limitent le transfert de couleur. Le second suit un rayon réfléchi dans la profondeur visible, puis affine le croisement par cinq subdivisions. La [brillance du matériau](../../web/src/polish.js) est inscrite dans le canal alpha de la passe HDR opaque. Les créatures, les gravures, les vantaux du sas et les alliages des pièces renseignent ce canal. Les reflets plans de l’eau et du dallage conservent leur propre caméra. Un objet hors champ ou caché derrière le premier plan manque à ces deux estimations. Elles ne simulent qu’un seul rebond, et une surface mince peut manquer un rayon.

### Anticrénelage temporel

Le [filtre temporel](../../web/src/temporal.js) fonctionne à partir du facteur 1 avec mouvement et éclairage cinématique actifs, jusqu’à 3,4 millions de pixels. Il conserve trois surfaces RGBA16F de même résolution, environ 47,5 Mio supplémentaires à 1 920 × 1 080. Il déplace la projection sur huit positions sous-pixel et restitue la matrice originale avec son inverse après chaque image, même si le dessin échoue. Le rééchantillonnage cubique compare la profondeur des contributions de l’image précédente avec la profondeur attendue. Un voisinage de neuf pixels limite ensuite la luminance et la chrominance conservées. La courbe ACES et le grain restent à la sortie.

Une coupe, un changement de scène, de cadrage latéral, de définition ou de qualité annule l’accumulation. Une photo F8 et un portrait figé gardent la projection centrée. Le filtre suit la caméra et rejette les écarts de profondeur. Il ne dispose pas de vecteurs de vitesse par os ou pour les particules transparentes. Un mouvement à profondeur constante peut laisser une traînée.

Depuis `web/`, lancer `python -B optics_smoke.py` avec Chromium et Playwright pour rejouer la [mire](../../web/optics-lab.mjs). Sur le rendu logiciel WebGL 2, comparé à la moyenne de blocs de 4 × 4 pixels de la référence suréchantillonnée, l’écart quadratique moyen du canal rouge, exprimé par sa racine sur 255, passe de 29,58 à 9,46 à l’arrêt et de 29,58 à 17,48 en travelling. Le fond redécouvert et la coupe diffèrent d’au plus un niveau. Le PNG en pose fixe est contrôlé séparément dans la Volière.

Sur la dalle d’essai, 1 175 points devant un panneau rouge donnent un gain moyen de 6,50 niveaux de rouge et 0,16 de bleu pour le seul rebond diffus. Le reflet seul donne 152,80 niveaux de rouge et 8,67 de bleu. Pour le reflet, le gain tombe à zéro sur la finition mate. Quand la source est retirée ou quand le facteur de qualité vaut 0,8, les deux effets réunis ont un gain nul. Ces mesures décrivent la mire et sa géométrie. Les temps de rendu sur cartes graphiques physiques restent à relever. Les exports de profil incluent les effets demandés et les budgets effectivement sélectionnés dans `passes`.

## Le lac des Lanternes · 0.19

Depuis la passerelle du sas, regarder le lac entre les barreaux du garde-corps. La lune, les trois crêtes, les 155 flèches et les 25 arches apparaissent dans le reflet. Deux trains de vagues perturbent la projection. La vue réfléchie réserve sa couche au paysage et aux grandes structures de l’aile. Elle ignore les mains, le coffre et les particules proches. Les croisillons et les baies en ogive sont dessinés directement dans la matière des tours. L’identifiant d’instance est constant sur chaque triangle pour que la lumière ne scintille pas en tournant la tête.

En mode cinéma à partir de la qualité 1, **Reflets** active la caméra symétrique. Sur une même vue inclinée vers l’eau en 944 × 602, restreindre cette vue ramène le total de 512 846 à 339 280 triangles soumis sur l’image, ombres et composition comprises. Les fenêtres sont visibles dans l’eau à travers la rambarde. Sur le même pont en 406 × 700, qualité 0,55 et sans la caisse, la réduction des maillages passe de 205 876 à 107 964 triangles pour 28 appels. Le lac conserve alors ses vagues et son éclat lunaire sans deuxième caméra.

Les [contrôles](../../web/test_gantry.js) vérifient le masque de réflexion, le retour au détail complet et les matrices des 155 instances. Les mesures de rendu proviennent de Chromium avec SwiftShader. Elles ne préjugent pas du débit d’un appareil mobile.

## Deux directions artistiques

Depuis les paramètres, choisir **Lueurs** ou **Abîme**. Le [guide des deux rendus](ABIME.md) décrit les matières PBR, la météo, la diffusion atmosphérique, le ciel HDR, les options de caméra et les contrôles de réversibilité.
