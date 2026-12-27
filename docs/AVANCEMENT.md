# Avancement mesuré · Abyssarium 0.19.0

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

## Accessibilité de l’interface · 6/6

Les six demandes sont reprises de la [fiche interface](systems/UI_UX.md). Le réglage des éclats et les niveaux sonores sont suivis séparément dans la fiche audio.

- [x] Sous-titres des effets du cercle et des quinze actions sonores intégrées
- [x] Réduction du mouvement
- [x] Remappage souris, clavier et manette standard. [Parcours en navigateur](../web/access_smoke.py)
- [x] Choix entre maintien et bascule pour la course. [Commandes](../web/test_access.js)
- [x] Taille du texte réglable sur le menu, les panneaux et les indications principales
- [x] Mode de contraste renforcé

Ces six réglages sont disponibles. La vérification à 360 px et la manette simulée ne qualifient ni tous les appareils ni tous les écrans spécialisés.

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

## Apparitions de la première garde · 3/3

Le [contrôle des trois silhouettes](../web/test_guard_vfx.js) porte sur les variantes de ce chapitre. Les autres entrées du catalogue partagent encore des modèles et des signatures.

- [x] Diablotin, flexion des ailes et effet infernal
- [x] Cerbère, contacts aux pattes et effet à trois foyers
- [x] Fantôme, drapé brodé et deux cadrans en rotation opposée

## Son spatial web · 3/3

Les trois propriétés se vérifient par [rendu audio hors temps réel](../web/audio_smoke.py).

- [x] Orientation stéréo et atténuation selon la distance
- [x] Réverbération selon la pièce
- [x] Ambiances modulées par le jour et les déplacements

## Relève des Veilleurs · 6/6

Ces contrôles portent sur le scénario personnalisé. La difficulté pour les nouveaux joueurs reste à mesurer.

- [x] Démarrer les huit combinaisons et refuser les paramètres invalides. [Scénarios](../web/test_server.py)
- [x] Laisser une alerte imminente passer avant la priorité de l’opérateur. [Ronde](../prototype/test_relief.py)
- [x] Réserver deux alertes distinctes et consommer un seul cristal à l’intervention. [Renfort](../prototype/test_relief.py)
- [x] Rétablir le courant, recharger puis composer les trois sceaux. [Parcours](../web/relief_smoke.py)
- [x] Vérifier le rapport, les trois objectifs et la prime unique. [Rapport](../web/relief_smoke.py)
- [x] Conserver un sceau partiel et les ordres dans un transfert autonome. [Transfert](../web/test_server.py)

## Matières, lumière et eau · 15/15

Ce décompte indique la présence des techniques dans au moins une scène WebGL 2. Les fonctions déjà présentes restent comptées. Le [budget par niveau](systems/LIGHTING.md) précise les scènes et les limites.

- [x] Normales dérivées du relief de la pierre et des alliages. [Carte](../web/src/hall-art.js)
- [x] Occlusion des cavités et des contacts visibles à l’écran. [Éclairage](../web/src/scattering.js)
- [x] Bruit procédural 3D périodique pour l’air. [Volume](../web/src/air-density.js)
- [x] Cartes coordonnées de teinte, hauteur, rugosité et oxydation. [Matière](../web/src/mineral.js)
- [x] Ombres directionnelles à pénombre variable. [Filtrage](../web/src/scattering.js)
- [x] Diffusion sous la surface approchée pour les créatures et les feuilles. [Serre](../web/src/garden-light.js)
- [x] Reflet plan par seconde caméra. [Projection](../web/src/planar.js)
- [x] Caustiques procédurales dans l’eau. [Crypte](../web/src/crypt.js)
- [x] Brume volumétrique intégrée sur le rayon de vue. [Diffusion](../web/src/scattering.js)
- [x] Fresnel sur l’eau et sur les alliages. [Reflets](../web/src/mineral.js)
- [x] Courbe filmique ACES. [Sortie](../web/src/scene.js)
- [x] Halo calculé à plusieurs résolutions sur les sources lumineuses. [Composition](../web/src/optics.js)
- [x] Rebond diffus coloré sur les surfaces visibles. [Mire](../web/optics-lab.mjs)
- [x] Reflets de proximité selon la brillance du matériau. [Rendu](../web/src/bounce.js)
- [x] Anticrénelage temporel avec reprojection et rejet des occultations. [Mesure](../web/optics_smoke.py)

## Mesure et adaptation · 4/6

- [x] Diminution et remontée graduées de la résolution en qualité adaptative
- [x] Densité variable des particules du hall et restauration pour la photo
- [x] Relevé et export JSON des intervalles. [Mesure](../web/profile_smoke.py)
- [x] Réduire les maillages selon la taille apparente et retrouver les originaux en photo. [Géométrie](../web/test_creature_detail.js)
- [ ] Rejouer et profiler dix invocations sur le GPU de référence en 1080p
- [ ] Faire le même relevé sur un téléphone physique, après chauffe

## Présentation Unreal Engine 5.6 · 4/7

Le [plan de vérification](../unreal/MANIFESTATION.md) décrit les artefacts et les essais en attente. Il concerne exclusivement la manifestation.

