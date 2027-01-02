# Architecture technique et production
Proposition UE5 : Lumen, Nanite pour meshes compatibles, Niagara, Chaos, Control Rig, IK, morph targets, PCG, MetaSounds, audio spatial, matériaux dynamiques, streaming. Valider performances et pipeline avant engagement. Solo hors ligne.
## Rendu Three.js et WebGL 2

Le [guide du rendu](systems/LIGHTING.md) décrit le partage de la carte de profondeur entre ombres et volume, les limites par niveau de qualité, la transmission des membranes et les particules instanciées. Les réglages graphiques et la prise de vue sont indépendants du modèle de simulation.

## Génome
ID persistant, seed, version générateur, famille, origine, taille, membres, yeux, peau, tempérament, intelligence, régime, communication, pouvoir, mutation, stabilité, affinité, dangerosité. Séparer espèce, sous-espèce, mutation, individu. Génération déterministe à partir d'une configuration canonique et seed ; stocker aussi le résultat résolu pour éviter les changements après mise à jour. Bibliothèque d'étalons conçus manuellement, familles de squelettes, sockets typés, contraintes de proportions, collisions, locomotion et animations adaptées, raccords de matériaux, voix multicouches. Pas de combinaison incohérente. Mesurer diversité perceptible, pas uniquement permutations théoriques.
### Incubation simultanée dans la Volière des songes

Le [prisme](systems/DREAM.md) dessert trois nids persistants en parallèle de l’œuf astral. Les commandes `dream_weave`, `dream_turn` et `dream_hatch` séparent la dépense, le réglage gratuit et l’éclosion. Seule l’horloge partagée fait avancer les étapes. Les anciens mondes démarrent avec les nids vides. Le serveur vérifie la cohérence des heures de lumière entre chrysalides actives et papillons nés.

Pour `INS-105`, le génome v8 dépend de la graine et de la robe. Les heures de maturation et le nid d’origine appartiennent à son histoire. Le client explore les états dans l’ordre du nombre d’heures écoulées, avec au plus 64 combinaisons d’étapes pour une disposition donnée. Trois solutions peuvent commencer par des positions différentes du prisme. À durée égale, le calcul privilégie son réglage actuel. La [prévisualisation C++17](../unreal/DREAM.md) reprend cette règle.

### Tracé libre et mélange des Marées de verre

Le client et la simulation reconnaissent un trait fermé de 7 à 256 points entiers dans une grille de 1 000 unités de côté. La boîte englobante sert à normaliser le tracé. Des tests de longueur, de surface orientée et de nombre d’enroulements autour de points intérieurs distinguent l’anneau et les deux boucles du huit. Les deux sens, un départ quelconque et les orientations horizontale et verticale du huit sont pris en charge. La validation Python recalcule le signe à partir des points bruts. Le [calcul C++17](../unreal/TIDE.md) est testé hors moteur.

La commande `tide_cast` introduit le génome v7 pour [la raie spectrale](systems/TIDE.md). Le dessin est archivé dans la recette, tandis que le génome dépend du motif reconnu, de la dose, du nombre de tours et de la graine. Les recettes v6 et v7 partagent le même livre de stock. La validation remonte les mutations et recalcule les fonds de fiole à partir des naissances originales. La première installation de la raie ajoute la pollution à sa contamination dans la même action que le transfert. Le brouillon ne réserve aucun ingrédient.

### Identité et transfert dans le sas

Le [Sas des doubles](systems/MIRROR.md) réserve un couple résident et cellule dans la simulation. Les actions `mirror_open`, `mirror_probe`, `mirror_choose`, `mirror_advance` et `mirror_cancel` utilisent le même moteur dans le serveur local et dans Pyodide. Le moteur calcule les deux empreintes depuis la graine entière de 64 bits. Il expose seulement les mesures obtenues et vérifie le verdict lui-même. Les [fonctions C++17](../unreal/MIRROR.md) permettent de comparer les décisions avec Python hors moteur. La règle déterministe sert à retrouver une enquête en cours dans un jeu solo.

