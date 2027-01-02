# Abyssarium · Où en est la bible du jeu ?

**Version web 0.18.0 · Les eaux du Trèfle.** Ce bilan suit la [bible](GAME_DESIGN.md), le [prototype de référence](systems/PROTOTYPE_SPEC.md) et les [priorités de production](systems/PRODUCTION_ROADMAP.md). Les fonctionnalités jouables décrites ici concernent le client Three.js et sa simulation Python. Le [projet Unreal 5.6](../unreal/README.md) reste expérimental.

[Consulter les pourcentages, leurs dénominateurs et les priorités de la prochaine livraison](AVANCEMENT.md).

[Suivre les vingt systèmes et les six chantiers techniques](CHANTIERS.md).

**À essayer dans cette version.** Dans les Marées (**F**), saisissez la fiole et versez 50 ml. Lâchez-la, enregistrez puis reprenez. Les 3 ml renversés figurent au registre. Ramassez la fiole et tracez le Trèfle. Avec **U**, installez la Verrière.

**Pour défendre la Galerie.** Ouvrez la première garde et personnalisez une relève. Lancez une ronde avec Éclat pour isoler deux alertes ensemble. Rétablissez le courant puis terminez chaque sceau à la main.

**À écouter.** Au casque, marchez dans le sanctuaire puis la crypte. Changez de direction près du cercle. Dans le registre des paramètres, essayez la taille de texte **Très grand** et affectez une autre touche à **Interagir**. La première garde permet de comparer les trois morphologies retravaillées. [Le guide Unreal](../unreal/MANIFESTATION.md) sépare les sources de présentation des assets à créer et des tests à exécuter dans le moteur.

**Au sanctuaire.** Activez les sous-titres et le détail des besoins dans les paramètres. Lancez une invocation. Les quatre losanges suivent le son, le cercle et la croissance du modèle. Après le transfert, ouvrez les automates avec **B**. Choisissez un relais à une heure et coupez l’alimentation. Revenez dans le hall et vérifiez le délai sous l’alerte. Avancez d’une heure et consultez le registre.

## Un parcours pour découvrir les nouveautés

Le joueur peut s’absenter du sanctuaire à condition de prévoir ce qui va changer pendant son absence. Seize décisions permettent de tester cette idée dans une partie neuve.

1. **Profiter de la nuit.** Dans le menu, choisir **La demeure → Serre**. À 18 h, planter un lys de lune. Il fleurira à 22 h. Dans l’atelier, forger et équiper le Sablier des Veilles avec le stock initial. Planter un deuxième lys à la même heure. Après trois heures d’attente, celui-ci est prêt. Le premier a encore besoin d’une heure.
2. **Protéger un résident.** Invoquer un diablotin et le transférer dans l’enclos physique. Dans une cellule vide, installer un relais, couper le courant et avancer de trois heures. Le registre date la remise sous tension. Sans relais, la même panne dans une cellule occupée peut provoquer une évasion. Il faut réalimenter puis reconfiner le résident.
3. **Vérifier une hypothèse.** Invoquer un second individu avec une autre graine. Dans **Grimoire → Journal → Comparer en 3D**, faire pivoter les deux sujets, afficher uniquement leurs différences, puis prendre une photo avec F8. Refaire un rituel à l’identique reproduit le génome pour la même version du générateur. L’identité et le vécu restent propres à chaque individu.
4. **Préparer une éclosion.** Dans l’atelier, choisir un œuf de fantôme à 18 h. Après douze heures, les quatre heures d’obscurité sont acquises. Enregistrer et recharger. À 8 h, les deux heures de jour sont acquises aussi. Faire éclore le spécimen et le transférer dans une chambre spectrale.
5. **Restaurer une empreinte.** Avec **8**, descendre dans la crypte. Ouvrir le reliquaire avec **E**. Choisir le premier diablotin et faire coïncider les trois anneaux avec son empreinte. Consulter sa lignée avec **L** après la restauration et comparer l’écho à son original. Construire une seconde cellule de bipède si nécessaire.
6. **Choisir son prix.** Aller au comptoir avec **9**, puis appuyer sur **E**. Une commande de deux obsidiennes spectrales coûte 12 crédits au lieu de 16 au marché. Partir quatre heures ou avancer l’horloge. Ouvrir le coffre livré, vérifier les deux cabochons du couvercle, puis ranger les ingrédients. Réclamer 30 crédits avec **C**.
7. **Doser au cercle.** Depuis la réserve, choisir l’obsidienne et ouvrir la balance. Porter le poids cible à 30 g à gauche. Déposer 10 g à droite puis fermer avec **Échap**. Reprendre avec **V**, ajouter les 20 g manquants et confirmer. Le rituel contient maintenant trois unités de cet ingrédient.

