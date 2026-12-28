# Deux lumières pour la même demeure

**Lueurs** conserve la direction d’origine. Pour explorer **Abîme**, ouvrir les paramètres depuis le titre ou la pause et choisir la seconde vignette. Le choix reste dans le navigateur. Les habitants, les résultats des recettes, les positions et les parties exportées sont indépendants du rendu.

**Abîme** propose un traitement photographique sombre de la pierre humide, des vitraux ternis, de la rouille et de la peau. La composition de chaque salle et les signes nécessaires aux énigmes restent reconnaissables. La scène est calculée en 3D pendant le jeu. L’illustration d’accueil ne sert jamais de substitut à une capture de jeu.

## Heure, climat et options d’affichage

L’horloge de la partie règle l’altitude du soleil et la couleur du ciel. Dans **Météo**, le réglage initial laisse Lueurs intact et active les fronts variables dans Abîme. Un même cycle donne le même temps après rechargement. L’horloge affiche la situation du moment et la prévision à cinq heures. On peut aussi imposer un ciel dégagé, de la brume, de la pluie, un orage ou de la neige dans les deux styles. La météo reste visuelle et sonore, sans conséquence sur l’économie.

| Effet | Fonctionnement et limites |
|---|---|
| Ciel | Deux panoramas HDR de jour et de nuit, diffusion de Rayleigh et de Mie, soleil et nuages. Les éclipses et les reliefs propres à chaque lieu restent visibles. |
| Nuages | Intégration dans une couche de bruit 3D entre 1,42 et 2,77 km. 7, 13 ou 22 échantillons selon la qualité, ombres internes dès 13. Le mode économique conserve le ciel simple. |
| Précipitations | Un lot de 1 152 à 8 192 particules au maximum selon la qualité. Le GPU détermine la position, la trajectoire, la turbulence, la taille et la transparence. Les salles fermées restent au sec. L’eau suit les vitres de la serre et ride la surface du bassin. |
| Matières | Six familles de surfaces, deux tableaux de textures et des cartes de relief indépendantes de la couleur. Les images font 256, 512 ou 768 pixels de côté en mémoire. La voûte, le jour et la nuit utilisent des panoramas à grande dynamique de 512 × 256 pixels. |
| Étalonnage | Transformation en lumière linéaire avant la courbe ACES. Les hautes lumières des bougies restent chaudes, les ombres prennent une teinte froide. |
| Flou de mouvement | Désactivé au départ. Six lectures guidées par la profondeur reproduisent le mouvement de caméra, dans une limite de 13 pixels. Le flou est coupé sur les photos, en pause, sans animations, après un changement de vue ou de taille et au-delà de quatre millions de pixels. Il ne suit pas le déplacement individuel des membres. |

Les [autres passes du moteur](LIGHTING.md) incluent ombres de contact, lumière volumique, halo des sources émissives, reflets plans, reflets de proximité et rebond diffus en espace écran. Les limites de résolution, les matériaux et la présence d’un plan d’eau déterminent les passes utiles à une image.

## Intégrer la prochaine salle

1. Passer par [la même optique](../../web/src/optics.js) pour le jeu, les portraits et les instruments. [Le gestionnaire](../../web/src/direction.js) garde le rendu d’origine pendant un chargement ou après une erreur. Au changement de style il annule la requête précédente.
2. Employer des matériaux physiques standard. [Le registre](../../web/src/abyss-engine.js) voit les nouveaux objets à leur première visite et conserve leurs programmes de peau, d’expression et de déformation. Le champ facultatif `material.userData.rock` distingue `stone`, `frame`, `wood`, `skin`, `bone` et `shell`. Pour préserver un indicateur graphique, utiliser `material.userData.untouched = true`.
3. Les programmes spécialisés peuvent réserver un bloc `#ifdef ABYSS_SURFACE` pour les cartes et `#ifdef ABYSS_WEATHER` pour le ciel. Garder la branche originale inchangée. Les bâtiments fermés n’accueillent aucune précipitation par défaut. Définir les abris et les zones extérieures de la nouvelle salle dans [le champ de particules](../../web/src/precipitation.js).
4. Utiliser [le chargement par destination](../../web/src/room-loader.js), les instances pour les éléments répétés et des volumes englobants adaptés au cadrage. Conserver les sources du reflet jusqu’à la fin des deux vues.
5. Contrôler une nouvelle scène à la lumière du jour et de nuit, puis comparer deux photos F8 à pose constante avant et après un aller-retour entre les deux styles. Vérifier la lisibilité des cibles, des textes et des couleurs indispensables au jeu.

