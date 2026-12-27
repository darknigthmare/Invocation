# La lumière des verrières · Édition web 0.16.0

Dans **Paramètres**, choisir **Haute** et activer **Éclairage cinématique**. Les deux commandes qui suivent agissent indépendamment. **Ombres portées** règle l’assombrissement des surfaces. **Diffusion et rayons** règle la lumière visible dans l’air ou dans l’eau. Les préférences sont locales au navigateur. Les inventaires, les graines et les sauvegardes restent inchangés.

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

Pour les trois génomes de départ, graine **42**, les [modèles](../../web/src/creatures.js) conservent respectivement **14, 17 et 12 maillages** dans l’ordre du tableau. Les halos et les particules des repas sont comptés séparément. Le détail ajouté porte la géométrie à **49 736, 52 838 et 34 162 triangles** contre **47 048, 47 350 et 31 914** dans la version 0.15.0. Ces mesures décrivent les objets de la scène, sans prédire la cadence sur un appareil donné.

## La brisure du sceau

Les [42 éclats](../../web/src/seal-shards.js) occupent la passe de sol existante. Les rubans et les glyphes gardent chacun leur passe. La [manifestation](../../web/src/manifestation.js) utilise l’horloge commune de 3,6 secondes.

| Temps | État du cercle |
| --- | --- |
| Anticipation, de 0 à 0,55 s | Six pierres lumineuses se forment entre deux repères successifs du sceau. |
| Apparition, de 0,55 à 1,45 s | Le souffle incline les flammes proches sans déplacer les mèches. Les pierres se détachent entre 0,62 et 0,84 s, pivotent et suivent des arcs de hauteurs différentes. |
| Stabilisation, de 1,45 à 2,40 s | Chaque éclat retombe et effectue un seul rebond avec 24 % de sa vitesse verticale initiale. |
| Résidu, de 2,40 à 3,60 s | Les éclats se résorbent et les cierges reprennent leur mouvement ordinaire. |

La trajectoire est calculée à partir du temps écoulé et d’une pesanteur de 9,81 m/s². Elle reste identique après un saut d’image. Les éclats ne se heurtent pas entre eux. La disparition du sceau temporaire laisse le sol intact. Aucun dégât, objet à ramasser ou état de sauvegarde ne dépend de cet effet.

Les échos restaurés conservent la signature spectrale commune. Les autres espèces utilisent les motifs de leur famille sans les éclats. **Atténuer les éclats du cercle** réduit le gain des trois passes à 26 % et celui du souffle lumineux à 15 %. Désactiver le mouvement masque la manifestation. Depuis `web/`, exécuter `node --test test_guard_vfx.js test_manifestation.js test_creatures.js test_subsurface.js` pour contrôler les poses, les matériaux, les contacts, les budgets et les temps de chute.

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