8. **Tenir la garde.** Avec **0**, rejoindre la [galerie](systems/GALLERY.md). Choisir un résident et provoquer une faille. Isoler avant la troisième heure. Composer un signe puis quitter la cellule. Reprendre depuis le registre et terminer le sceau. Pour jouer immédiatement avec un diablotin, un fantôme et un cerbère, choisir **La première garde** dans le menu. Sauvegarder manuellement la partie actuelle avant ce nouveau départ.

9. **Déplacer une pièce.** Rejoindre [l’Aile de verre](systems/WING.md) avec **U**. Prendre une graine à la réserve et la planter au vivarium. Déplacer celui-ci en C3 sur les cristaux violets. Couper le courant au sas et attendre trois heures. La fleur conserve son stade. Rétablir le courant, attendre la floraison et récolter trois obsidiennes au lieu de deux. La veine se déplace en B1.

10. **Confier la veille à Myr.** Activer sa ronde dans l’aile. Provoquer une faille dans une cellule occupée de la galerie. Avancer d’une heure avec **T**. Myr a interrompu son trajet pour isoler la chambre et consigner son intervention. Saisir les trois signes pour terminer le travail.

11. **Tisser un lien.** Avec **O**, entrer dans le [Salon des murmures](systems/WHISPERS.md). Écouter le résident et rapprocher un talisman de son visage. Après trois accords, réclamer 55 crédits. Si ce résident s’échappe, le rappeler au cercle et choisir une cellule alimentée. Avec **F**, diriger son regard puis conserver un portrait avec **F8**.

12. **Interpréter à deux.** Avec **D** dans le salon, partager le clavier. Dans la première garde, le fantôme cherche du réconfort. J1 choisit le soleil avec **3**, J2 répond par le calme avec **←**. Si les choix concordent, le résident reçoit une seule proposition.

13. **Changer la naissance d’un dragon.** Avec **Y**, ouvrir le [Creuset astral](systems/CRUCIBLE.md). Incliner la fiole et relâcher à 60 ml. Relier les cinq étoiles de gauche à droite. Après l’invocation, encaisser 65 crédits et bâtir une volière pour 100 crédits. De retour au Creuset, choisir **Reproduire** et verser les 40 ml restants. Inverser le tracé. Comparer les tailles et les queues des deux dragons dans le grimoire.
14. **Démasquer le double.** Avec **X**, entrer dans le [Sas des doubles](systems/MIRROR.md). Choisir un résident et sa destination. Balayer les deux silhouettes au prisme, écouter les pulsations et retrouver le résident à partir de sa fiche. Accompagner le résident en quatre étapes. Le premier diagnostic reste dans le registre. Le contrat rapporte 75 crédits.
15. **Faire naître la raie spectrale.** Avec **F** hors du salon, entrer dans [Les Marées de verre](systems/TIDE.md). Choisir 30 ml d’ichor et faire quatre tours de roue. Dessiner un anneau et invoquer. Encaisser 85 crédits, bâtir un bassin pour 80 et installer la raie. Essayer un huit avec 70 ml d’ichor, puis une troisième robe avec 50 ml. Observer le banc et ouvrir l’atlas.