## Fichiers et vérification

Les [relevés CC0 de Poly Haven](../../web/public/abime/CREDITS.txt) sont livrés avec le client. Aucune requête au fournisseur pendant le jeu. Pour les reconvertir depuis les fichiers 1K, installer ImageMagick, puis lancer `node web/bake-abime.mjs DOSSIER_SOURCE web/public/abime`. Pour chaque matière conserver les fichiers `diff`, `nor_gl`, `arm` et `disp` au format JPG et les trois panoramas au format Radiance HDR.

Depuis `web`, lancer `node --test test_abime.js test_lighting.js` puis `npm run build` et `python -B abyss_smoke.py` avec Chromium et Playwright. Le contrôle teste quatre dimensions de fenêtre et compare les octets du PNG et de la sauvegarde du sanctuaire à l’aller et au retour. Le 28 décembre 2026, l’aller-retour sous Chromium avec SwiftShader a conservé le même PNG et la même partie. Ce test ne mesure pas un téléphone physique.

## Écouter l’orage

La pluie se règle avec le volume d’ambiance. Deux nappes de bruit filtré et 657 impacts synthétisés sur une boucle irrégulière distinguent le métal, les vitres et la pierre. Dans la serre, la direction du regard modifie la position des gouttes. Les sons restent plus sourds dans la crypte qu’au bord de l’eau. La désactivation de la spatialisation recentre les deux canaux.

L’orage produit une variation lente de la lumière puis un grondement après 1,36 seconde. **Flashs atténués** supprime cette variation lumineuse. Le réglage sans mouvement et le mode Photo figent la lumière. Une légende d’ambiance laisse toujours la priorité aux indications d’action et de dialogue.

Depuis `web`, `python -B audio_smoke.py --weather Tempete.wav` produit un essai stéréo de 22 secondes à 48 kHz. Le contrôle compare les deux canaux à gauche et à droite, la pluie en extérieur et à couvert, le tonnerre, la neige et la coupure du volume d’ambiance.

## Le rebond hors champ

Dans Abîme, **Lumière indirecte** à partir de Haute ajoute un [volume de lumière diffuse](../../web/src/radiosity.js) au rebond de proximité en espace écran. Il est lié à la salle. Une source qui sort de l’image continue ainsi à éclairer le sol. Les visages, les matériaux physiques standard, le dallage du sanctuaire et la serre utilisent le même volume que la caméra réfléchie. Cette approximation WebGL 2 a ses propres limites. Elle ne contient aucun composant de Lumen d’Epic.

Le calcul teste la visibilité entre une source et les faces du sol, des murs et des obstacles déclarés. Après modulation par la couleur des surfaces, six ou neuf itérations propagent la lumière dans les cases libres. La texture 3D RGBA8 stocke la racine carrée de l’énergie et la fraction de voisinage obstrué. Les détails plus fins que la grille restent à la charge de l’occlusion ambiante et des cartes de matière. La grille ignore la géométrie des personnages. Les projecteurs contribuent comme des sources ponctuelles.

Par défaut un sol ouvert reçoit les sources ponctuelles des nouvelles scènes. Pour une salle fermée, renseigner `scene.userData.diffusion` comme dans [le sanctuaire](../../web/src/hall-surface.js). Les limites `lower` et `upper` sont deux coins en mètres. Chaque obstacle dans `blocks` fournit six coordonnées, minimum puis maximum. Augmenter `revision` après déplacement d’une paroi. Les sources émissives faisant partie des décors groupés rejoignent `fixtures`. Un seul volume par vue est conservé. La désactivation de l’effet libère sa texture.