La simulation contrôle l’alimentation, le pack et la disponibilité de la destination à chaque avancée. Tant que les portes restent ouvertes, le résident conserve son habitat. La quatrième confirmation réalise le transfert, consigne le premier rapport individuel et libère la réservation dans la même action. Une inspection dans la cellule actuelle conserve l’état du résident. Le journal déduit ses trois billets des rapports. Le client reconstruit les deux modèles à partir d’un seul génome et interpole la progression entre les étapes confirmées. La rotation de la caméra et les effets sonores restent transitoires.

### Génération du Dragon des failles dans la version web

Le [Creuset](systems/CRUCIBLE.md) ajoute la génération v6 pour la seule action `distill`. Le catalogue expose les centres et le rayon des étoiles, les limites de dose, le cristal et les deux liquides. Le client exprime le geste en entiers sur une grille de 1 000 unités de côté. Le moteur recalcule les visites, la classe et le sens avant de vérifier le stock et de créer l’individu. L’aperçu JavaScript et le [calcul C++17](../unreal/CRUCIBLE.md) ne peuvent pas attribuer une récompense ou modifier l’inventaire.

Le formulaire local, les recettes de naissance et les fonds de fiole ont des durées de vie distinctes. Le formulaire accompagne les métadonnées des sauvegardes. Une recette accompagne son premier porteur. Les reliquats font partie de la simulation. La validation recalcule les traits d’origine, les mutations et la quantité restante par liquide. Le carnet relit les recettes initiales sans ajouter un second compteur de progression. Une version antérieure qui ignore ces champs doit reprendre une copie conservée avant migration.

Le rendu choisit un modèle spécifique à REP-110 à partir de la famille et conserve le squelette volant pour les règles d’habitat. Les autres familles de volants gardent leur apparence habituelle. Le salon, la galerie, le sanctuaire, la crypte et le comparateur utilisent le même constructeur de créature.

## Modules
Core, RitualEngine, CreatureGenome, ProceduralAnatomy, AlchemyEngine, CreatureAI, RelationshipEngine, ContainmentEngine, HybridizationEngine, MultiverseEngine, ContentPacks, CompatibilityMatrix, ContentFilters, ArtStyleResolver, FallbackAssets, ModdingSDK, SaveSystem.
Chaque pack déclare identifiant, version, dépendances, tags, assets, poids de génération, alternatives Core. Désactivation : bloquer nouvelles générations concernées, préserver identité/génome/historique, substituer apparence, tenue, animation, dialogue, VFX et décor ; données indisponibles conservées pour réactivation. Prévoir migration de sauvegarde et validation avant chargement. Filtres gore, sang, blessures, organes, démembrement, décomposition, fluides, sons, nudité adulte, tenues, flirt, romance, intimité suggérée, hallucinations, jumpscares, arachnophobie, parasites, distorsions, fréquence nocturne. Contenu Chibi toujours non sexualisé.
## Cibles de contenu (non produites)
Core à terme : 25–35 pièces modulaires, 30 branches, 100+ familles anatomiques, 500+ archétypes manuels, 3000+ composants, 50+ dimensions, 100 manifestations, 500 artefacts, 500 mutations, 400 pouvoirs, 200 malédictions, 300 comportements, 300 événements, 500 animations/locomotions. Catalogue ingrédients de base par catégorie : minéraux 100, poudres 100, liquides 120, végétaux 100, champignons 80, matières organiques 150, anatomiques 200, sérums 100, reliques 150, biomécaniques 100, dimensionnels 100, énergies 80, paranormaux 80, infernaux 100, cosmiques 100, synthétiques 100. Somme 1760 ; dérivés 5000+ visés. Chiffres non contractuels, dédupliquer entre Core et DLC.
Cibles DLC07–11 respectivement : ingrédients 150/150/250/200/250 ; animations 200/250/300/300/300 ; manifestations 50/50/80/100/100 ; accessoires 300/200/300/250/300 ; événements 100/150/150/250/150 ; VFX 100/100/250/150/250 ; SFX 150/200/300/300/250 ; équipements 80/100/200/100/150 ; habitats 15/20/25/15/25. Total archétypes 750, composants 2700. Gore/Horny : ingrédients 200/150, animations 200/150, matériaux 250/200, équipements 100/100, accessoires 50/250, décorations 150/150, manifestations 40/40, événements 100/100, comportements 50/80, VFX 150/80, SFX 200/150.
## Roadmap
P0 prototype : manipulation, cercle libre, propriétés ingrédients, générateur anatomique, manifestation, IA et persistance, atelier, habitat. Vertical slice proposée : quatre espaces, trois familles compatibles, une boucle complète avec incident et sauvegarde. P1 mutation, hybridation, réanimation, artefacts, construction, gore, économie. P2 assistants, automatisation, exploration dimensionnelle instanciée facultative, défense. P3 multijoueur facultatif, non requis.
## Validation
Tests de reproductibilité, validité anatomique, absence de clipping majeur, locomotion, transfert, sauvegarde/rechargement, désactivation/réactivation de chaque pack, filtrage des combinaisons incompatibles, simulation hors écran, performance et accessibilité. Les [essais du prototype web](ETAT_DU_JEU.md) ne valident pas encore la cible Unreal. Références visuelles fournies par le porteur : salle rituelle et combinaison de composants ; fichiers images à intégrer séparément. Les licences tierces sont des inspirations, pas des droits acquis.

