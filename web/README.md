# Abyssarium · Édition web 0.1.0

Prototype solo à la première personne, en français. Le client Three.js utilise WebGL 2 et les modules Python du prototype calculent chaque action. Le jeu fonctionne hors ligne une fois compilé. Dans l’archive prête à jouer, suivez le fichier LIRE-MOI.txt à la racine.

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
3. Appuyer sur E pour transférer le diablotin dans l’enclos physique. Dans **Habitats**, le soigner et avancer de dix cycles. Récolter la cendre infernale et la vendre au marché, ou la réserver pour une invocation.
4. Consulter **Grimoire → Études** pour progresser jusqu’à l’hybridation. Le journal conserve les cent dernières créations avec leurs graines et compositions. La graine saisie sert à reproduire le rituel. La valeur longue du génome correspond au résultat calculé.
5. Pour simuler un incident, couper l’alimentation d’une cellule occupée dans **Habitats → Cellules** et avancer de trois cycles. Rétablir le courant, sélectionner le spécimen échappé dans **Soins**, puis le reconfiner.

| Commande | Fonction |
| --- | --- |
| ZQSD ou WASD, Maj | Marcher, courir |
| Glisser sur la scène, flèches | Regarder autour de soi |
| E | Interagir, verser une fiole au cercle |
| R, G | Tourner ou ranger une fiole prise en réserve |
| 1 à 5 | Rejoindre la réserve, l’atelier, le rituel, les habitats ou le grimoire |
| J, K, H | Ouvrir le grimoire, les études ou l’aide |
| F2, Échap | Sauvegardes, pause ou retour |
| Observer | Glisser pour pivoter, molette ou boutons pour zoomer |

Les commandes tactiles offrent un disque de déplacement et des accès directs. Un cycle s’écoule toutes les douze secondes d’exploration. Les panneaux, l’observation et les onglets masqués suspendent cette progression. L’alimentation, le climat et la contamination influencent les résidents.

## Données et limites

- La simulation lit les catalogues du dépôt. Le marché reprend 384 ingrédients. L’atelier propose 4 recettes historiques et 48 expérimentales. Les prix et propriétés restent provisoires.
- Les 358 archétypes, dont 212 du noyau, partagent huit morphologies procédurales animées. L’affinité sans cible choisit entre INF-3, INF-4 et SPE-1. Le grimoire référence 105 capacités. Le pouvoir utilisable dépend de la morphologie. Certains traits du génome sont descriptifs.
- Les onze packs optionnels ouvrent des entrées du catalogue. Les modèles restent génériques et non explicites. Une désactivation préserve les individus et masque leur modèle jusqu’à la réactivation.
- Seul le spécimen sélectionné est affiché en 3D. Les cellules construites partagent un espace de visualisation. Les autres individus continuent leur simulation. Les incidents actuels couvrent les pannes et évasions. Le tracé assisté reconnaît trois nœuds. La manipulation physique se limite à la fiole et au dépôt assisté.
- Le visuel fixe du menu a été généré pour cette édition. La demeure, les personnages et les effets en jeu sont créés par code. Les effets audio utilisent Web Audio. Les polices et bibliothèques sont embarquées.
- Il reste notamment à produire les modèles individuels, les salles extensibles, la physique complète, les animations avancées, la campagne et les contenus artistiques des packs. Aucun test de performance AAA, de manette ou de compatibilité Unreal n’est revendiqué.

## Sauvegardes

Une sauvegarde automatique et trois emplacements manuels utilisent le stockage du navigateur. Conserver le profil, l’adresse, le port et la clé privée `web/.runtime/save.key` de la même installation. Une session privée, une suppression des données ou un changement de serveur peuvent rendre les parties inaccessibles. Le serveur vérifie la signature de l’état du monde avant de le charger. Les réglages, objectifs et notes d’interface restent locaux. Le serveur Python est prévu pour un usage local de développement.

## Vérification et distribution

Depuis `web/`, exécuter `npm test` pour tester le serveur puis `python -B smoke.py` pour vérifier la boucle complète sur une version compilée. Ce dernier contrôle requiert le module Python Playwright et Chromium. Il utilise un serveur éphémère, une clé temporaire et un profil isolé. Définir la variable SCREENSHOTS sur un dossier existant pour y conserver les captures.

Après compilation, `python -B package_game.py ../Abyssarium-Web.zip` crée l’archive portable avec les licences, la simulation, les données, le serveur, le lanceur et les ressources du client. La clé de sauvegarde et les parties sont exclues.

Contrôles du prototype depuis la racine du dépôt.

```sh
python -B -m unittest discover -s prototype -v
python -B tools/validate_catalogs.py
python -B tools/validate_abilities.py
python -B tools/validate_recipes.py
```
