# Avancement mesuré · Abyssarium 0.15.0

**La boucle du prototype couvre 7 étapes sur 7. Le jalon M2 dispose de preuves sur 5 critères sur 6.** Les [vingt systèmes jouables](ETAT_DU_JEU.md) restent à des stades différents. Ni la durée de production restante, ni la qualité artistique finale ne se déduisent d’une somme de fonctionnalités.

Chaque ligne cochée vaut un point dans sa section. Les sections se recoupent, elles ne s’additionnent donc pas. Les essais de parcours valent pour les cas décrits. Les tests de données ne valident pas une animation et une image identique ne garantit pas une partie entière identique. Pour recalculer les taux, lancer `python -B tools/avancement.py` depuis la racine.

## Boucle du prototype · 7/7

Les sept étapes viennent de la [spécification](systems/PROTOTYPE_SPEC.md).

- [x] Prendre, peser et déposer un ingrédient. [Balance](../web/weighing_smoke.py)
- [x] Relier origine, forme et stabilité. [Tracé](../web/trace_smoke.py)
- [x] Reproduire le résultat et voir les signes du cercle. [Manifestation](../web/feedback_smoke.py)
- [x] Créer un individu avec identité, graine, morphologie et besoins. [Simulation](../prototype/test_world.py)
- [x] Le transférer vers une cellule compatible. [Habitats](../prototype/test_habitats.py)
- [x] Interagir, simuler ses besoins et reprendre après un incident. [Incidents](../prototype/test_breaches.py)
- [x] Recharger le même individu et sa partie. [Sauvegarde](../web/backup_smoke.py)

## Sortie M2 · 5/6

Ces critères proviennent de la [feuille de route](systems/PRODUCTION_ROADMAP.md). La validation sur la machine cible reste indispensable pour fermer le jalon.

- [x] Parcours jouable de l’invocation au retour en habitat. [Parcours](../web/smoke.py)
- [x] Génome reproductible à paramètres identiques. [Déterminisme](../prototype/test_world.py)
- [x] Diablotin, cerbère et fantôme ont trois silhouettes distinctes. [Première garde](../web/src/garde.js)
- [x] Aucun blocage observé sur les sauvegardes des parcours contrôlés. [Reprise](../web/backup_smoke.py)
- [x] Récupération après panne, faille et évasion. [Pannes](../prototype/test_estate.py)
- [ ] Mesurer sur le GPU et le téléphone de référence la durée médiane et les 1 % d’images les plus lentes, en particulier à 1080p.

## Signatures du cercle · 8/8

Pour chaque entrée, les quatre phases ont leur propre son et un rendu identifié dans le [shader](../web/src/manifestation.js). Les autres archétypes partagent des effets. Le jeu filtre les packs avant le résultat. Ce décompte concerne les [signatures de la bible](systems/AUDIO_VFX.md), indépendamment des modèles à produire.

- [x] Infernal
- [x] Spectral
- [x] Cosmique
- [x] Nécrobiologie
- [x] Cyber
- [x] Kawaii adulte
- [x] Chibi
- [x] Joke

## HUD du hall · 8/8

Les quatre repères de base et les quatre aides sont ceux de la [fiche interface](systems/UI_UX.md).

- [x] Réticule contextuel
- [x] Objet en main
- [x] Quantité
- [x] Danger immédiat et accès au registre
- [x] Objectif en cours
- [x] Diagnostic de la première alerte
- [x] Besoins du résident
- [x] Navigation par le plan et les stations

## Accessibilité de l’interface · 2/6

Les six demandes sont reprises de la [fiche interface](systems/UI_UX.md). Le réglage des éclats et les niveaux sonores sont suivis séparément dans la fiche audio.

- [x] Sous-titres des effets du cercle et des quinze actions sonores intégrées
- [x] Réduction du mouvement
- [ ] Remappage souris et manette
- [ ] Choix entre maintien et bascule
- [ ] Taille du texte réglable
- [ ] Mode de contraste renforcé

## Techniques graphiques web · 8/8

Chaque technique dispose d’au moins un usage en scène. Les [conditions d’activation et approximations](systems/LIGHTING.md) dépendent du matériel et de la qualité choisie.

- [x] Albédo
- [x] Instanciation GPU
- [x] Cartographie des ombres
- [x] Diffusion atmosphérique
- [x] Diffusion sous la surface des membranes
- [x] Gerbes de particules
- [x] Rayons volumétriques
- [x] Conversion filmique

## Matrice qualité · 9/16

La [matrice originale](systems/QA_MATRIX.md) fournit le dénominateur commun. Une coche indique un critère couvert par un contrôle reproductible à l’échelle du prototype. Les cas partiels et ceux qui nécessitent encore une relecture humaine restent ouverts.

- [x] QA-001 · Génome déterministe. [Simulation](../prototype/test_world.py)
- [x] QA-002 · Tracé interrompu et reprise sans double consommation. [Tracé](../web/trace_smoke.py)
- [ ] QA-003 · Huit morphologies contrôlées au niveau des données. Vérifier les points d’attache sur tous les modèles.
- [ ] QA-004 · Vérifier les collisions et les appuis sur les tailles extrêmes.
- [x] QA-005 · Conservation des quantités, dont les fioles entamées. [Fioles](../prototype/test_astral.py)
- [x] QA-006 · Persistance des besoins et de la mémoire. [Cycle de vie](../prototype/test_welfare.py)
- [x] QA-007 · Transfert compatible et refus sans mutation partielle. [Habitats](../prototype/test_habitats.py)
- [x] QA-008 · Récupération après incident. [Failles](../prototype/test_breaches.py)
- [x] QA-009 · Fermeture de l’onglet aux quatre bornes des écritures de sauvegarde sur l’édition HTTP dans un même profil. [Interruption](../web/interruption_smoke.py)
- [x] QA-010 · Désactivation d’un pack avec conservation des individus. [Restauration](../prototype/test_crypt.py)
- [ ] QA-011 · Auditer tous les aperçus et les substitutions après filtrage.
- [ ] QA-012 · Auditer les combinaisons Chibi et les interactions de tous les packs. Aucune interaction sexualisée admise.
- [ ] QA-013 · Profiler sur les appareils cibles.
- [ ] QA-014 · Observer une première invocation sans consigne auprès de nouveaux joueurs.
- [x] QA-015 · Identifiants uniques et résolution des références. [Catalogues](../tools/validate_catalogs.py)
- [ ] QA-016 · Vérifier les droits avant toute distribution d’un caméo exact. Aucun caméo exact livré ici.

## Prochaines priorités

1. **Sauvegarde**. Reproduire les quatre interruptions de l’édition HTTP dans le moteur autonome, puis tester un disque plein et un redémarrage complet du navigateur.
2. **Confort**. Proposer la taille du texte et le contraste, puis le remappage et la navigation manette. Faire jouer sans consigne à 360 px et à 1080p.
3. **Graphismes**. Rejouer dix invocations sur GPU physique et téléphone, vérifier les temps d’image puis les intersections de cornes, ailes et appuis aux quatre tailles.
4. **Unreal 5.6**. Compiler le nœud de prévisualisation, puis relier le cercle à un maillage, Niagara, au son et à un widget avant comparaison sur les mêmes temps.

À chaque livraison, joindre les fractions mises à jour, les tests réellement exécutés, le commit publié et les priorités restantes.
