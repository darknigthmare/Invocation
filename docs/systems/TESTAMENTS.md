# Les onze testaments

## Choisir une partie

Depuis le menu, ouvrir **La première garde → Modes et récits**. Si une sauvegarde automatique existe, la même commande est proposée sous **Nouvelle partie**. Choisir une clause, examiner la situation, puis **Signer et commencer**. Seule la sauvegarde automatique est remplacée. La partie classique, la première garde guidée et les huit relèves restent accessibles.

Les dix récits s’ouvrent sur une lettre. Chacun se poursuit par quatre actes reliés à des actions ordinaires de la demeure. Le joueur peut anticiper plusieurs actes. Les lettres se lisent dans l’ordre et les primes se réclament une seule fois, à hauteur de **45, 80, 120 et 200 crédits**. La dernière dévoile un titre. La partie continue, avec ses conditions de départ et les alertes éventuelles.

| Mode | Situation | Première demande | Solde initial |
| --- | --- | --- | ---: |
| Carrière | La maison sans maître | Invoquer par la Rose des liens | 500 |
| Bac à sable | Les clefs sous le lierre | Récolter les trois variétés de la serre | 5 000 |
| Créatif | Le huitième miroir | Donner vie à une sculpture | 5 000 |
| Cauchemar | Six heures avant l’aube | Fermer une des deux failles | 150 |
| Collectionneur | L’atlas inachevé | Faire éclore un œuf | 1 000 |
| Chercheur | La preuve par deux | Extraire deux recettes dans la Verrière | 1 000 |
| Confinement | Le serment du guet | Fermer une des deux failles | 430 |
| Réanimation | La chambre d’ambre | Restaurer l’empreinte du spectre disparu | 500 |
| Cosmique | Le ciel dans un puits | Ramener trois prélèvements | 500 |
| Infernal | Les hôtes du brasier | Échanger deux saluts à la Confluence | 430 |
| Personnalisé | Huit récits au choix avec économie ordinaire | Selon le récit | 150 à 1 000 |

**F3** ou **Pause → Mon testament** ouvre la lettre dans la demeure. **Rejoindre** mène au lieu du prochain objectif. Les actes validés se déplient pour consulter la correspondance. Les crédits et les matières des situations de départ tiennent compte de la construction et des invocations déjà réalisées. Dans les deux modes à volonté, le réassort complète le solde jusqu’à 5 000 crédits et chacun des 384 stocks jusqu’à 20 unités. En stockant davantage on conserve le surplus.

## Variations et horloge

Le mode personnalisé combine huit récits, cinq situations, trois réserves et trois fréquences, soit 360 variantes. Les douze [sélections](../CONTENT_PACKS.md) sont indépendantes du mode. Le fonds de base est sélectionné au premier affichage.

Les alertes récurrentes de Cauchemar et Confinement reviennent toutes les six et douze heures de simulation respectivement. Le compte à rebours continue en expédition et durant une ronde conjointe. La cloche cherche une cellule alimentée, occupée, visible et sans faille. Elle garde le silence si aucune ne convient et inscrit ce répit au registre. L’isolement et les trois symboles restent disponibles sur une cellule privée de courant. Régler la fréquence sur « Sur demande » lors du choix personnalisé laisse intactes les failles de départ.

## Cabinet de sculpture

En Créatif, choisir **Sculpter** dans le testament. Sélectionner la morphologie parmi les huit du catalogue, puis une famille visible. Les matières, couleurs, tailles et traits sont limités aux combinaisons prévues par le modèle. Chaque espèce garde ses ornements. Les caractères disponibles sont curieux, docile, solitaire et territorial.

Faire glisser la maquette ou utiliser les flèches quand le cadre a le focus. Toucher une articulation rapproche le sélecteur correspondant. Les commandes sous le portrait donnent accès au gros plan, à trois éclairages, à cinq attitudes, à la voix et à la photo **F8**. **Variation** change le dessin et la graine. Les 32 états les plus récents sont accessibles pendant l’édition.

La balance sous la maquette bloque le cadrage et affiche une règle graduée, de zéro à quatre mètres sur le plan passant par le centre du socle. Le corps reste en perspective. Un membre avancé paraît plus grand que le même membre à l’arrière. La vue de détail revient au cadrage libre.

La dernière maquette valide est sauvegardée à chaque changement et peut être transférée par **F2**. Elle n’occupe aucune cellule. **Donner vie** crée un résident indépendant, de génome v11. Le numéro de création empêche la répétition de la commande. La reprise du même modèle dans **Grimoire → Journal → Remodeler** ouvre une copie de son état actuel. L’écho d’une sculpture et ses descendants ne donnent pas droit à une silhouette supplémentaire. Une fiche masquée suspend sa maquette.

## Contrôles de réception

- [Simulation des dix histoires](../../tools/testaments.py) par `python tools/testaments.py`. Quarante actes, transfert portable avant et après chaque prime, quarante duplications refusées. La simulation utilise les coûts des actions, les horloges et les ressources des modes. Les heures de jeu simulées ne mesurent pas la durée réelle d’une session.
- [Tests du monde](../../prototype/test_chapters.py) pour les 360 configurations, les calendriers, les entrées invalides, les réserves libres et les 358 familles.
- [Tests des maquettes](../../web/test_clay.js) pour la correspondance JavaScript et Python des 358 variations, les graines limites et l’annulation.
- **Chromium** avec [départ personnalisé](../../web/testament_smoke.py), dialogue à la Confluence, première lettre et reprise. Le [cabinet](../../web/clay_smoke.py) couvre le changement de traits, une graine de 64 bits, la photo, le transfert F2 avant naissance, les petites largeurs, la prime et la réouverture depuis le journal. Ce contrôle logiciel ne mesure ni la facilité de découverte par un nouveau joueur ni la vitesse sur un téléphone physique.
- [Audit de la règle](../../web/ruler-audit.mjs) par `node web/ruler-audit.mjs`. Deux tailles extrêmes par fiche et cinq attitudes donnent 3 580 poses. Les 17 900 projections des graduations coïncident à moins de 0,001 pixel dans le calcul de la caméra. Les enveloppes rotatives utilisent au plus 89,55 % de la largeur minimale et 92,06 % de la hauteur minimale prévues. Ce calcul porte sur les maillages opaques et les poses échantillonnées.