**Mesure du 28 décembre 2026.** Le laboratoire de rendu instancie le sanctuaire et ses 55 sources fixes et alterne la puissance du rituel. Quatre changements de chauffe précèdent les 25 mesures. L’empreinte ci-dessous est celle de la texture, hors tableaux de travail sur le processeur.

| Qualité | Cases | Texture | Premier calcul | Médiane des mises à jour | 95ᵉ percentile |
|---|---:|---:|---:|---:|---:|
| Haute | 4 896 | 19 584 octets | 25,9 ms | 0,1 ms | 0,2 ms |
| Très haute | 12 144 | 48 576 octets | 42,0 ms | 0,6 ms | 0,8 ms |

Ces durées proviennent d’un passage sous Chromium avec SwiftShader dans le conteneur. Elles concernent uniquement le travail du processeur sur le volume. Une lampe fixe qui change de couleur ou d’intensité réutilise ses trajets. Les contrôles comparent 42 états au calcul intégral avec un écart maximal admis de 1 sur 255. Un autre contrôle ferme une cloison, ouvre une porte, puis retire la cloison. L’énergie transmise côté opposé est nulle dans le premier cas et augmente ensuite.

Depuis `web`, `python -B optics_smoke.py` mesure aussi le flou sur une mire en mouvement, vérifie son absence sur une photo et contrôle les reflets, le rebond de proximité et la restauration des matrices de caméra.

## Détails de proximité

Le sanctuaire ajoute à Abîme des grappes de bougies coulées, des chaînes à maillons alternés et des racines sur les chapelles. Dans la chambre sous-marine, un dépôt irisé, des balanes, du basalte et des algues suivent la position de la valve. Le corail, la charnière et les reflets restent derrière le plateau.

Le [chargement par zones](../../web/src/sectors.js) sépare trois décisions.

- Le module graphique est demandé lors de l’activation du style. Les salles optionnelles gardent leur propre chargement à la première visite.
- La caméra et son reflet sélectionnent les volumes utiles. Un constructeur ne produit sa géométrie qu’au premier passage. Les volumes doivent englober toute la course d’un objet animé. Les formes et les matériaux communs sont réutilisés.
- Les objets répétés utilisent des lots instanciés. Les seuils de détail diffèrent à l’aller et au retour pour éviter les basculements répétés. Une zone hors champ devient invisible immédiatement. Ses tampons sont libérés après 65 images hors champ ou dès qu’elle est trop éloignée. Changer de pièce libère également les ressources partagées.

Le navigateur fournit les fichiers à la demande. Les zones ne téléchargent aucune texture supplémentaire à chaque mouvement. Pour une nouvelle salle, déclarer les volumes dans le constructeur de décor, choisir la hauteur du miroir éventuel, puis enregistrer le constructeur dans [le moteur de style](../../web/src/abyss-engine.js). Le relevé de performances distingue zones visibles, résidentes, détaillées et nombre d’objets proposés au rendu. Le pilote peut encore écarter des lots entiers.

Les [tests des zones](../../web/test_sectors.js) simulent un demi-tour, un objet visible uniquement dans l’eau et l’éviction après sortie du champ. Ils vérifient les matrices d’instance, la géométrie des deux niveaux et la profondeur du décor de la Chambre de nacre.

### Peau, cornée et lumière parasite

Le [registre de matériaux](../../web/src/abyss-engine.js) reconnaît aussi les cornées et les halos d’un résident apparu pendant la partie. Les yeux lisent la voûte dans la direction du reflet. La pupille, les paupières et le décalage d’attention restent liés à la pose du résident. La lueur additive près de l’œil passe à 9,3 % de son opacité. Sur la peau, le motif de lignée colore de petites marbrures attachées à la surface au repos. Sur les nouveaux quadrupèdes à peau organique, chaque écaille assombrit ses bords, incline sa normale et polit son centre. Le relief disparaît progressivement sous le seuil d’échantillonnage.

Les [tests des reptiles](../../web/test_reptiles.js) vérifient la restauration des programmes de peau, cornée et halo. Les portraits gardent leurs formes et leur comportement en passant d’une direction artistique à l’autre. La mise au point et les sources sont communes. Le réalisme des proportions, de la peau et de l’éclairage s’apprécie sur images dans chaque scène.
