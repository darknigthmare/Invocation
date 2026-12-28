# Audio et effets visuels
Chaque manifestation possède quatre phases : anticipation, apparition, stabilisation, résidu. Définir événements synchronisés avec animation, éclairage, audio, particules, caméra et physique. Les effets ne déterminent pas seuls la réussite du rituel.
Signatures : cosmique distorsion et nappes graves ; infernal braises et chaleur ; spectral transparence et murmures ; nécrobiologie pulsations organiques ; cyber glitch et synthèse ; kawaii adulte scintillements stylisés ; Chibi rebonds et sons de mascotte ; Joke contraste comique.
Voix procédurales : bibliothèque originale de couches souffle, tonalité, texture, intensité, distance. Pas de clonage non autorisé. Sous-titres pour indices sonores importants.
Budgets par pièce et distance : limiter particules, lumières dynamiques, sources audio et decals. Pooling, LOD, culling, durée de vie. Réglages flash, mouvement, gore, volume, jumpscares. Alternatives neutres pour chaque effet filtrable.
Tests : synchronisation, saturation audio, 10 manifestations successives, interruption, sauvegarde, accessibilité, filtrage et profilage.

## Les quatre temps du cercle · 0.15.0

Dans le sanctuaire, le serveur ou le moteur autonome confirme d’abord l’invocation, l’hybridation, l’éclosion de la nurserie ou le retour d’un écho. Le [client](../../web/src/scene.js) montre ensuite le résultat. Cette séquence ne réserve aucun ingrédient, ne change pas la graine et ne peut pas faire échouer le rituel.

| Temps depuis la confirmation | Repère du HUD | Ce que le joueur voit |
| --- | --- | --- |
| 0 à 0,55 s | Anticipation | La première pierre s’allume et les traits du cercle se forment. |
| 0,55 à 1,45 s | Apparition | La silhouette grandit entre les rubans. L’éclat culmine vers 0,82 s. |
| 1,45 à 2,40 s | Stabilisation | Le modèle est à taille normale. La troisième pierre s’allume et l’éclairage décroît. |
| 2,40 à 3,60 s | Résidu | Les dernières particules se dispersent et la lumière de la salle reprend le dessus. |

**Interruption.** Le joueur peut transférer l’individu immédiatement. Changer de pièce, ouvrir un panneau ou perdre le focus coupe les effets. À l’écran, si une image très tardive devait supprimer une annonce ou la laisser moins de 400 ms, la présentation ralentit pour donner le temps de la lire. L’horloge ne lance jamais plusieurs sons de phase sur la même image. La simulation, le transfert et la sauvegarde restent disponibles immédiatement. L’[horloge](../../web/src/ritual-clock.js) ne s’enregistre pas dans les sauvegardes. Les naissances du Creuset, des Marées et de la Volière conservent leurs propres séquences.

### Signatures et budgets

| Signature | Affectation au cercle | Motifs visuels et sonores |
| --- | --- | --- |
| Infernale | INF, DLC05 | Chaleur, braises et grondement |
| Spectrale | SPE et échos restaurés | Voiles translucides et souffle filtré |
| Cosmique | COS, DLC06 | Spirales et onde grave |
| Organique | NEC et formes vivantes sans signature dédiée | Pulsations et fibres |
| Mécanique | CYB, BIO, ART, DLC09 et autres objets articulés | Segments, impulsions et verrous |
| Kawaii adulte | KAW, DLC07 | Cristaux et tintements |
| Chibi | CHI, DLC08 | Rebond et pépiement |
| Joke | JOK, DLC10 | Confettis, chute et ressort |

Les huit signatures partagent les mêmes [trois passes](../../web/src/manifestation.js) et la même texture de glyphes. La couleur de base reste liée à la morphologie. Le bruit audio est partagé entre les voix et l’ambiance. [Le mélangeur](../../web/src/sound.js) limite les effets courants à 24 sources, réserve séparément le pouls du sas et limite le signal en sortie. [La synthèse](../../web/src/foley.js) couvre 32 temps et 15 gestes ou alertes. Le souffle spectral ne contient aucune voix enregistrée.

**Options.** L’atténuation limite le facteur de la lampe à 15 % du maximum et le gain des trois passes à 26 %. Ces valeurs décrivent les réglages du rendu. Elles ne sont pas une mesure de luminance de l’écran ni une garantie médicale. Sans mouvement, le modèle apparaît directement à sa taille finale, sans ces trois passes ni lampe de manifestation. [Les légendes](../../web/src/feedback.js) restent disponibles quand le son est coupé.

