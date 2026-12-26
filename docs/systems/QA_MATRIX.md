# Matrice de validation
| ID | Domaine | Critère |
|---|---|---|
| QA-001 | Rituel | mêmes entrées et version donnent même génome |
| QA-002 | Rituel | interruption récupérable sans duplication |
| QA-003 | Anatomie | sockets et rig compatibles |
| QA-004 | Anatomie | locomotion et collisions valides |
| QA-005 | Alchimie | conservation des quantités |
| QA-006 | IA | besoins et mémoire persistent |
| QA-007 | Habitat | transfert atomique |
| QA-008 | Incident | récupération possible |
| QA-009 | Sauvegarde | restauration après écriture interrompue |
| QA-010 | Packs | désactivation sans perte de spécimen |
| QA-011 | Filtres | aucun asset interdit dans aperçu |
| QA-012 | Chibi | aucune interaction sexualisée |
| QA-013 | Performance | budget mesuré sur matériel cible |
| QA-014 | UX | première invocation réalisable sans aide externe |
| QA-015 | Catalogue | IDs uniques et références résolues |
| QA-016 | Cameo | droits vérifiés avant distribution exacte |

## Couverture de l’édition web 0.3.0

| Références | Vérification disponible | Limite |
| --- | --- | --- |
| QA-001, 002, 005 | Tests Python de génération, stocks et recettes. Les parcours `smoke.py` et `comparison_smoke.py` vérifient le tracé, la dose et la reprise avant consommation. | Interruption durant un geste et collision d’objets physiques à couvrir. |
| QA-003, 004 | Contrôle des descripteurs anatomiques et visualisation des modèles procéduraux. Deux morphologies comparées dans `comparison_smoke.py`. | Pas de garantie générale d’absence de chevauchement ni de validation IK. |
| QA-006, 007, 008 | Besoins, mémoire et transfert dans `smoke.py`. Panne et relais dans `estate_smoke.py`. Tests Python des évasions, du registre et des sauvegardes. | Pas d’essai de longue durée sur un grand groupe de résidents. |
| QA-009 | Relecture de sauvegardes antérieures, rejet de signatures invalides, reprise depuis une copie après corruption simulée du stockage local. | Coupure électrique réelle et saturation du disque à éprouver. |
| QA-010 à 012 | Les tests de données traitent les packs. Le comparateur écarte les modèles des packs désactivés. | Filtres individuels, animations et combinaisons de contenus définitifs à contrôler lorsqu’ils existeront. |
| QA-013, 014 | Parcours Chromium avec WebGL 2 logiciel, affichage paysage et portrait. | Mesures GPU matériel, manette et sessions avec de nouveaux joueurs à organiser. |
| QA-015, 016 | Les trois scripts de validation contrôlent les catalogues, capacités et recettes. | Les validations de données ne confèrent aucun droit sur une licence tierce. |

Deux parcours complètent ce socle. `expedition_smoke.py` suit une traversée et le retour. `relic_smoke.py` vérifie la forge et l’effet du sablier après retrait et rechargement. Les [commandes de reproduction](../../web/README.md) utilisent des profils et clés temporaires. Aucun résultat de test Unreal n’est revendiqué.
## Résultats de la livraison 0.3.0

- 77 tests de la simulation, 23 tests du serveur et 2 tests de navigation réussis.
- Les contrôles des catalogues ont accepté 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales. L’atelier propose aussi quatre recettes historiques.
- Les cinq parcours Chromium ci-dessus ont réussi avec le serveur, les données, le client et la simulation extraits de l’archive de jeu 0.3.0. Playwright et les scripts de test proviennent de l’environnement de développement. Le rendu utilise SwiftShader.
- Reprise vérifiée avec des parties créées par les distributions 0.1.0 et 0.2.0 et leur clé d’origine. La migration conserve les stocks et les génomes. La partie migrée peut équiper le sablier, récolter puis reprendre une sauvegarde.

## Résultats de la livraison 0.4.0

