# Abyssarium · Où en est la bible du jeu ?

**Version web 0.5.0 · La Crypte des Échos.** Ce bilan suit la [bible](GAME_DESIGN.md), le [prototype de référence](systems/PROTOTYPE_SPEC.md) et les [priorités de production](systems/PRODUCTION_ROADMAP.md). Les fonctionnalités jouables décrites ici concernent le client Three.js et sa simulation Python. Le [projet Unreal 5.6](../unreal/README.md) reste expérimental.

## Un parcours pour découvrir les nouveautés

Le joueur peut s’absenter du sanctuaire à condition de prévoir ce qui va changer pendant son absence. Cinq décisions permettent de tester cette idée dans une partie neuve.

1. **Profiter de la nuit.** Dans le menu, choisir **La demeure → Serre**. À 18 h, planter un lys de lune. Il fleurira à 22 h. Dans l’atelier, forger et équiper le Sablier des Veilles avec le stock initial. Planter un deuxième lys à la même heure. Après trois heures d’attente, celui-ci est prêt. Le premier a encore besoin d’une heure.
2. **Protéger un résident.** Invoquer un diablotin et le transférer dans l’enclos physique. Dans une cellule vide, installer un relais, couper le courant et avancer de trois heures. Le registre date la remise sous tension. Sans relais, la même panne dans une cellule occupée peut provoquer une évasion. Il faut réalimenter puis reconfiner le résident.
3. **Vérifier une hypothèse.** Invoquer un second individu avec une autre graine. Dans **Grimoire → Journal → Comparer en 3D**, faire pivoter les deux sujets, afficher uniquement leurs différences, puis prendre une photo avec F8. Refaire un rituel à l’identique reproduit le génome pour la même version du générateur. L’identité et le vécu restent propres à chaque individu.
4. **Préparer une éclosion.** Dans l’atelier, choisir un œuf de fantôme à 18 h. Après douze heures, les quatre heures d’obscurité sont acquises. Enregistrer et recharger. À 8 h, les deux heures de jour sont acquises aussi. Faire éclore le spécimen et le transférer dans une chambre spectrale.

5. **Restaurer une empreinte.** Avec **8**, descendre dans la crypte. Ouvrir le reliquaire avec **E**. Choisir le premier diablotin et faire coïncider les trois anneaux avec son empreinte. Consulter sa lignée avec **L** après la restauration et comparer l’écho à son original. Construire une seconde cellule de bipède si nécessaire.

Les huit repères du plan sont des accès rapides. Les stations du sanctuaire partagent la même salle. La serre et la crypte sont deux espaces 3D distincts. Les [commandes, recettes et délais](../web/README.md) servent de guide pour cette édition.

## Ce qui fonctionne et ce qui reste à approfondir

| Priorité et système | Disponible dans le jeu | Prochaine preuve attendue |
| --- | --- | --- |
| P0 · Manipulation | Saisir une fiole, régler la dose, tourner, verser ou ranger. Le stock est débité à la manifestation. | Peser sur une balance, ouvrir un récipient, annuler un versement partiel et reprendre sans perte. |
| P0 · Tracé | Trois sceaux, geste continu ou interrompu, saisie clavier, repère de reprise et sauvegarde du brouillon. | Reconnaître des formes libres et mesurer la précision. La géométrie dessinée ne change pas encore le génome. |
| P0 · Invocation | Cible choisie ou affinités, stabilité estimée, génome versionné et manifestation lumineuse. | Relier la précision, l’ordre et la contamination au résultat avec une nouvelle version du générateur, sans modifier les anciens individus. |
| P0 · Créatures | Huit morphologies procédurales animées. Besoins, comportements, mémoire, nom, notes, transfert et photo. La visionneuse double conserve les écarts de taille. | Donner un effet visible à chaque trait, puis vérifier les intersections, les appuis et les transitions sur des tailles extrêmes. |
| P0 · Confinement | Deux cellules initiales, nouvelles cellules par morphologie, climat, alimentation, contamination et reconfinement. | Montrer plusieurs résidents en même temps dans des volumes séparés. Faire traverser le sas à chaque silhouette. |
| P0 · Conservation | Une sauvegarde automatique, trois manuelles, copie de l’état précédent si disponible, persistance du mélange, de la dose et des glyphes. | Tester une interruption réelle pendant l’écriture et prévoir l’export des parties. Le stockage actuel dépend de la clé locale et du profil du navigateur. |
| P1 · Atelier et ressources | Marché, 384 ingrédients, 52 recettes, trois essences végétales et trois reliques dont une seule active à la fois. | Passer de la commande instantanée à la livraison et donner un geste distinct à chaque machine. |
| P1 · Incubation et nurserie | Un œuf à la fois, trois espèces, maturation selon les heures de jour et de nuit, inspection 3D et éclosion manuelle. | Tester une nurserie à plusieurs places avec des espèces aux besoins opposés. |
| P1 · Évolution | Mutation, hybridation, exploration des parents, ancêtres, enfants et échos. Comparaison 3D depuis une lignée. | Mesurer les transmissions, distinguer les traits acquis des traits hérités et dater les mutations. |
| P1 · Crypte | Une empreinte par résident, trois anneaux, projection et restauration d’un écho doté de sa propre mémoire. | Étudier des empreintes archivées après le départ d’un résident et leur conservation à long terme. |
| P1 · Progression | Dix études, douze contrats et six rangs. Le premier écho rapporte 50 crédits. | Équilibrer la durée et les dépenses de plusieurs parties complètes avant d’estimer une durée de campagne. |
| P2 · Automatisation | Distributeur, purificateur et relais par cellule. Horloge commune et registre des 64 derniers événements. | Autoriser des seuils configurables et simuler plusieurs incidents concurrents avec priorité aux résidents en danger. |
| P2 · Exploration | Trois ambiances dimensionnelles, navigation sur les ponts, astrolabe, butin, retour et reprise de traversée. | Varier les chemins et les énigmes, puis vérifier chaque retour après interruption. |
| Contenus et confort | Onze packs optionnels activables, désactivation réversible, réduction de mouvement, commandes tactiles, qualité adaptative. | Fournir les variantes artistiques propres aux packs et les filtres par ressource. Tester manette, remappage et lisibilité avec des joueurs. |