16. **Faire éclore une nuée.** Avec **Maj + N**, ouvrir [la Volière des songes](systems/DREAM.md). Tisser Lune, Soleil et Étoile de gauche à droite. Régler la lumière du premier nid sur Lune, Lune, Étoile puis Soleil, une heure à chaque étape. Faire éclore les trois papillons et sélectionner **Ballet**. Après un premier transfert en volière, ouvrir le carnet pour retrouver le nom brodé dans la soie.

Les seize repères du plan sont des accès rapides. Les stations du sanctuaire partagent la même salle. La serre, la crypte, le comptoir, la galerie, l’aile, le salon, le Creuset, le sas, la verrière sous-marine et la volière nocturne disposent de leurs propres espaces 3D. Les [commandes, recettes et délais](../web/README.md) servent de guide pour cette édition.

## Ce qui fonctionne et ce qui reste à approfondir

| Priorité et système | Disponible dans le jeu | Prochaine preuve attendue |
| --- | --- | --- |
| P0 · Manipulation | Balance, coffre, fiole graduée de 100 ml, chute et reprise. L’ichor et l’ectoplasme sont partagés avec le Creuset. | Étendre le même suivi de contenu aux récipients du laboratoire. |
| P0 · Tracé | Trois sceaux, couronne à cinq étoiles et trois motifs libres dans les Marées. Le Trèfle ouvre le cinquième feuillet. | Mesurer refus et confusions sur des dessins volontaires à la souris et au tactile. |
| P0 · Invocation | Affinités au cercle, couronne du dragon v6 et recette v7 de la raie. Mélange, brassage et signe influencent la naissance et le premier transfert. | Trois générations de bipèdes vérifiées. Étendre l’essai aux autres morphologies. |
| P0 · Créatures | Huit morphologies, six modèles emblématiques et 352 variantes paramétriques. Fourrure articulée du cerbère, expressions, repli et appuis sur relief des marcheurs. | Vérifier les croisements de plusieurs résidents, les ailes de dragon, les arachnides et les transitions entre niveaux de détail. |
| P0 · Confinement | Cellules par morphologie, alimentation, climat, reconfinement, rappel et sas à quatre étapes. Le premier transfert d’une raie applique sa pollution une seule fois. | Ajuster les appuis et le passage des ailes sur les plus grands gabarits. |
| P0 · Conservation | Sauvegarde automatique, trois manuelles, état précédent et transfert de parties autonomes. Reprise des enquêtes et du tracé libre à mi-geste après relâchement. | Tester une perte d’alimentation physique et un transfert entre appareils réels. |
| P1 · Incidents surnaturels | Failles par cellule, avertissement de trois heures, choc unique, éclats de verre et impacts sonores, isolement manuel et sceau persistant. Identification d’une imitation par son signe et son pouls, rapport individuel conservé. | Lier les apparitions à l’historique des failles et aux témoins de chaque aile. |
| Modes et récit | Départ classique ou première garde avec trois résidents, une lettre et trois objectifs. La relève ajoute huit départs combinant deux ou trois alertes, panne et réserve de cristaux. | Faire mesurer les écarts de difficulté lors de premières parties sans aide. |
| P1 · Atelier et ressources | Marché, 384 ingrédients, 52 recettes, trois essences végétales et trois reliques. La roue brasse 100 ml de deux liquides en proportions réglables. | Donner un geste propre aux autres machines de l’atelier. |
| P1 · Commandes et livraison | Cinq maisons, trois lots en parallèle. Achats groupés et transport de deux ou trois lots dans l’aile. Le chargement survit à la reprise. | Porter la caisse à la première personne et comparer le contenu après changement d’appareil. |
| P1 · Incubation et nurserie | Un œuf astral et trois chrysalides en parallèle. Prisme partagé, besoins lumineux distincts et éclosion manuelle. | Évaluer les stratégies des joueurs face à deux espèces aux besoins opposés. |
| P1 · Évolution | Mutation, hybridation, exploration des parents, ancêtres, enfants et échos. Les nouveaux hybrides conservent le cycle et les parents compatibles par caractère. Le journal distingue les mutations par âge. | Étendre la mesure des 112 hybrides aux sept autres morphologies. |
| P1 · Crypte | Une empreinte par résident, trois anneaux, projection et restauration d’un écho doté de sa propre mémoire. | Étudier des empreintes archivées après le départ d’un résident et leur conservation à long terme. |
| P1 · Progression | Dix études, vingt contrats et six rangs. Le premier papillon rapporte 95 crédits. Le carnet révèle quatre pages. | Équilibrer la durée et les dépenses de plusieurs parties complètes avant d’estimer une durée de campagne. |
| P1 · Architecture modulaire | Seize plans à trois pièces et 108 avec la Verrière. Les ponts guident le joueur et Myr. Le démontage protège les occupants et leur accès au sas. | Aménager les chemins d’un renfort indépendant de Myr. |
| P2 · Assistants et défense | Myr prévoit les échéances et compare les marges des cellules. Éclat peut isoler une seconde faille distincte la même heure contre un cristal. | Vérifier les conflits de trajet avec un second assistant autonome. |
| P2 · Automatisation | Seuils distincts par cellule pour le distributeur, le purificateur et le relais. Horloge commune, incidents classés par urgence, priorités de ronde et registre des 64 derniers événements. | Après les douze séries avec panne, confronter le relais automatique à des indisponibilités prolongées de l’aile. |
| P2 · Exploration | Trois dimensions aux plans distincts, ronde, nef et lacets. Navigation sur les ponts, Carrefour des feux, astrolabe, butin, retour et reprise de traversée. | Vérifier auprès de joueurs que chaque plan se reconnaît sans sa couleur, puis varier les énigmes. |
| Contenus et confort | Onze packs optionnels activables, désactivation réversible, réduction de mouvement, commandes tactiles, remappage, navigation à la manette standard, texte agrandi, contraste, résolution et particules adaptatives. | Fournir les variantes artistiques propres aux packs et les filtres par ressource. Tester manette, remappage et lisibilité avec des joueurs. |
| P3 · Coopération facultative | Dialogue partagé sur un écran. J1 choisit un talisman et J2 interprète le besoin. Une paire compatible déclenche une seule opération. | Tester une ressource épuisable et une déconnexion entre les deux choix sur des appareils distincts. |