## Fluidité et niveaux de détail · 0.16.0

Le [contrôleur](../web/src/performance.js) suit la cadence des images de jeu. En mode adaptatif, il descend par paliers de 100, 85, 70 et 55 % si une fenêtre de 1,5 s descend sous 32 images/s. Deux intervalles consécutifs de 250 ms ou plus, ou une cadence sous 10 images/s, conduisent au palier inférieur de 55 %. Une pointe isolée de 250 ms est ignorée pour le choix du palier. Quatre fenêtres consécutives à 54 images/s ou plus autorisent une remontée. Ce sont des seuils de décision. Les performances réelles dépendent du matériel et de la scène.

Dans le hall, le même tampon d’indices conserve les flammes et le halo du cercle. Selon la qualité, il affiche 32, 65 ou 100 % des 670 poussières et des 192 étincelles, arrondies au nombre supérieur. La photo remet toute la densité pour sa seule passe puis restaure le choix du jeu. Les réglages fixes ne changent pas en cours de jeu. Les formes des créatures et les collisions ne dépendent pas de la cadence.

**Mesure des temps d’image** conserve jusqu’à 600 intervalles entre deux images de jeu d’une même vue et résolution. La pause, le masquage de l’onglet, la photographie et les vues fixes mises en sommeil interrompent le chronométrage. La moyenne donne les images par seconde, la médiane mesure l’intervalle central et le 99ᵉ centile utilise le rang supérieur. À partir de 100 valeurs, le champ `low1Fps` vaut 1 000 divisé par la moyenne en millisecondes du 1 % des intervalles les plus longs. Ces mesures incluent les attentes de présentation et de simulation. Elles ne mesurent pas isolément la durée du calcul GPU.

**Protocole matériel.** Consigner le GPU, la version du navigateur, la résolution interne, le réglage de qualité et l’alimentation. Commencer par une minute de chauffe puis capturer un relevé de référence dans le hall. Sur ordinateur, viser une surface interne de 1 920 × 1 080. Sur téléphone, noter aussi la température et comparer le début à la fin de la séance. Rejouer dix invocations sur le même appareil à réglages constants. Exporter le JSON avant de changer de pièce ou de résolution. Séparer ces résultats des essais sur moteur logiciel. Le [script de contrôle](../web/profile_smoke.py) automatise le premier relevé et ajoute la description WebGL dans son seul fichier de test.

## Relevés par passe · 0.19.0

Dans **Paramètres → Affichage**, activer **Mesure des temps d’image**, reprendre la partie, puis exporter le JSON au même endroit. **Détail des résidents selon la distance** active la décimation selon la taille apparente et le niveau graphique. Désactiver cette option permet de mesurer les maillages complets. La photo force le niveau complet dans les deux cas.