- 82 tests de simulation, 27 tests du serveur et 2 tests de navigation réussis. Les trois contrôles de données ont validé 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales.
- Les tests de la nurserie couvrent chaque heure de départ pour les trois espèces, les ressources insuffisantes, une tentative d’éclosion prématurée, la reprise en incubation, le transfert et l’unicité de la prime. La reprise de parties locales des éditions 0.1.0, 0.2.0 et 0.3.0 a été vérifiée avec leur clé d’origine.
- Les cinq parcours Chromium de l’édition locale couvrent le sanctuaire, la serre, les reliques, le comparateur et les trois destinations du portail. Les contrôles utilisent le rendu logiciel SwiftShader.
- Après une installation npm à partir du fichier de verrouillage, la compilation autonome a reproduit les fichiers du déploiement temporaire Vercel. Le parcours de `static_smoke.py` a réussi sur un serveur statique local et à l’adresse publique. Il vérifie le grimoire, le rituel, le transfert, les soins, les sauvegardes manuelles et automatiques et une éclosion après reprise. Le test refuse toute requête vers une API de jeu ou une autre origine.
- Les parties de l’édition autonome dépendent du profil du navigateur et du domaine. Les essais ne couvrent ni la migration entre domaines, ni l’intégration Git d’un compte Vercel, ni les performances sur un GPU physique.

## Résultats de la livraison 0.5.0

- 89 tests de simulation, 31 tests du serveur et 4 tests JavaScript réussis. Les contrôles de données ont validé les 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales.
- **Crypte et reprise.** `crypt_smoke.py` vérifie le choix du résident, la rotation directe d’un anneau dans la scène, l’annulation, la sauvegarde après un seul alignement, puis la reprise avec une vue mobile. Le test restaure un écho, compare sa source, réclame une seule prime, recharge et place les deux résidents dans deux cellules différentes. Les tests de simulation couvrent aussi les refus en cas de panne, de pack indisponible et d’offrande incomplète.
- **Tracé.** `trace_smoke.py` vérifie l’interruption, la reprise après rechargement, la conservation de la validation précédente, la perte de capture du pointeur, la remise à zéro et le clavier. Les tests JavaScript couvrent l’ordre des glyphes sur un segment rapide et la limite de 300 points.
- **Lignées.** `lineage_smoke.py` emploie des familles synthétiques pour tester un ancêtre commun, les branches masquées, les caractères spéciaux dans les noms et une grande fratrie. La navigation entre une source et son écho a aussi été testée dans une partie réelle.
- **Mises à jour locales.** Des sauvegardes des distributions 0.1.0, 0.2.0, 0.3.0 et 0.4.0 ont été rechargées avec leur clé d’origine. La dernière contient un œuf en cours. Les contrôles incluent la reprise du sceau et la conservation des identifiants.
- **Distribution autonome.** Le test de `static_smoke.py` a réussi sur la compilation statique locale avec la crypte, la reprise de partie et le comparateur, sans API de simulation. Les 28 fichiers servis sur le déploiement temporaire Vercel ont été comparés octet par octet à cette compilation.
- **Reprise sur le site.** Dans un profil Chromium vierge, le client 0.4.0 chargé depuis son archive à la même adresse a invoqué et transféré un résident. Le client 0.5.0 servi par Vercel a repris la partie, restauré un écho de cet individu et retrouvé sa source dans le grimoire.
- **Limites.** Chromium a utilisé un rendu logiciel. Le contrôle à largeur mobile ne couvre pas l’ergonomie sur téléphone physique. Les essais ne valident pas les performances sur carte graphique, le portage Unreal ou un changement de domaine des sauvegardes.

## Résultats de la livraison 0.6.0

