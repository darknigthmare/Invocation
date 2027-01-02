# Bible de production · Les voix de verre · 0.19.0

Le [bilan jouable](ETAT_DU_JEU.md) répertorie ce qui fonctionne déjà. Chaque ligne décrit **un résultat vérifiable** dans son domaine. « Terminé » vaut pour la scène de réception indiquée. « À commencer » désigne un travail sans première implémentation de cet objectif. « En cours » signifie qu’une partie de ce résultat est testable. Un domaine jouable peut ainsi avoir un objectif à commencer. Les étapes livrées restent dans le [registre des preuves](AVANCEMENT.md).

## Six priorités techniques

| ID | Objectif | État | Condition de clôture |
| --- | --- | --- | --- |
| G01 | [Peaux, pelages et yeux](systems/LIGHTING.md) | Terminé | Sur les trois premiers résidents, contrôler en gros plan la fourrure à contre-jour, la cornée humide et le volume musculaire en mouvement. Éprouver les raccords de matière sous trois éclairages. |
| G02 | [Appuis et collisions](../web/src/creature-motion.js) | Terminé | Passer du sol horizontal à une marche et une rampe. Relever les contacts au sol et les intersections avec la porte pour deux tailles de bipèdes et de quadrupèdes. |
| G03 | [Identité des 358 fiches](../web/src/heraldry.js) | En cours | Les six motifs dédiés et les 352 variantes identifient les fiches. Produire pour chaque fiche une silhouette, un mouvement et une voix validés par la direction artistique. Commencer par une espèce de chaque morphologie. |
| G04 | [Réactions et destruction](systems/AUDIO_VFX.md) | Terminé | Après la vitre de cellule, faire réagir un deuxième matériau au choc. Vérifier les impacts derrière une cloison, la reprise après sauvegarde et le mode de mouvement réduit. |
| G05 | [Détail et visibilité](../web/src/creature-detail.js) | En cours | Mesurer les mêmes trajets sur mobile, GPU intégré et GPU dédié. Exporter le temps médian et le 95e centile avec et sans réduction géométrique. Examiner ombres et transitions de distance. |
| G06 | [Unreal 5.6 et Niagara](../unreal/CONTROLE.md) | En cours | Les 42 éclats passent le calcul Vulkan logiciel à neuf cadences. Trois squelettes et 18 prises contrôlés dans Three.js et Blender. Compiler dans l’éditeur, importer les six GLB, brancher le graphe Niagara, jouer la séquence et comparer les captures et mesures aux mêmes instants dans Three.js. |

## Vingt objectifs de jeu