À la sortie de la 0.15, le [nœud Unreal](../../unreal/README.md) couvrait uniquement l’horloge. Les dialogues procéduraux, l’occlusion des sons et les réactions physiques aux particules restaient à travailler.

## Son · La résonance des salles · 0.16.0

Dans **Paramètres**, activez **Son 3D et réverbération** et jouez au casque. Approchez du cercle par le côté, regardez le résident puis passez devant lui. La [caméra de la scène](../../web/src/scene.js) fournit la position de l’auditeur, sa direction et sa verticale. Dans le hall, le son suit le résident, le présentoir ou la station visée selon l’activité. Les autres salles utilisent leur centre sonore. Un appel de jeu peut aussi fixer une source à un point du monde.

- **Direction et distance.** Le [moteur acoustique](../../web/src/acoustics.js) actualise l’écoute au plus 30 fois par seconde. Chaque émetteur partage un nœud Web Audio HRTF entre les couches d’un même geste. L’atténuation inverse commence à 2,8 unités, avec un facteur de 0,63. Les clics d’interface, les pas du joueur et les alarmes restent proches. Les battements du sas conservent leurs deux côtés, indépendamment de la caméra.
- **Réflexions.** Les quatorze ambiances ont des réponses impulsionnelles stéréo synthétiques. La première réflexion arrive après 8 ms dans la serre et 33 ms dans la crypte. Les durées de décroissance visées y sont respectivement de 0,29 et 1,52 s. Un seul convolueur diffuse les effets de la pièce. Les changements de salle, l’interruption d’une invocation et la mise en sourdine interrompent aussi les résonances.
- **Air et lumière.** Deux oscillateurs de contrôle modulent le souffle filtré et le déplacement latéral d’une seconde bande. La luminosité du cycle change le timbre et le niveau de cette bande. Les deux couches partagent la boucle de bruit de six secondes. Leurs réglages passent par **Ambiance**. **Effets sonores** règle les gestes et leurs réflexions.
- **Repli et limites.** Désactiver le son 3D conserve le mixage stéréo des gestes. Un navigateur sans écoute spatiale compatible utilise aussi ce mode. Les sous-titres restent lisibles même sans Web Audio. La page masquée coupe le mixage et annule les sons en attente. Le budget reste de 24 sources d’action et 16 pulsations réservées, avec au plus une source spatiale mobile et trois points fixes simultanés. Au-delà, les gestes partagent le point mobile. La réponse de la pièce est calculée au premier effet spatialisé. Dans la 0.16, les murs n’intervenaient pas dans le calcul.

### Contrôles reproductibles du son

Depuis `web/`, exécuter `node --test test_foley.js test_acoustics.js` puis `python -B audio_smoke.py` avec Playwright et Chromium. L’option `--wav ecoute.wav` produit une démonstration stéréo en 48 kHz. Elle traverse le hall, la serre, la crypte et les Marées toutes les 5,5 secondes. Le [scénario](../../web/audio_smoke.py) rend les modules réels dans un `OfflineAudioContext`, sans carte son. Il mesure les deux canaux avant et après rotation, l’atténuation, les fins de réverbération, le repli stéréo, l’interruption, les volumes, le pouls et la reprise.

Lors de l’essai sous Chromium, le niveau efficace du déclic a diminué d’un facteur 4,6 entre 2 et 18 unités. La crête est restée à 0,838 ou moins pendant 60 déclenchements simultanés. Les coupures ont produit un silence numérique. Les valeurs de bruit varient entre les essais. L’écoute sur casques et enceintes, le coût sur l’appareil cible et la reproduction dans Unreal Engine restent à vérifier.

## Son · La relève des Veilleurs · 0.17.0

### Les appels des résidents

Démarrer **La première garde**, puis nourrir un résident, jouer avec lui et lui proposer du repos. Refaire ces gestes avec les deux autres pensionnaires. Pour suivre leurs réponses sans son, activer **Sous-titres des effets**. Le [texte de la réaction](../../web/src/feedback.js) accompagne aussi la phase d’apparition du cercle.