- **Tests automatisés.** 102 tests du prototype, 36 du serveur et 4 en JavaScript ont réussi. Les trois contrôles de données ont validé 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales.
- **Commandes et livraison.** `delivery_smoke.py` a passé deux commandes, vérifié le blocage d’un doublon, annulé le second lot et contrôlé le remboursement. Le premier a été repris en transit puis ouvert en cliquant dans la scène WebGL. Un second rechargement a retrouvé le coffre ouvert. Rangement et prime vérifiés à 360 pixels de large. Les tests Python couvrent aussi la capacité, les délais, les stocks et le règlement unique.
- **Dosage.** `weighing_smoke.py` a testé les clics sur les deux plateaux, Maj pour le retrait, la reprise après rechargement, l’annulation sans modifier le mélange, l’équilibre, l’affichage à 320 pixels et le prélèvement de trois unités à la manifestation.
- **Compatibilité locale.** Des parties créées avec les archives 0.1.0 à 0.5.0 ont été rechargées avec leur clé d’origine. La reprise en 0.5.0 incluait un sceau partiel, une incubation, une traversée et un stock marchand modifié. Chaque essai a conservé le lot, les quantités et la prime à travers une sauvegarde.
- **Transfert.** `backup_smoke.py` a réussi sur les deux éditions, avec deux origines locales distinctes. Les contrôles portent sur la graine sur 64 bits, le journal, le brouillon, une commande, la pesée, l’annulation du remplacement, les fichiers excessifs ou corrompus et les champs incompatibles. La copie serveur requiert sa clé d’origine. La somme de contrôle du fichier ne certifie pas son auteur.
- **Déploiement.** Une installation depuis le fichier de verrouillage a produit les 28 fichiers vérifiés octet par octet sur le déploiement temporaire Vercel. Le parcours de `static_smoke.py` a réussi en local sans appel à une API de jeu. Un profil de test a repris sur Vercel un résident créé avec l’archive autonome 0.5.0 à la même adresse. Après une commande et une pesée partielle, le fichier exporté a été importé sur une autre origine locale avec un profil vierge. Le résident et le coffre ouvert ont été retrouvés. La pesée a pu être terminée et le lot rangé.
- **Lanceur autonome.** Sur Linux, la copie extraite du ZIP portable a servi les 28 fichiers à leur adresse locale. Un parcours sous Chromium a commandé deux unités et exporté la partie. Les tests graphiques utilisent SwiftShader. Un parcours automatisé en haute qualité a dépassé le délai sous charge. Les reprises et les manipulations ont été contrôlées en mode Performance et les vues détaillées capturées séparément.
- **Limites.** Les mesures sur carte graphique physique, les essais sur appareils mobiles réels, le lancement Windows ou macOS, la connexion Git permanente à Vercel et la compilation Unreal restent à vérifier.

## Résultats de la livraison 0.7.0

- **Tests et données.** 112 tests du prototype, 43 du serveur et 8 en JavaScript ont réussi. Les validateurs ont contrôlé 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales. L’export du catalogue Unreal contient les sept sections attendues.
- **Galerie.** `gallery_smoke.py` a vérifié la sélection en 3D de trois résidents et deux failles simultanées. Après trois heures, l’une s’est ouverte tandis que l’autre est restée isolée. Le contrôle a couvert les deux issues, la reprise d’un sceau partiel depuis F2, une erreur de symbole, la saisie au clavier, la cellule active, le nettoyage et le versement unique de la prime.
- **Première garde.** `garde_smoke.py` a isolé la chambre spectrale, inscrit Onde et rechargé la partie. Lune et Soleil ont terminé le sceau. Le repas et la prime ont validé le bilan. L’essai a aussi couvert l’annulation du nouveau départ, la construction d’une quatrième cellule et le retour depuis la deuxième travée. Le menu et la lettre ont été contrôlés de 320 à 1 920 pixels de large.
- **Parcours existants.** Les dix contrôles Chromium du sanctuaire, de la serre, des reliques, du comparateur, des expéditions, de la crypte, du tracé, des commandes, du dosage et des sauvegardes ont réussi. Les arbres synthétiques ont été vérifiés séparément. Des sauvegardes locales des éditions 0.1.0 à 0.6.0 ont été reprises avec leurs clés d’origine.
- **Édition autonome.** Après installation depuis le fichier de verrouillage, `static_smoke.py` et `backup_smoke.py` ont réussi. Les 29 fichiers servis par Vercel ont été comparés octet par octet à la compilation. Le site a importé un résident exporté de l’archive autonome 0.6.0, conservé son identité et permis d’isoler une faille.
- **Transfert entre domaines.** Une garde commencée sur Vercel en vue portrait a été exportée après le premier symbole. Le lanceur du ZIP portable sous Linux a servi le jeu dans un nouveau profil Chromium. Les trois résidents, le journal, la chambre et le symbole ont été retrouvés. Après fermeture, repas et prime, le bilan indiquait trois objectifs accomplis et 470 crédits.
- **Limites.** Le rendu Chromium utilise SwiftShader. Les tests ne couvrent pas les performances sur carte graphique physique, les appareils mobiles réels, le lancement Windows ou macOS, la compilation Unreal 5.6 ou une intégration Git permanente à Vercel.

## Résultats de la livraison 0.8.0