- Le temps d’affichage est la différence entre deux rappels d’animation consécutifs de la même scène. La médiane résiste aux pics isolés. P95 et P99 utilisent les rangs supérieurs de 95 et 99 % des valeurs classées, dès 20 et 100 intervalles. La fenêtre retient jusqu’à 600 valeurs. La fenêtre et les requêtes en attente sont vidées lors d’un changement de scène, de résolution ou de réglage visuel.
- `submit` mesure la durée de l’appel de dessin sur le fil JavaScript. Cela inclut les blocages éventuels du pilote pendant la soumission. `primitives` regroupe les appels, triangles, points et lignes de toutes les passes graphiques, dont les ombres et les reflets.
- `gpu` utilise [EXT_disjoint_timer_query_webgl2](../web/src/render-profile.js) quand le contexte l’autorise. Le jeu vérifie la disponibilité avant de lire une requête. La file accepte huit requêtes en vol. En cas de perte du contexte ou d’horloge discontinue, les requêtes en attente sont abandonnées. Les durées manquantes restent nulles. Le JSON donne le nombre de mesures reçues, en attente ou écartées. Les durées d’affichage, de soumission et de dessin se recouvrent.
- Le jeu n’exporte aucun identifiant de périphérique. Le [script de laboratoire](../web/profile_smoke.py) ajoute localement le nom du moteur graphique et la version de Chromium pour les comparaisons. Depuis `web` après `npm run build`, lancer `python -B profile_smoke.py --scene gallery --frames 200 --output galerie.json`. Refaire avec `--full-mesh` et un autre nom de fichier. Douze vues sont proposées. `--software` vérifie le protocole sur SwiftShader.

Un contrôle logiciel sur la galerie de la première garde à 390 × 692, qualité Performance, a donné 144 056 triangles par image avec réduction et 169 860 sans réduction sur cette révision. La charge de la machine partagée varie. Les centiles sur le matériel cible, dont un téléphone et des GPU intégré et dédié, restent à relever à charge constante.

### Arrêt du dessin au repos

Avec **Effets de mouvement** désactivés, les commandes, l’horloge du jeu et les annonces du rituel restent à l’écoute. Une pose fixe ne repasse plus par WebGL à chaque rafraîchissement. Les entrées de caméra, changements de pièce, rotations de fiole, mises à jour du monde et photos réactivent le dessin. La marche assistée et le portage peuvent continuer sans touche maintenue. Les instants sans soumission sont écartés du profil.

Le [parcours de contrôle](../web/idle_smoke.py) intercepte les quatre commandes de dessin WebGL 2 sur le canevas principal. Dans une partie neuve à 600 × 420, 60 % de densité, qualité 0,55 et horloge manuelle sous Chromium avec SwiftShader, le sanctuaire immobile passait 63 commandes par image, la serre 25 et la crypte 23. Le nouveau parcours observe **zéro commande** pendant six rafraîchissements au repos dans chacune de ces pièces. Après une photo F8 et réactivation du mouvement, la crypte soumet de nouveau 23 commandes par image. Le [Carrefour des feux](../web/crossing_smoke.py) vérifie séparément les deux marches assistées après reprise. Une commande de dessin n’est ni une mesure de consommation électrique ni un relevé de cadence sur téléphone.

## Chargement des pièces

Le menu ne télécharge plus le moteur 3D. La première scène réunit le hall, la galerie et la crypte pour les trois lieux de départ des testaments. Les [onze autres salles](../web/src/room-loader.js) chargent leurs éléments de décor à la première visite. Les deux parties de l’aile, maquette et sentinelle, arrivent ensemble. Une demande simultanée partage le chargement en cours. En cas d’interruption, le jeu conserve la pièce précédente. Au chargement d’une sauvegarde, la récupération du décor précède l’installation du monde signé.

Mesures sur le build HTTP de la version 0.19.0 avec Chromium et les mêmes modèles, avant et après découpage. Le compteur cumule les URLs JavaScript distinctes du navigateur depuis l’ouverture du menu. Les octets gzip sont calculés localement fichier par fichier au niveau 6. Les images, le CSS, le moteur Python autonome et les données de partie sont exclus.