| ID | Domaine | État | Scène de réception |
| --- | --- | --- | --- |
| J01 | [P0 · Manipulation](systems/INTERACTION_ENGINE.md) | Terminé | Lâcher la fiole à mi-versement, la ramasser et contrôler la somme des volumes versés, perdus et restants après reprise. |
| J02 | [P0 · Tracé](systems/RITUAL_ENGINE.md) | En cours | Ajouter un troisième motif libre. Constituer un corpus de dessins de joueurs et compter les confusions par paire. |
| J03 | [P0 · Invocation](systems/RITUAL_ENGINE.md) | Terminé | Sur trois générations, modifier un parent et vérifier que les traits hérités à la naissance restent attribués aux bons donneurs. |
| J04 | [P0 · Créatures](systems/CREATURE_AI.md) | Terminé | Faire se croiser deux sujets de taille extrême et un banc. Relever les contacts des pattes et les intersections des ailes image par image. |
| J05 | [P0 · Confinement](systems/CONTAINMENT_ENGINE.md) | Terminé | Faire passer un grand sujet ailé dans les deux sens du sas, interrompre à chaque porte et vérifier position et verrouillage au retour. |
| J06 | [P0 · Conservation](systems/SAVE_AND_PACKS.md) | En cours | Couper un appareil pendant une sauvegarde puis transférer la dernière version lisible sur un second appareil. Comparer les stocks et les horloges. |
| J07 | [P1 · Incidents surnaturels](systems/MIRROR.md) | Terminé | Déclencher une apparition après deux chocs témoins dans une seule aile. Vérifier que l’aile intacte conserve son historique. |
| J08 | [Modes et récit](../web/relief_smoke.py) | En cours | Sur les huit départs, relever l’heure du premier ordre, le nombre de vitres brisées et la réussite sans aide lors de premières parties. |
| J09 | [P1 · Atelier et ressources](systems/ALCHEMY_ENGINE.md) | Terminé | Doter une deuxième machine d’un geste propre. Interrompre le geste à mi-course sans perdre ni doubler les ingrédients. |
| J10 | [P1 · Commandes et livraison](systems/DELIVERY.md) | Terminé | Grouper deux marchandises dans un colis, le porter en réserve et reprendre la partie avant le déballage. Contrôler chaque quantité. |
| J11 | [P1 · Incubation et nurserie](systems/DREAM.md) | En cours | Confier le prisme à un joueur ayant deux besoins lumineux opposés. Relever les alternances et les éclosions. |
| J12 | [P1 · Évolution](systems/EVOLUTION_ENGINE.md) | Terminé | Échantillonner les transmissions sur plusieurs lignées. Séparer correspondances uniques et partagées avant de mesurer les taux. |
| J13 | [P1 · Crypte](systems/CRYPT.md) | Terminé | Archiver une empreinte, laisser partir son sujet, puis restaurer l’écho après un transfert de partie sans dupliquer les souvenirs. |
| J14 | [P1 · Progression](systems/ECONOMY_ENGINE.md) | Terminé | Mesurer durée, crédits et ruptures de stock de plusieurs campagnes jusqu’au dernier rang. Examiner chaque blocage avant rééquilibrage. |
| J15 | [P1 · Architecture modulaire](systems/WING.md) | Terminé | Ajouter une quatrième pièce. Parcourir chaque plan autorisé et refuser un retrait qui couperait un occupant de la sortie. |
| J16 | [P2 · Assistants et défense](systems/WING.md) | Terminé | Donner un trajet indépendant au renfort. Envoyer les deux assistants à la même alerte, puis vérifier une seule intervention et une seule dépense. |
| J17 | [P2 · Automatisation](systems/WING.md) | Terminé | Alterner les priorités pendant une série de pannes. Vérifier la file, les délais et le registre après rechargement. |
| J18 | [P2 · Exploration](systems/DIMENSION_ENGINE.md) | Terminé | Créer une bifurcation à énigme. Sauvegarder sur chaque branche et rejoindre le sanctuaire avec un seul butin. |
| J19 | [Contenus et confort](systems/UI_UX.md) | Terminé | Parcourir les blasons à la manette et au tactile. Filtrer par ressource, désactiver son pack et contrôler la sélection et la lisibilité. |
| J20 | [P3 · Coopération facultative](systems/WHISPERS.md) | Terminé | Relier deux appareils, couper la connexion entre les deux choix et rejouer le second choix. Une paire valide consomme la ressource une seule fois. |

## Les voix de verre

- **J03, J12 et G03.** La [Chambre de nacre](systems/NACRE.md) propose 32 tables, deux gardiennes et quatre voies. Les [contrôles des commandes](../web/test_current.js) parcourent 31 961 états. En [navigateur](../web/pearl_smoke.py), deux générations traversent une reprise, deux transferts, une assimilation et une symbiose.
- **G06.** Les [deux gardiennes](../unreal/GARDIENNES.md) ont deux densités de maillage et deux prises par fichier. Les quatre GLB ont été relus et animés dans Blender. Le passage dans l’éditeur Unreal reste à effectuer.

- **J03, J09 et G03.** La [Forge des orages](systems/FORGE.md) relie les quinze machines Cyber à 45 plans d’assemblage. Les [contrôles](../web/test_turbine.js) couvrent 276 480 circuits et 38 016 positions des pièces. La [première machine](../web/turbine_smoke.py) traverse la sauvegarde, l’achat et l’allumage en jeu.

- **J03, J19 et G03.** La [Nef des parallaxes](systems/PARALLAXES.md) offre douze pièces à observer et quatorze traversées. [Le calcul des commandes](../web/test_parallax.js) couvre les 8 064 réglages de départ. Le [parcours de visite](../web/observatory_smoke.py) va du verre au journal du premier visiteur.

- **J03 et G03.** Le [Carillon des dons](systems/CARILLON.md) met en jeu 42 actifs, 42 passifs et 21 résistances. Les [1 512 variantes](../tools/carillon.py) ont une solution vérifiée. Le cristal abyssal de la Rose choisit une des quatre combinaisons par fiche.

- **J02 et J03.** La [Rose des liens](systems/RITUAL_ENGINE.md) relie les six pierres, le dosage, le ciel et les deux battements à la naissance. Les [essais](../prototype/test_rose.py) couvrent les 358 cibles et les 384 pigments. La [reprise dans le navigateur](../web/rose_smoke.py) conserve un demi-trait, la réserve et la figure reproductible.

- **J03 et J12.** Le [banc des huit morphologies](systems/EVOLUTION_ENGINE.md) croise 128 lignées issues des 358 archétypes, soit 896 naissances, 896 mutations et 384 transferts autonomes. Les relevés des 4 592 caractères restent identiques après reprise.

