# Le standard des curiosités

Dans le grimoire, ouvrir **Packs** et activer **DLC10** ou la sélection comique. Le bouton **Standard des curiosités** apparaît dans les packs et dans la pause. Un appel entrant remplace temporairement le conseil du hall par un raccourci. L’horloge ne s’arrête pas tant que le joueur reste dans le hall. Personne ne raccroche à sa place.

## Répondre

1. Toucher le combiné ou choisir **Décrocher** avec E. L’interlocuteur apparaît sur le socle.
2. Examiner son billet. La consigne et les hauteurs de voix sont écrites. Aucun son n’est indispensable.
3. Placer un doigt dans l’ouverture du chiffre, tourner dans le sens des aiguilles jusqu’à la butée et relâcher. Un tour incomplet ou annulé ne compose rien. On peut aussi toucher le chiffre, utiliser le pavé à l’écran ou le clavier numérique. La touche Retour arrière efface le dernier chiffre.
4. Appuyer sur E, sur le centre du cadran ou sur **Relier les postes**. Les zéros à gauche comptent. En cas d’erreur, le standard indique le nombre de chiffres bien placés, puis libère les trois fenêtres pour une nouvelle tentative.

| Incident | Indice | Décor de la ligne |
| --- | --- | --- |
| Mauvais numéro | Lecture inversée | Flèches jumelles |
| Formulaire B‑12 | Ordre des tampons | Formulaires cachetés |
| Mini-portail | Chiffres diamétralement opposés | Portails concentriques |
| Congés infernaux | Décalage de deux jours | Valises |
| Voix inversées | Du grave à l’aigu | Barres sonores |
| Gravité ridicule | Du plus haut au plus bas | Flèches ascendantes, lévitation |
| Réunion sans fin | Faire le tour à partir de la présidence | Chaises |
| Grève des touches | Deux numéros rayés sur cinq | Pancartes |
| Faux seigneur | Compléments à neuf | Masques cornus |
| Objet divin | Chiffre des unités du double | Cuillères |

## Fréquence et récompenses

Un créneau s’ouvre toutes les trois heures de jeu si la ligne est libre, l’extension active et au moins un correspondant visible. La fréquence vaut 5 % par défaut. Les six choix sont 0, 1, 5, 25, 50 et 100 %. Le standard parcourt une permutation des centiles par pas de 37. À réglage constant, le nombre d’appels pour cent créneaux est donc exact. Changer ce réglage ne fait pas repartir la séquence. Avec les quinze fiches disponibles, les 150 couples correspondant et incident passent une fois chacun avant répétition. Ils représentent quinze familles graphiques.

La première résolution de chaque incident rapporte 8 crédits, soit 80 au total. Le premier dépannage de chaque correspondant retrouve un objet du registre. Dans **Objets**, choisir la fiche puis confirmer une invitation contre une obsidienne spectrale. Une seule invitation par fiche. L’objet déclenche une invocation de catalogue v5 reproductible avec une graine propre à la fiche. Le résident arrive avec 60 points de confiance, dont 10 de reconnaissance. La fiche de cet objet reste consultable après invitation. Les quinze objets appartiennent au registre du standard. Le marché et son stock permanent de 384 ingrédients restent inchangés.

En **essai libre**, choisir n’importe quelle fiche visible et un incident. Le billet reste identique pour ce couple. Aucun coût, crédit ni objet. Raccrocher rend la ligne aux appels entrants.

## Reprise et filtres

La simulation conserve la position du combiné, le numéro partiel, le nombre d’erreurs, la fréquence, les signatures des récompenses et l’identifiant des invités. Une révision obsolète est refusée. Le moteur déduit la réponse du billet et vérifie lui-même les coûts. Un ancien monde sans standard actif conserve sa sérialisation d’origine.

À 0 %, l’appel entrant reste en attente. Si sa fiche est masquée, le standard conserve la ligne et retire le nom et le billet de la vue. Rétablir la fiche ou libérer la ligne. Désactiver le pack conserve tout le registre.

## Vérification

Depuis la racine du dépôt

```sh
python -B -m unittest discover -s prototype -p test_telephone.py
cd web
python -B -m unittest test_server.SimulationTests.test_switchboard_calls_survive_signed_and_portable_saves
node --test test_dial.js
npm run build
python -B central_smoke.py
python -B audio_smoke.py --line /tmp/standard.wav --cabaret /tmp/cabaret.wav
```

Le contrôle de la simulation couvre 600 créneaux sur les six fréquences, les 150 couples en jeu puis en essai, les quinze invitations et le refus des doubles dépenses. Les indices sont recalculés indépendamment sur 600 billets. Le banc du cadran couvre 2 400 arcs à différentes cadences et 201 positions du cordon. Les contrôles d’écoute utilisent le mixeur du jeu sous Chromium.