- **Tests et données.** 129 tests du prototype, 49 du serveur et 11 en JavaScript ont réussi. Les validateurs ont contrôlé 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales. Les sept sections du catalogue destiné à Unreal ont été exportées.
- **Aménagement.** Les 16 plans autorisés permettent de regagner le sas. La sélection des neuf cases a été vérifiée sur chaque plan depuis les trois pièces, en portrait et en paysage, soit 864 points contrôlés. Dans Chromium, `wing_smoke.py` a déplacé le vivarium par glissement, puis au clavier avec la plante et le joueur à bord. Après trois heures de coupure et une reprise par F2 à 360 pixels de large, la croissance était toujours suspendue. La remise sous tension, la récolte de trois obsidiennes en C3, le déplacement de la veine en B1, la prime unique de 45 crédits et l’échange de pièces ont réussi.
- **Myr.** Dans la première garde, `myr_smoke.py` a vérifié le portrait PNG par F8, l’isolement de la chambre spectrale en une heure, l’inscription au registre et la suspension de la ronde après rechargement. Six heures après la reprise, Myr avait terminé une ronde. Le joueur a fermé lui-même la faille avec Onde, Lune et Soleil. Le solde est resté à 430 crédits.
- **Compatibilité.** Les parties locales créées avec chacune des sept éditions de 0.1.0 à 0.7.0 ont été rechargées avec leur clé d’origine. La version autonome a aussi repris des parties de 0.6.0 et de 0.7.0. Les contrôles de `static_smoke.py` et de `backup_smoke.py` ont réussi après une installation depuis le fichier de verrouillage.
- **Du site au ZIP portable.** Les 29 fichiers servis par Vercel correspondent octet par octet à la compilation autonome. Dans un profil Chromium vierge en mode portrait, le site a importé les trois résidents et le sceau partiel d’une première garde commencée sur l’archive 0.7.0. Après une plantation et une coupure, le jeu portable lancé sous Linux sur une autre origine a retrouvé le journal, Myr, le vivarium déplacé et la fleur. La récolte bonifiée, la prime et la fermeture du sceau ont porté le solde final à 475 crédits.
- **Limites.** Ces parcours utilisent le rendu logiciel SwiftShader. Ils ne mesurent pas les performances sur carte graphique physique. Les essais sur téléphone réel, le lancement sous Windows et macOS, la compilation Unreal 5.6 et l’intégration Git permanente à Vercel restent à réaliser.

## Résultats de la livraison 0.9.0

- **Compilation et tests.** 138 tests du prototype, 52 du serveur et 19 en JavaScript ont réussi. L’installation depuis le fichier de verrouillage dans une copie propre a reproduit la compilation locale. Les validateurs ont contrôlé 384 ingrédients, 358 archétypes, 105 capacités et 48 recettes expérimentales. Les sept sections du catalogue destiné à Unreal ont été exportées.
- **Créatures.** Les tests de suivi ont couvert les deux axes pour huit morphologies, les trois têtes du cerbère, le rapprochement et le recul. Sur 96 variantes, les matrices de 3 456 poses sont restées finies. Cette vérification numérique ne mesure ni les collisions ni la qualité des appuis. Les trois modèles de la première garde au repos totalisent 54 appels de dessin et 126 334 triangles dans la scène d’essai, hors décor et post-traitement.
- **Dialogue.** Dans Chromium, `whisper_smoke.py` est entré dans un salon vide depuis le plan puis a commencé la première garde. Un glissement interrompu a rendu le talisman au socle. Le fantôme a refusé la lune et accepté le soleil. Après un changement de résident et une sauvegarde manuelle, la reprise à 360 pixels de large a conservé le premier accord. Le test a dirigé le regard en portrait et téléchargé une image PNG.
- **Duo local.** Les tests JavaScript ont vérifié les neuf combinaisons dans les deux ordres, les doubles appuis et les votes interrompus. Le parcours au clavier et au pointeur a contrôlé un désaccord entre joueurs, l’interruption par le menu et deux accords supplémentaires. La confiance a atteint 59 et le solde 485 crédits après une seule prime. Une coupure de trois heures a permis de tester l’évasion, le rappel, la persistance de la panne et de la faille, puis la remise en cellule.
- **Compatibilité.** Les sauvegardes locales des huit éditions de 0.1.0 à 0.8.0 ont été rechargées avec leurs clés d’origine. Sous Pyodide, des parties 0.6.0, 0.7.0 et 0.8.0 ont été reprises et transférées entre clés. Dans la serre, un premier essai sous forte charge a dépassé le délai de l’horloge automatique. La reprise du parcours complet de `estate_smoke.py` a réussi, avec la floraison à 22 h et le relais après la panne.
- **Transfert entre domaines.** Les 29 fichiers servis par Vercel correspondent octet par octet à la compilation autonome. Un profil Chromium vierge en mode portrait a importé les trois résidents et un sceau partiel de l’archive autonome 0.8.0. Sur le site, deux joueurs ont présenté une seule offre après un désaccord. Le ZIP portable lancé sous Linux sur une autre origine a repris ce premier accord et conservé le journal. Le joueur a terminé le lien, réclamé les 55 crédits et fermé la faille en poursuivant le sceau.
- **Limites.** Tests graphiques réalisés avec SwiftShader. Les essais ne couvrent pas les cartes graphiques physiques, les téléphones réels, le lancement Windows ou macOS, une session réseau à plusieurs, la compilation Unreal 5.6 ou la connexion Git permanente à Vercel.