- **J10.** Les [passerelles à pied](systems/DELIVERY.md) suivent les 124 plans. La caisse peut être posée, orientée et lancée. Ses deux ou trois lots restent liés jusqu’au déballage. Le [transfert entre profils](../web/rooms_smoke.py) reprend sur le pont, avec les quantités intactes.

- **G03 et contenus.** Quinze compagnons de poche possèdent une silhouette, des accessoires, des mouvements et des appels dédiés. Le [Panier des lucioles](systems/FIREFLIES.md) les fait intervenir dans la recherche d’objets, les semis, la collecte et l’entretien des cellules. Le [contrôle de trajectoire](../web/basket-audit.mjs) couvre leurs 1 080 sauts aux deux tailles.

- **G05.** Le [relevé de rendu](TECHNICAL_DESIGN.md) distingue les intervalles d’affichage, la soumission et les passes WebGL. [Douze vues](../web/profile_smoke.py) peuvent être mesurées avec et sans réduction des maillages. Le contrôle aux deux niveaux dans la galerie utilise SwiftShader.

- **J08 · Récits.** Les [onze testaments](systems/TESTAMENTS.md) donnent accès aux dix récits et au départ personnalisé. [Quarante actes simulés](../tools/testaments.py), 360 départs assemblés, une première lettre ouverte après une Confluence et un résident v11 modelé dans le [cabinet de sculpture](../web/clay_smoke.py). Les premières relèves sans aide demeurent à observer.
- **J02, J08, J11.** Le [Carnet d’essais](systems/FIELDWORK.md) sépare les gestes assistés, les contrôles et les premières parties déclarées. Les [8 900 tracés](systems/TIDE.md), les 32 relèves et les trois parcours du prisme éprouvent les calculs. Les mesures sur des joueurs volontaires restent à recueillir.

- **J04.** À [La Confluence](systems/CREATURE_AI.md), les deux résidents se répondent individuellement. Les [1 202 poses](../web/test_confluence.js) couvrent les deux tailles extrêmes et les 24 raies. Le [carnet](../web/confluence_smoke.py) survit aux deux reprises.
- **J05.** Le [grand sas](systems/MIRROR.md) éprouve les ailes à pleine échelle. Quatre passages par modèle et [2 883 poses contrôlées](../web/test_airlock.js), dont un dragon plus large que la porte avant repli. La [reprise](../web/airlock_smoke.py) conserve le verrou, le sens et le quai.
- **J06.** Les [quatre arrêts de processus](../web/crash_smoke.py) préservent un état complet après transfert entre deux profils sur deux origines. [F2](../web/recovery_smoke.py) restaure un secours même avec deux emplacements illisibles. Une interruption d’alimentation réelle reste à vérifier.
- **J07.** [Deux incidents dans la même travée](../prototype/test_witnesses.py) donnent une apparition. Une alerte isolée à temps ou une cellule évacuée ne donnent aucun témoin. Une [réponse commencée](../web/voices_smoke.py) reprend au deuxième signe et ne modifie aucune faille.
- **J01 et J09.** Le [laboratoire](systems/ALCHEMY_ENGINE.md) relie les quatre machines à 52 préparations. Les [essais](../prototype/test_retort.py) interrompent chaque geste, contrôlent les 100 niveaux de soutirage et comparent les stocks à l’établi. Le [transfert entre origines autonomes](../web/workshop_state.py) conserve deux charges entamées, un tissage, une Rose et une partition.
- **J09.** Le [mortier](../web/mortar_smoke.py) reprend une course interrompue, permet de restituer un chargement et donne les mêmes quantités que la recette rapide. Les [tests du plateau](../prototype/test_mortar.py) interrompent la course aux 400 positions et vérifient les trois quantités.
- **J13.** [Le départ d’un résident](../prototype/test_reliquary.py) libère sa cellule. Le [transfert entre profils](../web/amber_smoke.py) conserve l’ambre, le choix de l’empreinte et le lien de filiation. L’écho repart avec une mémoire vierge.
- **J14.** Les [quatre campagnes](../tools/campagnes.mjs) atteignent Transcendant en 20 à 25 heures de simulation, avec trois reprises chacune. Un passage à zéro crédit et deux types de rupture ont été testés. Le [livre des comptes](../web/career_smoke.py) reste lisible après transfert de profil.
- **J16.** [Éclat](../prototype/test_spark.py) traverse les 124 plans de trois et quatre pièces en commençant par le vivarium. En [secours conjoint](../web/spark_smoke.py), l’alerte unique consomme un seul cristal. L’isolation gratuite reste disponible.
- **J18 · Plans.** Les trois dimensions ne partagent plus un seul plan. Le [level design](systems/LEVEL_DESIGN.md) donne les formes et les mesures. Les [règles d’espace](../web/test_levels.js) portent sur chaque point praticable et l’[audit en navigateur](../web/levels-audit.mjs) joue les trois traversées avec une reprise. La lecture des plans par des joueurs reste à observer.
- **J18.** Le [carrefour](../web/crossing_smoke.py) lie chaque serment à une seule rive. Les [36 traversées](../prototype/test_crossroads.py) reprennent la sauvegarde après chaque levier, la collecte et le retour.
- **J19.** Les [358 récoltes](../web/test_folio.js) et le [parcours de commande](../web/heraldry_smoke.py) couvrent huit filtres, la manette standard simulée, les gestes tactiles Chromium et la désactivation du pack affiché. La fiche de remplacement et le filtre survivent au chargement.
- **J19 · Sélections.** Les [douze sélections](CONTENT_PACKS.md) et les 358 masques individuels se combinent avec les six filtres. [Vérification en partie](../web/collection_smoke.py) de la reprise des soins et de l’identité après rechargement.
- **J20.** L’[Accord de verre](../web/duplex_smoke.py) relie deux profils isolés via un serveur local ou WebRTC. Les deux profils rechargent après une coupure, puis trois renvois du second choix laissent le même reçu et une seule dépense. Un deuxième tour passe par lettres. Le matériel de test est commun aux deux profils.