- [x] Vérifier l’horloge, les interruptions et les signatures avec les essais C++17 hors moteur
- [x] Écrire le composant d’autel, les appels Niagara et le HUD UMG
- [x] Fournir les 32 WAV et vérifier leurs formats avec [l’importeur](../unreal/Tools/import_ritual_audio.py)
- [x] Générer et contrôler les trois modèles statiques et les mesures de référence. [Banc de contrôle](../unreal/CONTROLE.md)
- [ ] Compiler les deux cibles dans Unreal Engine 5.6 et exécuter les tests d’éditeur
- [ ] Importer les sons, créer et raccorder le système Niagara et les maillages dans le projet
- [ ] Comparer les quatre phases jouées dans les deux moteurs avec la même caméra

## Départs et récits en simulation · 11/11

Les [onze testaments](systems/TESTAMENTS.md) correspondent aux modes cités dans la bible. Les dix récits ont été joués par [simulation](../tools/testaments.py) avec rechargement et contrôle des primes. Le mode personnalisé a été décliné en 360 combinaisons au départ. Les parcours dans le navigateur couvrent un sous-ensemble décrit dans la fiche du système.

- [x] Carrière · La maison sans maître
- [x] Bac à sable · Les clefs sous le lierre
- [x] Créatif · Le huitième miroir et le [cabinet de sculpture](../web/clay_smoke.py)
- [x] Cauchemar · Six heures avant l’aube
- [x] Collectionneur · L’atlas inachevé
- [x] Chercheur · La preuve par deux
- [x] Confinement · Le serment du guet
- [x] Réanimation · La chambre d’ambre
- [x] Cosmique · Le ciel dans un puits
- [x] Infernal · Les hôtes du brasier
- [x] Personnalisé · [360 variantes](../prototype/test_chapters.py) et [premier acte dans le navigateur](../web/testament_smoke.py)

## Matrice qualité · 13/16

La [matrice originale](systems/QA_MATRIX.md) fournit le dénominateur commun. Une coche indique un critère couvert par un contrôle reproductible à l’échelle du prototype. Les cas partiels et ceux qui nécessitent encore une relecture humaine restent ouverts.

- [x] QA-001 · Génome déterministe. [Simulation](../prototype/test_world.py)
- [x] QA-002 · Tracé interrompu et reprise sans double consommation. [Tracé](../web/trace_smoke.py)
- [x] QA-003 · [Contrôle des attaches](../web/rig-audit.mjs) sur les 358 profils, aux deux tailles extrêmes du génome.
- [x] QA-004 · [Appuis et collisions](../web/contact-audit.mjs) dans les deux cellules sur les 358 profils à 75 % et à 150 %.
- [x] QA-005 · Conservation des quantités, dont les fioles entamées. [Fioles](../prototype/test_astral.py)
- [x] QA-006 · Persistance des besoins et de la mémoire. [Cycle de vie](../prototype/test_welfare.py)
- [x] QA-007 · Transfert compatible et refus sans mutation partielle. [Habitats](../prototype/test_habitats.py)
- [x] QA-008 · Récupération après incident. [Failles](../prototype/test_breaches.py)
- [x] QA-009 · Fermeture de l’onglet aux quatre bornes des écritures de sauvegarde dans les éditions HTTP et WebAssembly. Reprise après saturation du quota et propagation de la nouvelle écriture. [Interruption](../web/interruption_smoke.py)
- [x] QA-010 · Désactivation d’un pack avec conservation des individus. [Restauration](../prototype/test_crypt.py)
- [x] QA-011 · Masquer les portraits et remplacer les signets dans les 64 configurations de thèmes. [Aperçus](../web/test_folio.js) et [parcours](../web/veil_smoke.py)
- [x] QA-012 · Vérifier les quinze mascottes parmi les douze packs et leurs gestes de repos, jeu et soin. [Matrice et limites](systems/QA_MATRIX.md)
- [ ] QA-013 · Profiler sur les appareils cibles.
- [ ] QA-014 · Observer une première invocation sans consigne auprès de nouveaux joueurs.
- [x] QA-015 · Identifiants uniques et résolution des références. [Catalogues](../tools/validate_catalogs.py)
- [ ] QA-016 · Vérifier les droits avant toute distribution d’un caméo exact. Aucun caméo exact livré ici.

## Prochaines priorités

Le [tableau des chantiers](CHANTIERS.md) donne les critères de clôture des vingt objectifs de jeu et des six priorités techniques.

1. Filmer les contacts au sol, les ailes et les ombres sur les quatre tailles. Mesurer les trois niveaux de détail sur téléphone et GPU physique.
2. Éprouver la relève sans consigne, avec une manette puis au tactile. Observer la première décision du joueur et la durée de chaque alerte.
3. Étendre les silhouettes et les voix propres à chaque espèce, en commençant par une espèce par morphologie. Les 358 fiches possèdent un blason. Six blasons sont dédiés, 352 sont composés par règle.
4. Importer les trois poses, les voix du cercle et les éclats dans Unreal, puis comparer les deux rendus et leur chronologie.

Les catégories de mesure et de présentation incluent chacune une preuve nouvelle en 0.17. Les mesures sur matériel et les essais dans l’éditeur restent ouverts. Les pourcentages concernent uniquement les critères listés.
