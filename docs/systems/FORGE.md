# La Forge des orages

Un cœur inerte attend derrière le comptoir. Il lui manque quatre pièces. La bobine recueille la décharge, le volant lui donne un rythme, le soufflet la refroidit et la mémoire lui donne un nom. L’ordre de passage change avec le plan du technicien.

## Première machine

1. Activer **DLC09** dans **Grimoire → Packs**. Ouvrir **Forge des orages** depuis les packs ou l’atelier. Garder la techno liche et l’essence ectoplasmique.
2. Prendre le centre de la bobine et la glisser en haut à gauche. Tourner sa couronne d’un demi-tour. Le chevron d’ivoire regarde maintenant vers la gauche, vers la borne allumée.
3. Déposer le volant en haut à droite, puis le tourner d’un quart de tour vers la gauche. En bas à droite, tourner le soufflet d’un demi-tour. En bas à gauche, placer la mémoire sans la tourner. La jauge affiche **4/4**.
4. Passer à **Spécimen**. Faire pivoter la projection, consulter sa fiche et l’appeler. Si la réserve est vide, le circuit maudit coûte 20 crédits au marché de départ.
5. Choisir **Allumer le cœur** puis confirmer. La forge débite un circuit et une amorce. La techno liche rejoint le journal. Le banc se vide et garde le même plan pour le prochain exemplaire.

Le banc accepte aussi la sélection par les touches **1 à 4**, le placement avec **Maj et 1 à 4**, les deux flèches horizontales pour tourner et **Retour arrière** pour retirer. Au doigt, toucher une pièce puis un logement vide évite de la faire glisser. Les boutons donnent accès à chaque commande. Le guide indique le prochain geste sans déplacer les pièces. **F8** cadre la forge ou le résident sans interface. **F2** ouvre les sauvegardes.

## Plans et mémoire

| Amorce | Treize machines articulées | Tisseuse de réseau | Cerbère |
|---|---|---|---|
| Essence ectoplasmique | Lévitation, sans bras | Guet à deux yeux | Veille |
| Gel morphogène | Deux pattes et deux bras | Traque à six yeux | Garde |
| Cendre infernale | Quatre pattes et deux bras | Surveillance à huit yeux | Assaut |

Les [quinze machines](CREATURE_AI.md) disposent de **45 montages**. Chaque couple de famille et d’amorce fixe les entrées, la position initiale et une graine de l’invocation. Le modèle exposé a le même héritage que le nouvel arrivant. Deux exemplaires d’un même plan gardent ensuite des souvenirs et des évolutions indépendants. Le compteur retient les plans distincts réalisés.

L’achat est une transaction ordinaire. Monter et démonter reste gratuit. Le remplacement d’un plan entamé demande confirmation. L’[atelier](../../prototype/armature.py) vérifie la révision, le stock, les filtres et les quatre connexions avant l’allumage. Une famille masquée suspend sa planche. La réactiver rend ses pièces. Une action en retard ne peut pas payer une deuxième fois.

## Contrôles

```sh
python -B -m unittest discover -s prototype -p test_armature.py
cd web
node --test test_turbine.js
python -B -m unittest test_server.SimulationTests.test_foundry_remembers_modules_between_profiles_and_filters
npm run build
python -B turbine_smoke.py
python -B audio_smoke.py --copper /tmp/Forge.wav
```

- **Plans.** Les 24 permutations des quatre pièces et les 256 orientations par plan donnent 276 480 circuits. La première coupure prévue par le viseur correspond au calcul de la simulation pour chacun. Chaque plan a une seule solution.
- **Mouvement.** Les modules se croisent à deux hauteurs avant de redescendre. Le contrôle couvre les 24 permutations, les retraits, les échanges et les lâchers au centre des logements. Sur 38 016 positions, les enveloppes des quatre pièces restent disjointes. Le mode sans animation va directement à l’encoche.
- **Éclairage.** La lumière avance jusqu’à la première coupure. Cinq inserts émissifs indépendants partagent leurs supports de laiton. Sur le premier plan à 934 × 716, avec ombres et post-traitement, le regroupement des supports ramène le rendu de 156 à 138 appels pour 289 316 triangles. À 380 × 248 en qualité 0,55, le banc du dernier plan passe de 73 à 64 appels pour 95 266 triangles. Ce sont des comptes de primitives avec Chromium et SwiftShader.
- **Son.** La prise de 32 secondes à 48 kHz couvre le changement de plan, la pose, le retrait, la rotation, la rupture et la fermeture du circuit, puis les quinze voix. Le test vérifie les deux canaux, le placement, le grondement final et la coupure du son. La crête observée est de 0,336.
- **Reprise.** Le test par navigateur vérifie la reprise avec deux contacts, l’annulation par Échap, la photo, l’achat et un allumage en jeu, sur quatre formats de fenêtre dont 320 × 720 avec texte à 130 %.