Les 358 archétypes du catalogue, dont 212 du noyau, partagent huit modèles de base. Les 105 capacités ont un effet dans le [Carillon des dons](systems/CARILLON.md). Les résidents utilisent huit pouvoirs de soin en habitat. Le [catalogue](systems/CATALOGS.md) décrit les données de conception.

## Périmètre du bilan

Les vingt systèmes suivis disposent chacun d’au moins un parcours jouable. Cette liste regroupe les priorités du prototype. La production des modèles individuels, les interactions libres, la personnalisation au-delà des huit départs, le jeu en réseau et la campagne complète restent à développer.

## Qualité visuelle et validation

[Les quatre temps du cercle](systems/AUDIO_VFX.md) associent huit signatures sonores et visuelles aux invocations du sanctuaire. Les points de contrôle de l’horloge sont communs au HUD, à la lueur de la salle, à la taille apparente du résident et aux particules. Les autres stations conservent leurs mises en scène propres.

[La lumière des verrières](systems/LIGHTING.md) introduit les cartes d’ombres, la diffusion atmosphérique et les rayons occultés par les silhouettes. La lumière arrière traverse les membranes fines. Les gerbes de gouttes suivent la rotation de la roue. Le joueur peut régler les ombres et la diffusion séparément ou conserver le rendu direct.

Dans la volière, le prisme projette trois faisceaux colorés sur des supports de laiton. Les ocelles des papillons dessinent les signes du prisme. Leurs ailes se plient, les antennes suivent la tête et les rubans de la queue oscillent en vol. Le ballet réunit trois individus déjà créés, sans toucher à leur habitat.

