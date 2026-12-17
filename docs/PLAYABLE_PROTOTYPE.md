# ABYSSARIUM — prototype terminal

Python 3.12, aucune dépendance externe. Depuis la racine du dépôt :

```sh
python prototype/cli.py
```

Commencer avec 500 crédits. Taper help pour les commandes.

Scénario : buy MIN-001 1 ; build cell biped ; summon INF-3 MIN-001 1 42 ; copier l'identifiant affiché ; transfer IDENTIFIANT cell ; care IDENTIFIANT ; tick 10 ; harvest IDENTIFIANT ; save ; quit. Chaque commande est saisie séparément. load restaure abyssarium-save.json.

Le marché, les recettes et l'invocation ciblée sont expérimentaux. Les packs sont désactivés par défaut. Interface terminal uniquement, aucun rendu 3D ni simulation temps réel. Les paramètres environnementaux sont fictifs.
