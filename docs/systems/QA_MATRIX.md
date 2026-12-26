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