## Résultats de la livraison 0.10.0

- **Compilation et tests.** 148 tests du prototype, 56 du serveur et 27 en JavaScript ont réussi. L’installation depuis le fichier de verrouillage dans une copie propre a reproduit la compilation locale. Les trois validateurs de contenu et l’export du catalogue pour Unreal ont réussi. La vérification du serveur sur le port 3000 a retrouvé 384 ingrédients, 358 archétypes, trois œufs, six symboles et les cinq étoiles du Creuset.
- **Couronne.** Sur 5 000 tracés déterministes, Python et JavaScript ont reconnu les mêmes 3 805 couronnes et produit les mêmes sens, scores, classes et stabilités. Les contrôles automatisés vérifient les bornes, le budget de 300 points, les inversions et les recettes des individus mutés et des échos. Le programme C++17 de prévisualisation a donné les mêmes résultats que la simulation sur 16 581 cas, y compris avec AddressSanitizer et UndefinedBehaviorSanitizer.
- **Créatures.** Un contrôle de matrices sur 48 variantes de dragon, 12 comportements et trois réactions a donné 1 728 poses sans valeur non finie. Au repos, à 60 ml, graine 42 et classe 3, les deux variantes mesurées isolément utilisent 42 appels de dessin et 80 831 triangles pour l’ichor en sens direct, 34 appels et 73 779 triangles pour l’ectoplasme en sens inverse. Ces chiffres excluent le décor et les effets de caméra.
- **Parcours du Creuset.** Dans Chromium, `crucible_smoke.py` a incliné la fiole, arrêté la verse, ajusté la dose, écarté un tracé invalide puis repris un tracé partiel sur un écran de 360 × 780. Le test a contrôlé la naissance, la photo, la prime unique, la construction et le transfert. Une seconde couronne inversée a épuisé les 40 ml restants sans entamer de fiole supplémentaire. La saisie de la graine maximale, l’export, les deux premiers feuillets, le comparateur et la reprise de la recette depuis le journal ont réussi.
- **Compatibilité.** Les sauvegardes des éditions locales 0.1.0 à 0.9.0 ont été rechargées avec leurs clés d’origine. Les archives autonomes de 0.6.0 à 0.9.0 ont fourni des parties reprises puis transférées entre clés sous Pyodide. Le chargement refuse une classe de précision altérée. Les anciennes recettes conservent leurs règles.
- **Édition autonome.** Les contrôles de `static_smoke.py` ont exercé le catalogue, le rituel, les soins, les sauvegardes, la nurserie, la crypte et la comparaison dans la lignée. Le transfert entre deux origines locales a conservé la commande, le sceau, une graine sur 64 bits, le brouillon et le journal. Les contrôles de refus et d’annulation de `backup_smoke.py` ont réussi.
- **Transfert entre domaines.** Les 29 fichiers servis par Vercel correspondent octet par octet à la compilation autonome et à l’archive portable. Une partie démarrée dans l’édition autonome 0.9.0 a été importée sur le site en 0.10.0. Après une naissance à 60 ml, une prime et un transfert en volière, le ZIP portable a retrouvé un brouillon inversé de 40 ml. Sous Linux, la deuxième invocation puis une troisième à 80 ml d’ectoplasme ont révélé les quatre feuillets. Un profil vierge sur le site a repris les trois spécimens, les 20 ml d’ectoplasme et le stock de cristaux épuisé. Le jeu n’a fait appel à aucune API distante de simulation pendant le parcours.
- **Limites.** Rendu logiciel Chromium et SwiftShader. Les essais ne couvrent pas de carte graphique physique, de téléphone réel, le lancement sous Windows et macOS, la compilation dans Unreal 5.6, ni de rattachement Git permanent à Vercel.
