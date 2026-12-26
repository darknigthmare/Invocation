# Abyssarium · Édition web 0.2.0

Prototype solo à la première personne, en français. Le client Three.js utilise WebGL 2 et les modules Python simulent le monde. Le jeu fonctionne hors ligne une fois compilé. Dans l’archive prête à jouer, suivre le fichier `LIRE-MOI.txt` à la racine.

**Mise à jour depuis la version 0.1.0** — Consulter [Sauvegardes](#sauvegardes) avant de lancer une nouvelle installation.

## Lancer depuis les sources

Prérequis testés sous Linux avec Python 3.12, Node.js 24 et npm 11. Un navigateur récent avec accélération matérielle est conseillé. Depuis la racine du dépôt, exécuter les commandes suivantes.

```sh
cd web
npm ci
npm run build
python -B server.py --open
```

Le serveur écoute sur la boucle locale, port 3000. Garder le terminal ouvert. L’option `--open` ouvre le navigateur par défaut. Sans cette option, utiliser l’adresse affichée. Pour modifier le client à chaud, laisser le serveur Python actif et lancer `npm run dev` dans un second terminal depuis `web/`. Vite relaie les appels vers le serveur Python. Les fichiers compilés seuls ne suffisent pas pour jouer sur un hébergement statique.

## Premiers pas

1. Choisir **Nouvelle partie**. Le personnage commence avec 500 crédits et un assortiment de huit ingrédients. Appuyer sur E face au cercle.
2. Conserver le diablotin INF-3, l’obsidienne spectrale et la graine 42. Activer les trois glyphes séparément ou les relier d’un seul geste dans **Tracer à la main**. Invoquer. Pour essayer les affinités, sélectionner la première option du champ Archétype à l’invocation suivante.
3. Appuyer sur E pour transférer le diablotin dans l’enclos physique. Dans **Habitats → Soins**, le nourrir, jouer avec lui, le soigner et avancer de dix cycles. Récolter la cendre infernale et la vendre au marché, ou la réserver pour une invocation.
4. Fermer le panneau avec Échap, appuyer sur C et encaisser la prime **Première ration**. Consulter **Grimoire → Études** pour progresser jusqu’à l’hybridation. Le journal conserve les cent dernières créations avec leurs graines et compositions. La graine saisie sert à reproduire le rituel. La valeur longue du génome correspond au résultat calculé.
5. Pour simuler un incident, couper l’alimentation d’une cellule occupée dans **Habitats → Cellules** et avancer de trois cycles. Rétablir le courant, sélectionner le spécimen échappé dans **Soins**, puis le reconfiner.

## Expéditions

1. Depuis la demeure, ouvrir le portail avec P ou 6. Choisir **Les Îles du Néant**, **Les Forges écarlates** ou **Le Givre éternel**. Le menu principal propose aussi **Expéditions**. Il reprend la sauvegarde automatique si elle existe, y compris une traversée en cours.
2. Marcher vers les éclats ou appuyer sur E pour suivre la piste. Reprendre la main en se déplaçant ou en tournant la caméra. Une fois à portée, appuyer sur E pour recueillir un ingrédient.
3. Le dernier éclat est protégé par un astrolabe. Sélectionner les anneaux I, II et III à tour de rôle. Les faire pivoter avec les flèches gauche et droite pour placer les chiffres sous la pointe dorée. **Alignement assisté** effectue ce réglage automatiquement. Choisir **Libérer l’éclat**.
4. Consulter **Butin** pour vérifier les prélèvements. Pour rentrer, choisir **Sanctuaire** puis **Rentrer au sanctuaire**. Un retour avec les trois éclats rapporte 60 crédits. Un retour anticipé conserve les ingrédients déjà collectés. Les résidents évoluent pendant la traversée. Pour intervenir dans un habitat, rentrer à la demeure.

## Créatures et contrats

Dans **Habitats → Identité**, donner un nom de 32 caractères maximum, consigner une note de terrain de 500 caractères au maximum, consulter la mémoire récente et retrouver les parents d’un hybride. Dans une cellule alimentée, **Nourrir** remonte la satiété sans consommer d’ingrédient, **Jouer** stimule le spécimen et **Repos** restaure son énergie. Jouer exige au moins 10 points d’énergie. Varier les interactions renforce la confiance. Sous 25 % de satiété ou de stimulation, le stress augmente.

Les dix **Études** font progresser le rang. Les six **Contrats** offrent chacun une prime à encaisser une fois par partie. Ils portent sur le premier repas, l’élevage de deux archétypes différents pendant dix cycles chacun en habitat alimenté, la mutation, l’hybridation, une première expédition complète puis l’exploration complète des trois dimensions.

## Commandes

| Commande | Fonction |
| --- | --- |
| ZQSD ou WASD, Maj | Marcher, courir |
| Glisser sur la scène, flèches | Regarder autour de soi |
| E | Interagir, verser une fiole au cercle, suivre la piste ou recueillir un éclat |
| R, G | Tourner ou ranger une fiole prise en réserve |
| 1 à 6 | Rejoindre la réserve, l’atelier, le rituel, les habitats, le grimoire ou le portail |
| I, P, C | Ouvrir le marché, le portail ou les contrats |
| J, K, H | Ouvrir le grimoire, les études ou l’aide |
| F8 | Télécharger une photo PNG de la scène sans interface, y compris pendant une observation |
| F2, Échap | Sauvegardes, pause ou retour |
| Observer | Glisser pour pivoter, molette ou boutons pour zoomer |

Les raccourcis des salles fonctionnent dans la demeure quand les panneaux sont fermés. Les commandes tactiles offrent un disque de déplacement et des accès directs. Un cycle s’écoule toutes les douze secondes d’exploration. Les panneaux, l’observation et les onglets masqués suspendent cette progression. L’alimentation, le climat et la contamination influencent les résidents.

## Données et limites

- La simulation lit les catalogues du dépôt. Le marché reprend 384 ingrédients. L’atelier propose 4 recettes historiques et 48 expérimentales. Les prix et propriétés restent provisoires.
- Les 358 archétypes, dont 212 du noyau, partagent huit morphologies procédurales animées. L’affinité sans cible choisit entre INF-3, INF-4 et SPE-1. Le grimoire référence 105 capacités. Le pouvoir utilisable dépend de la morphologie. Certains traits du génome sont descriptifs.
- Les onze packs optionnels ouvrent des entrées du catalogue. Les modèles restent génériques et non explicites. Une désactivation préserve les individus et masque leur modèle jusqu’à la réactivation.
- Seul le spécimen sélectionné est affiché en 3D. Les cellules construites partagent un espace de visualisation. Les autres individus continuent leur simulation. Les incidents actuels couvrent les pannes et évasions. Le tracé assisté reconnaît trois nœuds. La manipulation physique se limite à la fiole et au dépôt assisté.
- Les trois expéditions partagent un réseau de ponts et trois points de collecte. Chaque destination a son décor et ses ingrédients. Le dernier sceau se réinitialise si on le ferme avant de le résoudre. Les comportements des créatures reposent sur des règles et une mémoire limitée aux 32 dernières interactions enregistrées.
- Le menu et l’atlas utilisent des illustrations fixes. La demeure, les personnages et les effets en jeu sont créés par code. Les effets audio utilisent Web Audio. Les polices et bibliothèques sont embarquées.
- Il reste notamment à produire les modèles individuels, les salles extensibles, la physique complète, les animations avancées, la campagne et les contenus artistiques des packs. Les performances sur matériel cible, la prise en charge des manettes et le projet Unreal Engine 5.6 restent à valider.

## Sauvegardes

Une sauvegarde automatique et trois emplacements manuels utilisent le stockage du navigateur. F2 permet de sauvegarder en cours d’expédition. Le serveur vérifie la signature de l’état du monde, qui comprend les éclats acquis, les besoins des créatures et les primes encaissées. Les réglages, le carnet d’études, le journal et la position en expédition restent côté navigateur.

Pour reprendre une partie 0.1.0 ou déplacer l’installation sur le même ordinateur, suivre ces étapes.

1. Arrêter le serveur avec Ctrl+C et conserver l’ancien dossier. La clé privée `web/.runtime/save.key` est créée au premier démarrage. Garder cette clé confidentielle.
2. Si le jeu est décompressé dans un nouveau dossier, y copier le dossier caché `web/.runtime` de l’ancienne installation au même endroit **avant le premier lancement**. Préserver toute clé existante qui servirait à d’autres parties.
3. Utiliser le même profil de navigateur et la même origine, soit le même protocole, le même nom d’hôte et le même port. Le navigateur distingue `localhost` de `127.0.0.1` et le port de Vite du port 3000. Choisir **Continuer** ou **Charger une partie**.

La clé seule ne contient aucune partie. Supprimer les données du site ou quitter une session privée peut faire perdre les sauvegardes. Le serveur Python est prévu pour un usage local.

## Vérification et distribution

Depuis `web/`, exécuter `npm test` pour tester le serveur et les chemins sur les ponts. Sur une version compilée, lancer `python -B smoke.py` pour la demeure et `python -B expedition_smoke.py` pour les expéditions. Ces deux contrôles requièrent le module Python Playwright et Chromium. Chacun utilise un serveur éphémère, une clé temporaire et un profil isolé. Définir la variable SCREENSHOTS sur un dossier existant pour y conserver les captures.

Après compilation, `python -B package_game.py ../Abyssarium-Web.zip` crée l’archive portable avec les licences, la simulation, les données, le serveur, le lanceur et les ressources du client. La clé de sauvegarde et les parties sont exclues.

Contrôles du prototype depuis la racine du dépôt.

```sh
python -B -m unittest discover -s prototype -v
python -B tools/validate_catalogs.py
python -B tools/validate_abilities.py
python -B tools/validate_recipes.py
```