Les [voix synthétiques](../../web/src/resident-voice.js) sont des appels non verbaux. Le bipède glapit, le quadrupède gronde, la forme flottante soupire et la volante pépie. Le serpent siffle, l’arachnide crisse, la forme amorphe gargouille et l’objet articulé cliquette. Chaque morphologie peut répondre à neuf événements. L’apparition, le salut, le repas, le jeu, le soin, le repos, le transfert, l’alerte et l’éclosion modifient la hauteur, le nombre d’expirations, la durée et l’intensité du son.

- La famille et la graine conservée dans la sauvegarde déterminent le registre, deux résonances du conduit vocal, la vitesse des fluctuations et le souffle. La stabilité module le tremblement. Le stress agit sur la hauteur et la rugosité, l’énergie sur la durée et le niveau, la confiance sur le niveau. Un changement de nom conserve le timbre.
- Le navigateur synthétise chaque appel en mono à 24 kHz. Une table d’onde, du bruit déterministe et deux filtres résonants alimentent une seule source par appel. Le mélangeur garde les huit derniers sons distincts en mémoire. Un appel commence 79 ms après le geste. Deux départs sont espacés d’au moins 150 ms.
- Les voix et contacts partagent les 24 sources des effets et passent par les mêmes contrôles de volume, de spatialisation et d’interruption. Le pouls du sas, les alertes et les commandes gardent leurs propres repères. Les appels ne changent aucun état de jeu.

### Ce qui sépare la source de l’auditeur

Les [contacts](../../web/src/impacts.js) ont six matières. La pierre, le bois, le verre, le métal et le sceau associent un bruit d’attaque à des résonances de durées différentes. Le sceau ajoute deux éclats retardés. L’eau superpose un jet et trois bulles. La force détermine le niveau, la durée et la proportion d’aigus. Le mélangeur accepte un contact par matière toutes les 36 ms au plus.

Dans le hall, le [calcul d’occlusion](../../web/src/acoustics.js) teste le segment entre l’auditeur et chaque émetteur contre les deux cloisons de pierre et les six piles de la [nef](../../web/src/hall.js). L’accès à l’habitat reste ouvert. Au bord d’une pile, l’atténuation varie avec la profondeur du passage. En pleine obstruction, un filtre passe-bas descend à 820 Hz et le gain cible passe à 31 %. La transition suit une constante de temps de 35 ms. Le champ réverbéré reçoit lui aussi le son filtré. Les autres salles, les meubles, la diffraction aux ouvertures et les réflexions sur chaque obstacle restent hors de ce calcul.

### Vérifier et écouter

Depuis `web/`, exécuter `node --test test_foley.js test_acoustics.js` puis `python -B audio_smoke.py --voices Voix-du-hall.wav`. Les 15 tests Node ont réussi, dont la synthèse des 72 couples morphologie et réaction, la reprise d’une graine, les contacts, l’obstruction des points fixes et mobiles et l’arrêt avant la première expiration. Dans le [rendu Chromium](../../web/audio_smoke.py), l’appel d’alerte à six unités de distance a donné un niveau efficace de 0,0290 à gauche, puis 0,0084 derrière une cloison et 0,0290 après retour. Cette mesure concerne le signal numérique d’un appel. Le matériel d’écoute reste à tester.

L’aperçu de 24 s en stéréo à 48 kHz fait entendre les huit salutations jusqu’à 10 s. Suivent le repas, le soin et le jeu d’un diablotin, puis le jeu d’un deuxième individu. À 14,55 s commencent les six contacts. À 19,25 s, le même appel retentit en vue directe, derrière la cloison et de nouveau à découvert. La banque [Unreal](../../unreal/MANIFESTATION.md) conserve les 32 sons originaux des phases du cercle, vérifiés hors moteur. Les voix et impacts de cette section restent propres à la version web.

## La Galerie après la rupture · 0.18.0

Dans **La première garde**, laisser passer trois heures avant d’isoler la faille spectrale. Une rupture fait céder le châssis avec la vitre. Dans la [fiche de la cellule](../../web/src/gallery.js), suivre **Socle**, **Bois** puis **Arche**. Chacun des trois signes du sceau remet en place une partie de la structure. Une erreur répercute sur les trois matières la perte de progression du sceau. Une isolation à temps épargne le châssis.