| Étape | Fichiers JS | Octets avant | Octets après | Gzip avant | Gzip après |
|---|---:|---:|---:|---:|---:|
| Menu | 5 → 3 | 1 215 520 | 408 103 | 408 944 | 159 647 |
| Première partie, hall inclus | 9 → 12 | 1 762 385 | 1 478 695 | 625 940 | 510 101 |

Le menu demande 66,4 % de JavaScript en moins avant compression. Au premier rituel, la baisse cumulée est de 16,1 %, pour trois requêtes supplémentaires. Les tailles des fichiers évoluent à chaque ajout de contenu. Il reste à chronométrer le lancement avec une vraie connexion mobile.

Dans `web/`, lancer `npm run build` puis `python -B arrivals_smoke.py`. Le scénario vérifie le menu, interrompt deux téléchargements, recharge la sauvegarde et visite les onze pièces avec une seconde entrée dans l’aile. `node --test test_room_loader.js` contrôle le partage de requêtes, les refus et la reprise.

## Plans de niveau pilotés par les données

[levels.js](../web/src/levels.js) décrit chaque dimension par ses îlots, ses liaisons, ses îlots à butin et ses arches. Le module n’importe pas Three.js. La collision, la piste assistée, la mini-carte, la maçonnerie et les tests lisent cette même source, ce qui exclut un pont visible mais infranchissable. La piste suit les distances les plus courtes du graphe, calculées une fois au chargement.

**Compatibilité.** Le format de sauvegarde et le serveur ne changent pas. La simulation ne connaît que trois indices d’éclats. La position de la caméra, conservée par le client, n’est reprise que si elle reste praticable.

**Coût.** L’horizon recule avec la longueur du plan et la poussière garde sa densité. Ces scènes contiennent donc plus de géométrie que l’ancien plan. Aucun relevé sur GPU physique n’a encore été fait, à ajouter au protocole de G05.

## Intégration continue

| Contrôle | Commande | Quand |
| --- | --- | --- |
| Règles de simulation | `python -m unittest discover -s prototype` | Chaque push |
| Catalogues, capacités, recettes | `tools/validate_*.py` | Chaque push |
| Cohérence de l’avancement | `python tools/avancement.py` | Chaque push |
| Règles et géométrie du client | `npm run test:client` dans `web/` | Chaque push |
| Serveur, relais et parité des tracés | `npm run test:server` dans `web/` | Chaque push |
| Édition publiée sur Vercel | `npm run build:static` dans `web/` | Chaque push |
| Traversées en navigateur | `npm run build` puis `npm run audit:levels` | À la main, Playwright requis |
| Autres parcours `*_smoke.py` | Voir le [guide web](../web/README.md) | À la main |

Les trois contrôles web s’exécutent en parallèle dans [web-tests.yml](../.github/workflows/web-tests.yml). Tout fichier `web/test_*.js` est découvert automatiquement : la liste tenue à la main dans `package.json` pouvait oublier un test.

## Registre des décisions

| Sujet | Décision | Statut | Ce qui la ferait changer |
| --- | --- | --- | --- |
| Simulation | Python pur, déterministe, sans dépendance au rendu | Testé | Un moteur cible incapable de l’embarquer ou de la porter |
| Client jouable | Three.js et WebGL 2 | Testé sous Chromium logiciel | Un budget d’image intenable sur l’appareil minimal |
| Édition autonome | Pyodide et WebAssembly, même simulation | Testé | Un temps de chargement mobile trop long, à mesurer |
| Moteur cible | Unreal Engine 5.6 | **Proposé** | La scène de réception [G06](../unreal/CONTROLE.md), non exécutée |
| Plans de niveau | Données communes au jeu et aux tests | Testé | Un besoin de relief ou d’étages que ce format ne décrit pas |
| Binaires volumineux | Hors de Git standard, pipeline LFS à définir avant import | Proposé | Le premier import de sculptures ou d’animations sources |

Tant que G06 reste ouvert, toute nouvelle règle va d’abord dans la simulation, jamais seulement dans un client. C’est ce qui garde le choix du moteur réversible.