## Résultats des eaux du Trèfle

- **G01 et G03.** Dans l’[atelier des portraits](systems/LIGHTING.md), les trois résidents de la garde ont été examinés sous les trois éclairages. Le [banc des huit morphologies](../web/test_guild.js) accompagne neuf voix dédiées. Les 358 fiches restent à approuver individuellement par une direction artistique.
- **G02.** Les [sondes de mouvement](../web/test_resident_motion.js) relèvent 88 poses sur deux morphologies, deux tailles de génome, deux lieux et onze instants. Les pieds suivent une marche et une rampe en Galerie. Les échantillons des appendices restent à l’intérieur des limites testées. La présentation des grands sujets réduit leur encombrement dans la cellule. Les croisements et le transit dans le sas relèvent de J04 et J05.
- **G04.** Le [cadre](../web/test_framing.js) se brise et revient en trois gestes. Les morceaux retrouvent leur état après rechargement, y compris en mouvement réduit. Le [contrôle audio](../web/audio_smoke.py) compare le bois, les gravats et la restauration à découvert et derrière un mur du hall.
- **J01 et J10.** Les [essais de l’atelier](../web/workshop_smoke.py) suivent les 100 ml de départ après chute puis les deux lots de la commande après reprise en réserve.
- **J02.** Le Trèfle se dessine librement. Le [bilan des 6 500 essais synthétiques](systems/TIDE.md) sépare les refus et les confusions. La collecte auprès de joueurs reste à faire.
- **J15.** Les [essais de plans](../prototype/test_workshop.py) couvrent les 108 plans connectés à quatre pièces. Avec la Verrière inoccupée, 66 retraits conservent les liaisons et 42 sont refusés.

## Résultats de la relève

Pour reproduire les contrôles J03, J12 et J17, lancer `python -B tools/validate_watch.py` depuis la racine. Le banc fixe les identifiants de ses propres sujets en mémoire. Les parties du joueur gardent leurs identifiants habituels.

- **J03 et J12.** Seize lignées de bipèdes forment 112 hybrides en trois générations. Chaque naissance est suivie d’une mutation du donneur, chaque génération d’un rechargement. Sur 560 caractères, 296 correspondent aux deux parents (52,86 %), 130 au premier seul (23,21 %) et 134 au second seul (23,93 %). Ces fréquences décrivent cet échantillon. L’ordre des parents suit leurs identifiants.
- **J17.** Douze séries de trois alertes avec panne alternent les trois priorités et le renfort. Sur 30 heures, Myr assure 30 interventions et Éclat six. Les 36 failles sont isolées avant le choc et refermées manuellement. Six cristaux sont consommés. Le registre conserve ses 64 derniers événements.

## Ordre conseillé

Réunir les essais J02, J08 et J11 dans le [carnet](systems/FIELDWORK.md). Conserver le premier essai, la méthode de saisie et le recours éventuel aux aides. Tester J06 avec deux appareils dédiés et une copie de partie. Pour G05, comparer sur chaque appareil le même trajet avec deux niveaux de détail. Soumettre les silhouettes, mouvements et voix de G03 à la direction artistique. Compiler et contrôler la [scène de réception G06](../unreal/CONTROLE.md) dans l’éditeur 5.6.
