# Abyssarium · Édition web 0.5.0

Prototype solo à la première personne, en français. Le client Three.js utilise WebGL 2 et les modules Python simulent le monde. Le jeu fonctionne hors ligne une fois compilé. Dans l’archive prête à jouer, suivre le fichier `LIRE-MOI.txt` à la racine.

**Mise à jour depuis 0.1.0, 0.2.0, 0.3.0 ou 0.4.0** — Consulter [Sauvegardes](#sauvegardes) avant de lancer une nouvelle installation.

Pour découvrir cette version, essayer la [Crypte des Échos](#crypte-des-échos), la [Nurserie astrale](#nurserie-astrale), la [Serre des Veilles](#serre-des-veilles) et les [automates](#automates-et-registre). Les [commandes](#commandes) et les [réglages graphiques](#image-et-performances) permettent d’adapter l’exploration.

## Déploiement sur Vercel

1. Dans Vercel, importer le dépôt GitHub `darknigthmare/Invocation` ou connecter le dépôt au projet existant dans **Settings → Git**. Choisir la branche de production `main`. Conserver la racine du dépôt comme **Root Directory**, car le moteur a besoin des répertoires `data` et `prototype`.
2. Laisser le préréglage **Other** et les commandes de [vercel.json](../vercel.json). Le site distribue uniquement `web/dist`. Les futurs envois à `main` déclenchent un déploiement lorsque l’intégration Git est active. Un déploiement temporaire de la CLI doit être rattaché à un compte Vercel avant son expiration. Ce rattachement et la connexion Git sont deux opérations distinctes.
3. Vérifier la page d’accueil, ouvrir le grimoire et commencer une partie. Faire éclore un œuf depuis **N**, recharger la page puis choisir **Continuer**. Les images, le moteur, les polices et les données sont servis par la même origine.

Pour reproduire la compilation à partir de la racine du dépôt avec Node.js 24 et npm 11, utiliser les commandes suivantes.

```sh
npm ci --include=dev --prefix web
npm run build:static --prefix web
npm run preview:static --prefix web
```

Le premier chargement du grimoire ou de la simulation télécharge le moteur Pyodide 0.27.7 avec Python 3.12.7. Le navigateur doit prendre en charge WebGL 2, WebAssembly, les Web Workers et le stockage local. Les fichiers compilés nécessitent un serveur HTTP ou HTTPS qui fournit le type `application/wasm`. Le worker appelle la même simulation que le serveur local. La partie et la clé de profil restent dans le navigateur. Cette protection locale ne garantit pas l’intégrité face au propriétaire de l’appareil.

**Avant toute migration**, conserver l’adresse d’origine. Un autre navigateur, une autre origine, un domaine personnalisé ou un nouvel aperçu ne reprennent pas la partie. Les sauvegardes locales signées par le serveur Python restent associées à cette installation. Ne jamais copier `web/.runtime` dans un répertoire publié.

Pour tester l’édition autonome depuis `web/`, lancer `python -B static_smoke.py` après `npm run build:static`. Le test exige Chromium et Playwright. Il refuse les requêtes à une API de jeu ou à un domaine externe et vérifie la reprise avec de nouveaux workers. Les deux modes de compilation remplacent le contenu de `dist`. Refaire `npm run build` pour revenir à l’édition locale.

## Lancer depuis les sources

Prérequis testés sous Linux avec Python 3.12, Node.js 24 et npm 11. Un navigateur récent avec accélération matérielle est conseillé. Depuis la racine du dépôt, exécuter les commandes suivantes.

```sh
cd web
npm ci
npm run build
python -B server.py --open
```

Le serveur écoute sur `http://127.0.0.1:3000`. Garder le terminal ouvert et utiliser Ctrl+C pour l’arrêter. L’option `--open` ouvre le navigateur par défaut. Sans cette option, utiliser l’adresse affichée. Pour modifier le client à chaud, laisser le serveur Python actif et lancer `npm run dev` dans un second terminal depuis `web/`. Vite relaie les appels vers le serveur Python. Pour un hébergement statique, utiliser la commande `npm run build:static` décrite plus haut.

## Premiers pas

1. Choisir **Nouvelle partie**. Le personnage commence avec 500 crédits et un assortiment de huit ingrédients. Appuyer sur E face au cercle.
2. Conserver le diablotin INF-3, l’obsidienne spectrale et la graine 42. Activer les trois glyphes séparément ou les relier d’un seul geste dans **Tracer à la main**. Invoquer. Pour essayer les affinités, sélectionner la première option du champ Archétype à l’invocation suivante.
3. Appuyer sur E pour transférer le diablotin dans l’enclos physique. Dans **Habitats → Soins**, le nourrir, jouer avec lui, le soigner et avancer de dix cycles. Récolter la cendre infernale et la vendre au marché, ou la réserver pour une invocation.
4. Fermer le panneau avec Échap, appuyer sur C et encaisser la prime **Première ration**. Consulter **Grimoire → Études** pour progresser jusqu’à l’hybridation. Le journal conserve les cent dernières créations avec leurs graines et compositions. La graine saisie sert à reproduire le rituel. La valeur longue du génome correspond au résultat calculé.
5. Fermer le panneau et ouvrir le plan avec **M**. Les huit destinations donnent accès aux salles et au portail. Depuis le menu principal, **La demeure** permet de choisir directement une salle. Cette entrée reprend la sauvegarde automatique si elle existe. Une traversée en cours reprend dans la dimension visitée.

## Crypte des Échos

1. Dans la demeure, appuyer sur **8** ou choisir **Crypte** dans le plan. La galerie est accessible dès le début. Pour restaurer un écho, il faut d’abord un résident dans une cellule alimentée.
2. Appuyer sur **E** pour cadrer le reliquaire et choisir une empreinte. À gauche, lire le symbole recherché pour chaque anneau. À droite, changer le symbole avec les flèches. Chaque anneau aligné reçoit une coche.
3. En quittant le panneau avec **Observer**, les symboles demandés restent visibles en haut à gauche, de l’anneau intérieur à l’anneau extérieur. Toucher un anneau directement sur le mur le fait avancer d’un cran. **Maj + clic** inverse le sens. Appuyer sur **E** pour revenir au panneau. **Délier le sceau** efface les réglages sans dépense.
4. Choisir **Restaurer l’écho** pour dépenser une obsidienne spectrale et une essence ectoplasmique. Au cercle, appuyer sur **E**. Une seule créature occupe chaque cellule. Si nécessaire, choisir **Bâtir** et construire un habitat compatible avant le transfert.
5. Avec **L** ou **Grimoire → Lignées**, suivre un lien de filiation ou d’écho. Le bouton de comparaison à côté d’un nom ouvre le sujet et cet individu dans le studio. Le résident sélectionné dans les habitats reste inchangé pendant la consultation.

La crypte conserve un seul sceau en cours. Un original ne peut donner qu’un seul écho. Un écho ne peut pas servir de source. L’empreinte d’un pack désactivé reste en veille jusqu’à sa réactivation. Le [chapitre de conception](../docs/systems/CRYPT.md) précise les règles.

## Reprendre un tracé

Dans **Rituel → Tracer à la main**, relier les trois glyphes en un ou plusieurs gestes. Un point bleu indique le dernier point du trait. Repartir de ce repère ou choisir **Recommencer** pour supprimer le brouillon. Avec le clavier, atteindre les glyphes par **Tab** et les valider avec **Entrée** ou **Espace**. Le panneau affiche les noms des glyphes manquants.

Un brouillon de 300 points au maximum peut coexister avec un trait déjà validé. Seul un nouveau tracé complet remplace celui-ci. Une sélection manuelle de glyphes depuis le panneau du rituel annule le brouillon. La saisie du dessin ne prélève aucun ingrédient.

## Nurserie astrale

Utiliser **N** ou **Atelier → Nurserie** pour choisir un œuf et sa graine. Les matériaux indiqués sont prélevés une seule fois, à la mise en incubation. Les heures de jour comptent de 6 h à 18 h et celles de nuit de 18 h à 6 h. Le jeu conserve les heures déjà acquises, même après rechargement.

| Espèce | Jour | Nuit | Éclosion possible pour un départ à 18 h |
| --- | ---: | ---: | --- |
| Diablotin INF-3 | 3 h | 3 h | Le lendemain à 9 h |
| Cerbère INF-4 | 4 h | 2 h | Le lendemain à 10 h |
| Fantôme SPE-1 | 2 h | 4 h | Le lendemain à 8 h |

Observer la coquille en 3D ou avancer par étapes avec l’horloge. **Attendre** avance aussi les besoins des résidents et les pannes. Choisir **Faire éclore** quand les deux jauges sont pleines. Le nouvel individu apparaît au cercle. Utiliser **E** pour choisir une cellule compatible et **C** pour encaisser la prime de première éclosion. Le journal conserve la graine et l’origine de la créature.

## Serre des Veilles

1. Appuyer sur **7**. Choisir **Vasque I**, ou s’en approcher et appuyer sur **E**. Sélectionner **Lys de lune**. Les trois vasques sont indépendantes.
2. Choisir **Attendre** pour atteindre la floraison. Un lys planté à 18 h, heure initiale, est prêt à 22 h. Fermer le panneau pour observer la serre. Le plan signale les récoltes disponibles.
3. Rouvrir la vasque puis choisir **Récolter**. Les ingrédients rejoignent la réserve. Le lys gratuit reste disponible même avec un solde nul. Vendre sa récolte permet de financer les autres variétés.

| Essence | Coût en crédits | Croissance doublée | Récolte |
| --- | ---: | --- | --- |
| Lys de lune | 0 | de 18 h à 6 h | 2 obsidiennes spectrales |
| Rose de braise | 3 | de 6 h à 18 h | 3 cendres infernales |
| Aster céleste | 5 | de 5 h à 8 h et de 17 h à 20 h | 2 cristaux abyssaux |

Un cycle représente une heure dans le jeu. Le bonus dépend de l’heure au début du cycle. **T** ouvre l’horloge et permet d’avancer de 1, 3, 6 ou 12 heures, ou de rejoindre l’aube ou le soir. **Chaque heure d’attente passe aussi pour les résidents et les pannes.** Les floraisons restent disponibles jusqu’à la récolte.

## Reliques

Ouvrir **Atelier → Reliques** avec la touche 2 puis l’onglet **Reliques**. Examiner un modèle en 3D, sélectionner ses matériaux manquants pour consulter le marché, puis **Forger** et **Équiper**. Une seule relique est active à la fois. Changer d’équipement conserve les trois objets.

| Relique | Prix et matériaux | Effet |
| --- | --- | --- |
| Sablier des Veilles | 25 crédits, 2 obsidiennes spectrales et 1 cendre infernale | Lors de la plantation, ajoute un point de croissance par heure jusqu’à la floraison. Un lys planté à 18 h fleurit à 21 h, même si on range ensuite le sablier. |
| Anneau des Failles | 40 crédits, 2 cristaux abyssaux et le premier ingrédient des Îles du Néant | Accorde 90 crédits au retour avec les trois éclats. |
| Miroir de givre | 30 crédits, 1 obsidienne spectrale et le premier ingrédient du Givre éternel | Chaque soin manuel accorde 5 points de confiance au lieu de 2, jusqu’à 100. |

## Automates et registre

Appuyer sur **B** ou choisir **Habitats → Cellules → Automates de la cellule**. Vérifier la cellule sélectionnée avant l’achat. L’équipement y reste si le résident change. Chaque automate est actif dès son installation. On peut le désactiver et le réactiver gratuitement. Les interventions ne consomment ni crédits ni ingrédients.

| Automate | Prix en crédits | Intervention |
| --- | ---: | --- |
| Distributeur | 55 | Sert une ration sous 35 % de satiété, si la cellule est alimentée. |
| Purificateur | 65 | Retire jusqu’à 40 points de contamination dès 35 %, si la cellule est alimentée. |
| Relais de secours | 95 | Rétablit le courant au deuxième cycle de panne, avant une évasion. |

Pour vérifier le relais sans risquer un résident, l’installer dans une cellule libre. Choisir **Cellules → Couper le courant → +3 cycles**. Fermer le panneau, puis consulter **Plan → Registre**. Les 64 derniers événements s’affichent du plus récent au plus ancien. Le registre conserve les floraisons, les récoltes, les réglages et interventions des automates ainsi que les alertes de contamination, les coupures, les évasions et les reconfinements.

La cloche rouge signale une coupure, une forte contamination ou une évasion. Cliquer sur l’alerte dans le registre ou l’horloge ouvre directement la cellule ou la fiche concernée.

Sans relais actif, trois cycles consécutifs de panne suffisent à provoquer une évasion. Rétablir le courant, sélectionner le spécimen échappé dans **Habitats → Soins**, puis le reconfiner.

## Expéditions

1. Depuis la demeure, ouvrir le portail avec P ou 6. Choisir **Les Îles du Néant**, **Les Forges écarlates** ou **Le Givre éternel**. Le menu principal propose aussi **Expéditions**. Il reprend la sauvegarde automatique si elle existe, y compris une traversée en cours.
2. Marcher vers les éclats ou appuyer sur E pour suivre la piste. Reprendre la main en se déplaçant ou en tournant la caméra. Une fois à portée, appuyer sur E pour recueillir un ingrédient.
3. Le dernier éclat est protégé par un astrolabe. Sélectionner les anneaux I, II et III à tour de rôle. Les faire pivoter avec les flèches gauche et droite pour placer les chiffres sous la pointe dorée. **Alignement assisté** effectue ce réglage automatiquement. Choisir **Libérer l’éclat**.
4. Consulter **Butin** pour vérifier les prélèvements. Pour rentrer, choisir **Sanctuaire** puis **Rentrer au sanctuaire**. Un retour avec les trois éclats rapporte 60 crédits, ou 90 avec l’Anneau des Failles. Un retour anticipé conserve les ingrédients déjà collectés. Pendant la traversée, les résidents évoluent, les fleurs poussent et les automates restent en service. Rentrer à la demeure pour récolter ou intervenir sur une cellule.

## Créatures et contrats

Dans **Habitats → Identité**, donner un nom de 32 caractères maximum, consigner une note de terrain de 500 caractères au maximum, consulter la mémoire récente et retrouver les parents d’un hybride. Dans une cellule alimentée, **Nourrir** remonte la satiété sans consommer d’ingrédient, **Jouer** stimule le spécimen et **Repos** restaure son énergie. Jouer exige au moins 10 points d’énergie. Varier les interactions renforce la confiance. Sous 25 % de satiété ou de stimulation, le stress augmente.

Avec deux spécimens issus de packs actifs, choisir **Comparer en 3D** dans **Grimoire → Journal** ou **Habitats → Identité**. Changer l’un des sujets avec les listes, pivoter ensemble avec la souris ou les flèches et consulter **Comparer les traits → Différences seules**. Échap ferme d’abord le tableau puis la visionneuse. Le temps reste suspendu pendant la comparaison.

Les dix **Études** font progresser le rang. Les douze **Contrats** offrent chacun une prime à encaisser une fois par partie avec **C**. Six portent sur le premier repas, l’élevage de deux archétypes différents pendant dix cycles chacun en habitat alimenté, la mutation, l’hybridation, une première expédition complète puis l’exploration complète des trois dimensions.

| Contrat | Objectif | Prime en crédits |
| --- | --- | ---: |
| Résonance retrouvée | Restaurer l’écho d’un résident | 50 |
| Première éclosion | Faire éclore un œuf astral | 45 |
| Première floraison | Récolter une première vasque | 25 |
| Herbier des Veilles | Récolter les trois variétés | 75 |
| Mécanique occulte | Équiper une cellule | 30 |
| Veille autonome | Obtenir la première intervention d’un automate | 45 |

## Commandes

| Commande | Fonction |
| --- | --- |
| ZQSD ou WASD, Maj | Marcher, courir |
| Glisser sur la scène, flèches | Regarder autour de soi |
| E | Interagir, verser une fiole au cercle, suivre la piste ou recueillir un éclat |
| R, G | Tourner ou ranger une fiole prise en réserve |
| 1 à 7 | Rejoindre la réserve, l’atelier, le rituel, les habitats, le grimoire, le portail ou la serre |
| 8 | Descendre dans la crypte |
| L | Explorer les lignées du grimoire |
| M | Ouvrir le plan de la demeure ou préparer le retour d’une expédition |
| N | Ouvrir la nurserie de l’atelier |
| T, B | Consulter l’horloge ou gérer les automates |
| Tab, I | Accéder à la réserve ou au marché |
| P, C | Ouvrir le portail ou les contrats |
| J, K, H | Ouvrir le grimoire, les études ou l’aide |
| F8 | Télécharger une photo PNG de la scène sans interface, y compris pendant une observation |
| F2, Échap | Sauvegardes, pause ou retour |
| Observer | Glisser pour pivoter, molette ou boutons pour zoomer |

Les raccourcis des salles fonctionnent dans la demeure quand les panneaux sont fermés. Les commandes tactiles offrent un disque de déplacement et des accès directs. Un cycle s’écoule toutes les douze secondes d’exploration. Les panneaux, l’observation et les onglets masqués suspendent cette progression. L’alimentation, le climat et la contamination influencent les résidents.

## Image et performances

La lumière du sanctuaire et de la serre suit l’horloge. Pour comparer le jour et la nuit, appuyer sur **T**, choisir **Aube** puis avancer de six heures jusqu’à midi. Fermer le panneau et utiliser **F8** pour enregistrer une photo PNG sans interface, dans la limite de quatre mégapixels. Avancer de douze heures et reprendre la photo à minuit.

Dans **Paramètres**, la qualité **Adaptative** réduit la résolution si le rendu ralentit. Les modes fixes vont de **Performance** à **Très haute**. **Éclairage cinématique** ajoute des halos, du contraste et un grain discret. Le traitement se coupe en mode Performance, à la résolution adaptative minimale, sur un navigateur dépourvu de l’extension WebGL `EXT_color_buffer_float` ou au-delà de 4,5 millions de pixels de rendu. En cas de saccades, essayer **Performance** et désactiver **Effets de mouvement**.

## Données et limites

- La simulation lit les catalogues du dépôt. Le marché reprend 384 ingrédients. L’atelier propose 4 recettes historiques et 48 expérimentales. Les prix et propriétés restent provisoires.
- Les 358 archétypes, dont 212 du noyau, partagent huit morphologies procédurales animées. L’affinité sans cible choisit entre INF-3, INF-4 et SPE-1. Le grimoire référence 105 capacités. Le pouvoir utilisable dépend de la morphologie. Certains traits du génome sont descriptifs.
- Les onze packs optionnels ouvrent des entrées du catalogue. Les modèles restent génériques et non explicites. Une désactivation préserve les individus et masque leur modèle jusqu’à la réactivation.
- Dans le sanctuaire, seul le spécimen sélectionné apparaît. Les cellules construites partagent un espace de visualisation. Les autres individus continuent leur simulation. Le tracé assisté reconnaît trois nœuds. La manipulation physique se limite à la fiole et au dépôt assisté. La dose se règle avec + et − dans la vue en main. Le tracé vectoriel terminé est visible dans le journal. Seuls les trois sceaux activés interviennent dans la validation du tracé.
- La serre comporte trois vasques fixes. Les automates assurent trois tâches précises. Le joueur reste responsable du jeu, du repos, des réglages et des reconfinements. La simulation s’arrête quand le jeu est fermé.
- Les trois expéditions partagent un réseau de ponts et trois points de collecte. Chaque destination a son décor et ses ingrédients. Le dernier sceau se réinitialise si on le ferme avant de le résoudre. Les comportements des créatures reposent sur des règles et une mémoire limitée aux 32 dernières interactions enregistrées.
- Le menu, le plan et l’atlas utilisent des illustrations fixes. Le sanctuaire, la serre, la crypte, les personnages et les effets en jeu sont créés par code. Les effets audio utilisent Web Audio. Les polices et bibliothèques sont embarquées.
- Il reste notamment à produire les modèles individuels, les salles extensibles, la physique complète, les animations avancées, la campagne et les contenus artistiques des packs. Les performances sur matériel cible, la prise en charge des manettes et le projet Unreal Engine 5.6 restent à valider.

## Sauvegardes

Une sauvegarde automatique et trois emplacements manuels utilisent le stockage du navigateur. Fermer les panneaux et appuyer sur **F2** pour créer une sauvegarde manuelle, y compris dans la serre, la crypte ou en expédition. Une nouvelle partie remplace la sauvegarde automatique et conserve les emplacements manuels.

Le serveur vérifie la signature de l’état du monde. Celui-ci comprend les cycles, les créatures, les stocks, les éclats acquis, les primes encaissées, les cultures en cours, les récoltes, les automates, les reliques, l’œuf, le sceau de la crypte et le registre. Le navigateur conserve aussi les réglages, le carnet d’études, le journal des créations et la position en expédition, dans la serre ou dans la crypte. La préparation conserve la dose tenue, le mélange, l’archétype, la graine et les glyphes. Le brouillon du dessin est enregistré au relâchement du geste. Une fermeture brutale pendant le geste peut perdre les derniers points.

**État précédent** apparaît dans les sauvegardes quand une copie de secours est disponible. L’autosauvegarde tente de conserver la dernière version du monde avant modification, y compris les cycles automatiques. Une préparation seule ne fait pas tourner cette copie. L’espace libre du navigateur limite cette protection. Les emplacements manuels permettent de conserver une étape plus ancienne.

Pour reprendre une partie 0.1.0, 0.2.0, 0.3.0 ou 0.4.0, ou déplacer l’installation sur le même ordinateur, suivre ces étapes.

1. Avant de changer de version, ouvrir la partie dans l’ancien jeu et la conserver dans un emplacement manuel libre avec **F2**. Arrêter le serveur avec Ctrl+C et conserver l’ancien dossier. La clé privée `web/.runtime/save.key` est créée au premier démarrage. Garder cette clé confidentielle.
2. Si le jeu est décompressé dans un nouveau dossier, y copier le dossier caché `web/.runtime` de l’ancienne installation au même endroit **avant le premier lancement**. Préserver toute clé existante qui servirait à d’autres parties.
3. Utiliser le même profil de navigateur et la même origine, soit le même protocole, le même nom d’hôte et le même port. Le navigateur distingue `localhost` de `127.0.0.1` et le port de Vite du port 3000. Choisir **Continuer** ou **Charger une partie**.

Une partie issue de la 0.3.0 conserve notamment les plantations, les automates, les reliques et le registre. La nurserie commence vide avant la 0.4.0. La mise à jour depuis la 0.4.0 conserve l’œuf en cours. Le premier accès à la crypte se fait avec un sceau libre. Depuis les versions 0.1.0 et 0.2.0, la reprise initialise trois vasques vides, sans automate installé ni événement antérieur dans le registre. La version 0.2.0 conserve le nombre de cycles et les expéditions en cours. Si une sauvegarde 0.1.0 ne contient aucun compteur de cycles, l’horloge se fonde sur l’âge du plus ancien spécimen ou démarre au cycle zéro en son absence.

**Si la partie manque dans le menu**, vérifier le profil et l’adresse du jeu. **Si le serveur refuse la partie**, vérifier la clé d’origine avant de recommencer. La clé seule ne contient aucune partie. Supprimer les données du site ou quitter une session privée peut faire perdre les sauvegardes. Le serveur Python est prévu pour un usage local.

## Vérification et distribution

Depuis `web/` dans les sources, exécuter `npm test` pour tester le serveur et les chemins sur les ponts et la géométrie des tracés. Après `npm run build`, les sept parcours de jeu requièrent le module Python Playwright et Chromium. Chacun utilise un serveur éphémère, une clé temporaire et un profil isolé. Définir la variable `SCREENSHOTS` sur un dossier existant pour y conserver les captures.

| Commande depuis `web/` | Parcours |
| --- | --- |
| `python -B crypt_smoke.py` | Cadran en 3D, reprise, restauration, lignée, comparaison et deuxième cellule |
| `python -B trace_smoke.py` | Interruption, reprise sur mobile, perte de capture et clavier |
| `python -B smoke.py` | Rituel, transfert, soins, identité, photo et reprise |
| `python -B expedition_smoke.py` | Trois dimensions, collecte, astrolabe, reprise en traversée et retour |
| `python -B estate_smoke.py` | Plan, serre, attente, récolte, relais, coupure, registre, contrats et restauration de l’horloge et d’une floraison en cours |
| `python -B comparison_smoke.py` | Dosage, reprise de la préparation, comparaison de deux morphologies, photo, portrait mobile et copie de secours |
| `python -B relic_smoke.py` | Examen des trois reliques, forge, équipement, retrait et effet persistant du sablier sur une seule plantation |

En complément, `python -B lineage_smoke.py` contrôle les lignées avec des données synthétiques dans Vite. La version autonome reprend aussi le parcours de la crypte dans `static_smoke.py`.

Après compilation, `python -B package_game.py ../Abyssarium-Web-0.5.0.zip` crée l’archive portable avec les licences, la simulation, les données, le serveur, le lanceur et les ressources du client. La clé de sauvegarde et les parties sont exclues.

Contrôles du prototype depuis la racine du dépôt.

```sh
python -B -m unittest discover -s prototype -v
python -B tools/validate_catalogs.py
python -B tools/validate_abilities.py
python -B tools/validate_recipes.py
```