- Les [trois encadrements](../../web/src/framing.js) partagent un maillage de 3 780 triangles. Chaque baie comporte huit blocs de socle, 32 morceaux de chêne et 23 voussoirs en plus des 96 triangles du vitrage. Le shader calcule la chute, la rotation et un rebond de 160 ms pour la pierre ou de 290 ms pour le bois. Un second dessin réunit les nuages de poussière, avec 90 points par baie durant la rupture. La simulation ne calcule ni les collisions entre les fragments, ni celles avec les résidents.
- L’[état du vitrage](../../web/src/pane-fall.js) pilote aussi le bois et la pierre. Au chargement, le châssis reprend la progression du sceau sans rejouer le choc. La réduction des mouvements place immédiatement les éléments et supprime la poussière.
- Trois [bruitages synthétiques](../../web/src/impacts.js) complètent le verre. Le bois craque au niveau des montants, la pierre frappe le sol 440 ms plus tard et chaque réparation verrouille la bande à sa hauteur. Avec les mouvements réduits, la pierre accompagne directement le bois. Ces sons partagent les réglages et le plafond des effets.

### Prévoir l’intervention de Myr

Dans la fiche **Myr** de l’aile, activer la ronde et choisir **Prévision**. La [planification](../../prototype/world.py) relève la première échéance à laquelle le nombre d’alertes atteint le nombre d’heures disponibles. Parmi les cellules à protéger d’ici là, Myr privilégie la plus faible marge. Elle soustrait le stress et la contamination de l’énergie, puis retire 30 points en cas de panne.

Si le renfort est autorisé, Éclat intervient quand une échéance dépasse la capacité de Myr ou quand la relève demande encore une première intervention en duo. Une deuxième isolation réussie dans l’heure consomme un cristal abyssal. La Galerie et la fiche de Myr annoncent les intervenants à partir du même calcul. Tout geste manuel peut modifier le prochain départ. Le joueur reste responsable des symboles.

### Reproduire les essais

Depuis `prototype/`, lancer `python -B -m unittest test_forecast test_relief`. Les douze tests incluent les 27 combinaisons de trois échéances sur trois heures, l’économie des cristaux et la relève. Depuis `web/`, lancer `node --test test_framing.js test_relief.js test_foley.js test_acoustics.js` pour les 23 contrôles de rendu, d’état et de son.

`python -B audio_smoke.py --frames Impact.wav` exporte 14 secondes en stéréo à 48 kHz. Après la chute et les trois réparations, à partir de 6,36 s, chaque bruitage se répète dans le hall, à découvert puis derrière une cloison. L’essai Chromium mesure une atténuation du niveau efficace d’un facteur compris entre 3,6 et 5,0 sur ces trois paires. L’occlusion concerne les obstacles du hall. Le vitrage de la Galerie n’occulte pas le son.

## 0.19 · Écouter à travers la vitre

Dans la galerie, ouvrir une cellule puis choisir **Sonder** pour frapper le verre ou son cadre et **Appeler** pour écouter son habitant. Les trois segments du vitrail reprennent le sceau de la partie. Le nom du matériau et la réponse restent écrits, y compris si le son est coupé. Ces essais ne modifient ni confiance, ni inventaire, ni horloge. Les occupants masqués ne répondent pas.

Pour chaque source, [le trajet acoustique](../../web/src/glass-sound.js) cherche le point où le segment jusqu’à l’auditeur traverse la parabole de la baie. La hauteur du cintre détermine la section traversée. Les hauteurs d’ouverture, la chute et la remontée des trois bandes viennent du [même état](../../web/src/pane-fall.js) que les 96 triangles de verre. Une source extérieure reste libre. Le montant en pierre assourdit davantage que le vitrage. Les trois émetteurs fixes et la voix suivie utilisent les nouvelles positions sur la même horloge que le casque.

En spatialisation, le verre frontal intact atténue le niveau, filtre les aigus à 2 680 Hz et renforce la bande de 680 Hz. Au niveau d’un montant, la coupure descend à 730 Hz. L’incidence et les bords des sections modulent le filtre progressivement. Chaque modification est lissée sur 35 ms, même si la caméra reste immobile. Ces valeurs sont des choix de mixage artistique.

Deux fronts ambrés ou turquoise et une traîne se propagent sur la courbure. La vapeur s’élève derrière la vitre, la frappe chasse des poussières côté visiteur et l’effondrement expulse un nuage au pied du socle. Le [volume](../../web/src/resonance.js) intègre six échantillons par rayon sur la corde d’une sphère, dans une texture de bruit 3D. Une seule passe instanciée suffit pour les 21 volumes de la travée. Elle disparaît à la fin de l’effet et reste désactivée en mouvement réduit. Aucune émission différée au changement de travée ou à la reprise d’une cellule déjà brisée.