Sous la verrière, les deux fioles graduées et les courants de la lentille montrent la composition du mélange. La membrane de la raie porte ses propres motifs lumineux et se plie pendant la nage. La vue de banc réunit jusqu’à trois raies invoquées. Cette chorégraphie n’affecte ni la capacité des cellules ni les besoins simulés.

Dans le sas, les deux silhouettes partagent le même modèle jusqu’au verdict. Le zoom permet de contrôler le signe et la pulsation sans dépendre de la couleur ou du son. Quand le masque apparaît, les vantaux s’écartent et le résident franchit le seuil. La lumière et l’ombre au sol accompagnent le passage.

Le Creuset domine une vallée de nuit entre deux têtes de dragon. La fiole tourne autour d’un réservoir sphérique dont la surface reste horizontale. Un filet rejoint la coupe qui descend à la manifestation. Le dragon possède un cou, une mâchoire, deux ou quatre ailes et une queue à sept articulations. Le joueur peut le faire pivoter et conserver un cliché sans interface. La verse et les membranes utilisent une animation paramétrique. La dynamique des fluides et la portance des ailes restent à étudier.

Le Salon des murmures place le résident devant un vitrail ailé entre deux bibliothèques. La lune, la plume et le soleil sont des objets 3D déplaçables. L’orientation de la tête, les pupilles ou la boussole du spectre révèlent ce qui attire son attention. Un refus provoque un recul et un accord un rapprochement. Le joueur peut isoler le visage dans le viseur.

La rosace, les vitraux, le métal patiné et les faisceaux de lumière servent de repères dans le sanctuaire. La verrière et les lanternes changent avec l’heure. Les fleurs passent du bouton à l’ouverture. Chaque relique a son propre modèle. Le studio de comparaison emploie une projection orthographique pour conserver une échelle commune.

L’Aile de verre est une maquette jouable. L’or repère votre position, les socles turquoise désignent les destinations possibles et l’améthyste marque la veine active. Le vitrail de Myr se déploie à chaque battement de ses ailes. Son portrait agrandi permet d’examiner l’œil central et les nervures dorées.

Dans la Galerie des Veilleurs, les trois vitrages gravés séparent les résidents. La lumière des socles indique l’occupation et la phase de la faille. Les signes de fermeture s’allument à mesure que le joueur reconstitue le sceau. Le premier épisode emploie les mêmes règles et le même registre que les expériences libres.

Au comptoir, la rosace représente la balance des marchands. Les cabochons du coffre indiquent la quantité du lot. La couleur varie selon la provenance et le produit. Au cercle rituel, deux plateaux suspendus réagissent au déséquilibre. Une indication textuelle complète le voyant du cadran.

Dans la crypte, les arches coupent la lumière des deux bas-côtés inondés. Les cercles gravés portent six symboles lisibles à leur sommet. La projection gagne en éclat à chaque alignement. La créature restaurée conserve un liseré froid qui permet de la reconnaître à côté de son original.

Sur matériel compatible, le rendu utilise des cibles HDR intermédiaires, des halos à plusieurs échelles et une conversion filmique vers l’écran. Le mode Performance coupe ce traitement. Les captures WebGL illustrent un prototype stylisé. Pour atteindre la [direction artistique cible](systems/ART_BIBLE.md), il reste à produire et valider les modèles individuels, les textures PBR, les niveaux de détail, les collisions et les animations de contact.

Les scénarios de [vérification](systems/QA_MATRIX.md) couvrent des parcours sous Chromium avec rendu logiciel. Le jalon M2 reste ouvert jusqu’au profilage sur une configuration cible. Aucun débit d’images sur GPU physique, test utilisateur ou résultat Unreal n’est déduit de ces essais.

## Édition autonome

La version Vercel exécute le moteur de simulation en Python dans un worker WebAssembly. La partie reste sur l’appareil. Pour changer de domaine, exporter son fichier de partie depuis le navigateur d’origine, puis ouvrir le fichier sur le nouveau site et confirmer la copie dans un emplacement manuel. Le jeu local conserve son serveur et sa clé. Le déploiement autonome, les anciennes sauvegardes locales et le projet Unreal ont des environnements distincts.