Les 358 archétypes du catalogue, dont 212 du noyau, partagent huit modèles de base. Les 105 capacités répertoriées ne disposent pas chacune d’une animation et d’une action distinctes. Le [catalogue](systems/CATALOGS.md) décrit les données de conception.

## Systèmes à commencer

Ces propositions de la bible n’ont pas encore de boucle jouable complète. L’ordre ci-dessous privilégie les interactions que les systèmes existants permettent de vérifier.

| Chantier | Premier essai jouable proposé | Critère de réussite |
| --- | --- | --- |
| P1 · Architecture modulaire | Relier un sas, une réserve et un vivarium à une alimentation commune. | Le joueur peut encore rejoindre la sortie après déplacement d’un module ou coupure de courant. |
| P1 · Commandes et livraison | Commander un lot, suivre son arrivée, le déballer et le ranger. | Aucun achat ou colis en double après fermeture puis reprise du jeu. |
| P1 · Incidents surnaturels | Isoler une faille persistante ou détecter une imitation dans une cellule. | Au moins un avertissement lisible et une résolution sans redémarrage. |
| P2 · Assistants et défense | Confier une tournée à un assistant et lui faire signaler une anomalie. | Une tâche suspendue reprend sans double prélèvement ni conflit avec les automates. |
| Modes et récit | Départ personnalisé, collection, recherche, création libre et difficulté accrue. | Les règles choisies s’affichent à la création et restent attachées à la partie. |
| P3 · Coopération facultative | Étudier une interaction à deux sur une station partagée. | Une seule opération est validée lorsque les deux joueurs prennent le dernier objet. |

## Qualité visuelle et validation

La rosace, les vitraux, le métal patiné et les faisceaux de lumière servent de repères dans le sanctuaire. La verrière et les lanternes changent avec l’heure. Les fleurs passent du bouton à l’ouverture. Chaque relique a son propre modèle. Le studio de comparaison emploie une projection orthographique pour conserver une échelle commune.

Dans la crypte, les arches coupent la lumière des deux bas-côtés inondés. Les cercles gravés portent six symboles lisibles à leur sommet. La projection gagne en éclat à chaque alignement. La créature restaurée conserve un liseré froid qui permet de la reconnaître à côté de son original.

Sur matériel compatible, le rendu utilise des cibles HDR intermédiaires, des halos à plusieurs échelles et une conversion filmique vers l’écran. Le mode Performance coupe ce traitement. Les captures WebGL illustrent un prototype stylisé. Pour atteindre la [direction artistique cible](systems/ART_BIBLE.md), il reste à produire et valider les modèles individuels, les textures PBR, les niveaux de détail, les collisions et les animations de contact.

Les scénarios de [vérification](systems/QA_MATRIX.md) couvrent des parcours sous Chromium avec rendu logiciel. Le jalon M2 reste ouvert jusqu’au profilage sur une configuration cible. Aucun débit d’images sur GPU physique, test utilisateur ou résultat Unreal n’est déduit de ces essais.

## Édition autonome

La version Vercel exécute le moteur de simulation en Python dans un worker WebAssembly. La partie reste sur l’appareil, dans le profil et sur le domaine utilisés. Le jeu local conserve son serveur et sa clé. Le déploiement autonome, les anciennes sauvegardes locales et le projet Unreal ont des environnements distincts.