### Reproduire le contrôle

Depuis `web/`, exécuter `node --test test_acoustics.js test_resonance.js` puis `python -B audio_smoke.py --glass Appels.wav`. La comparaison utilise le même appel de INS-105 dans un contexte Web Audio hors ligne à 24 kHz. Les quatre mesures de valeur efficace sur le canal gauche portent sur les 450 ms à partir de 110 ms après le déclenchement.

| Vitrage | Valeur efficace |
| --- | ---: |
| Intact | 0,010194 |
| Brisé | 0,020531 |
| Partie haute rétablie, passage libre en bas | 0,018430 |
| Entièrement rétabli | 0,010190 |

La différence entre le passage ouvert et la vitre entière vaut environ 6,08 dB. La troisième mesure isole le trajet par le bas. Le joueur répare en commençant par le socle. L’option `--glass` génère aussi une écoute de 14 s à 48 kHz avec une frappe, la brisure, les trois étapes de restauration et les deux cellules latérales. Ce relevé numérique ne mesure pas un casque physique.

## Laboratoire et carillon

Les [gestes de laboratoire](../../web/src/retort-sound.js) déclenchent un loquet, une ligne de bulles, le brassage ou les vibrations du métal. Le côté du robinet déplace les bulles dans l’image stéréo. Les quatre agrafes ont une attaque distincte. Sur le [carillon](CARILLON.md), la première frappe suit la cible du joueur et la seconde suit la cloche menacée. Les modes inharmoniques d’étain, de cuivre et d’argent se dissipent séparément.

Dans `web`, `python -B audio_smoke.py --instruments /tmp/instruments.wav` rend les effets de ces deux lieux à 48 kHz en stéréo pendant 18 secondes. Le contrôle vérifie quinze passages, l’orientation des deux robinets, la crête et le silence final. La crête observée dans Chromium est de 0,246 sur une échelle linéaire de 0 à 1. La perception sur haut-parleurs reste à évaluer.

Le [verre](../../web/src/retort-glass.js) borne le trajet réfracté entre deux parois et les deux extrémités du cylindre. La longueur immergée commande l’absorption lumineuse. Le ménisque, les bulles, les couches de liquide et le tourbillon suivent les volumes. Les caustiques du plan de travail et les reflets des fenêtres sont des approximations procédurales. Le mode de mouvement réduit affiche directement le niveau final.

## Standard des curiosités

Le [standard](STANDARD.md) combine deux timbres de sonnerie, deux crochets, un bruit de ligne et les retours du cadran. Le zéro produit dix impulsions. Le relais occupé vient de la droite et la sonnerie de la gauche. Les indices restent à l’écran. Les dix incidents ont chacun une série de figurines instanciées. Les particules suivent le fil puis montent autour du socle, avec 630 points en détail élevé, 192 au niveau économique et aucun en mouvements réduits.

Sous Chromium, `python -B audio_smoke.py --line /tmp/standard.wav --cabaret /tmp/cabaret.wav` a rendu respectivement 14 et 24 secondes de son stéréo à 48 kHz. Crêtes observées de 0,396 et 0,461 sur 1. Le premier extrait fait entendre une erreur puis un raccordement. Le second présente les quinze voix dans l’ordre du registre. Les deux contrôles vérifient le silence après coupure.

## Les voix de la Chambre de nacre

Ambre répond en quatre bulles serrées, Écume par un roulement plus grave de cinq bulles. Pendant une poussée, le son part de la colonne quittée et rejoint la colonne d’arrivée. La durée suit la distance de glisse. Un tintement supplémentaire signale la bonne cible. Le contre-courant, la vidange et l’ouverture de la coquille ont chacun leur enveloppe. Les sous-titres précisent la perle, la nature du choc et les appels.

`python -B web/audio_smoke.py --pearl /tmp/Nacre.wav` restitue 51 secondes en stéréo à 48 kHz. Les deux gardiennes ouvrent le montage, suivies de sept gestes et des salutations des 16 colonies MUT puis des 12 fiches DLC03. Le test vérifie les niveaux des 37 départs, la position des deux gardiennes, deux déplacements en sens contraires et le silence final. Crête mesurée de 0,3294 sur 1 dans Chromium. Les neuf réactions de chaque colonie font aussi l’objet de [tests de voix](../../web/test_tidepool.js).
