# Le carnet d’essais · 0.19.0

Dans **Première garde → Carnet d’essais**, choisir un tracé, une relève ou le prisme. Le carnet existe aussi dans **Pause** pour feuilleter le bilan ou dessiner sans quitter une partie. Les deux exercices qui créent un monde se lancent depuis le menu principal.

## Conservation des relevés

- L’essai utilise la simulation habituelle et ses stocks. Les emplacements automatiques, manuels et les deux copies de secours restent à la partie principale. **F2** ou **Pause** présente le relevé de l’essai. On peut reprendre, quitter sans garder, ou conserver le résultat et revenir au bilan. Actualiser la page interrompt la tentative.
- Seul un choix explicite de conservation écrit dans le carnet local. Aucun champ de profil, d’heure civile, de sauvegarde ou de nom. Le geste conserve ses coordonnées dans le disque. Ne pas tracer une signature personnelle. Le contrôle automatisé coche **Contrôle technique** à chaque conservation. **Première partie** dépend de la déclaration de la personne.
- Le carnet peut contenir 256 observations. Un carnet illisible ou plein bloque toute nouvelle écriture. **Vider le carnet** demande une deuxième confirmation. Cela supprime aussi les dessins enregistrés. Les fichiers JSON déjà téléchargés restent à leur emplacement.
- L’export contient les deux catégories et les points. Pour regrouper des fichiers confiés volontairement, exécuter `node tools/carnets.mjs dossier/*.json`. Le [lecteur](../../tools/carnets.mjs) relit les motifs, vérifie les champs et sépare les statistiques des contrôles techniques. Fournir une seule copie de chaque carnet. L’outil refuse deux occurrences du même fichier, il ne peut pas distinguer deux copies renommées de deux parties semblables.

## J02 · Tracés

Demander un Anneau, un Huit et un Trèfle. Choisir le signe attendu **avant** chaque geste. Fermer au point doré. Au clavier, déplacer avec les flèches et alterner plume haute et basse avec **Espace**. **Maj** permet un plus petit pas. Les coordonnées entières vont de 0 à 1 000, avec 256 points au maximum.

Le bilan sépare les gestes libres des modèles. Les lignes portent le motif demandé, les colonnes celui qui a été lu. Les refus ont leur propre colonne. Filtrer par périphérique avant de comparer deux méthodes de saisie. Inclure les échecs dans la collecte.

## J08 · Relèves

Les huit cartes croisent 2 ou 3 failles, le courant ou une panne et 3 ou 1 cristaux. Pour étudier la découverte du jeu, répartir les premières parties entre les cartes. L’usage d’Aide, de Ma garde ou du conseil du prisme avant la réussite est relevé. Les indications permanentes du décor et de l’interface restent accessibles.

Le délai débute à 18 h. H + 0 correspond à un ordre avant le premier changement d’heure. Le premier ordre est une intervention acceptée sur le courant, la ronde ou ses priorités, le renfort, l’isolation ou un signe de sceau. Une tentative sans ordre reste dans les totaux et sort du calcul de délai moyen. Le passage d’une vitre intacte à une faille aggravée compte une fois, même après sa réparation. Le relevé se fige au secours commun, à la fermeture de toutes les failles de départ et à l’encaissement de la prime.

Le [contrôle de la simulation](../../web/test_observations.py) commande une patrouille puis répare les cellules et encaisse la prime. Après trois heures de retard, la ronde ne peut plus intervenir sur les failles initiales déjà ouvertes. La mission reste accessible en créant ensuite deux nouvelles alertes simultanées.

| Heure du premier ordre | Relèves | Vitres brisées | Missions complètes au versement de la prime |
| --- | ---: | ---: | ---: |
| 18 h | 8 | 0 | 8 |
| 19 h | 8 | 0 | 8 |
| 20 h | 8 | 4 | 8 |
| 21 h | 8 | 20 | 0 |

## J11 · Prisme

Deux chrysalides sont déjà en place, Lune au nid I et Soleil au nid III. Le joueur cherche à faire éclore les deux. Une rotation compte si le prisme change d’orientation. Une alternance compte lorsqu’un autre nid reçoit seul la lumière, en ignorant les expositions communes. Un nid supplémentaire ne contribue pas au relevé. Le premier choix de nid peut changer l’ordre des éclosions.

Les contrôles ont vérifié deux réussites et un arrêt après une seule éclosion. Le [test du navigateur](../../web/fieldwork_smoke.py) couvre le consentement, les quatre modes de saisie, l’affichage étroit, le maintien des sauvegardes pendant les exercices et l’export. La collecte auprès de volontaires reste ouverte pour les trois études.
