# Musée du multivers · La Nef des parallaxes

Un premier visiteur a laissé des traces dans la neige d’une saison disparue. Suivez la lueur de la lunette pour retrouver son fragment de réalité. Les onze autres fréquences conduisent à un cristal, un écho, une urne, une serrure, un sablier, une boussole, une double spirale, une horloge, un masque, une ancre et un diapason.

## Première traversée

1. Dans une partie, ouvrir **Grimoire → Packs**, activer **DLC11** puis choisir **Musée du multivers**. La pause donne également accès au musée.
2. Sur la première fréquence, glisser du centre vers la lueur. Le cap avance de deux crans et la hauteur d’un. Tourner la bague dorée d’un cran dans le sens horaire. Les flèches du clavier, les boutons et les touches Page précédente et Page suivante offrent les mêmes réglages.
3. À 100 %, fixer le signal avec **E**. La nature du fragment et sa note de terrain apparaissent dans la vitrine. Faire pivoter la pièce par glissement ou avec les flèches. Un clic sur une autre alvéole la sélectionne.
4. Choisir la visite liée au fragment. Écouter le visiteur et apposer l’empreinte sur le premier emplacement. La presse accepte les objets dans l’ordre choisi. Effacer retire seulement la dernière empreinte. Les originaux restent exposés.
5. Ouvrir puis confirmer le passage. **Un cristal abyssal** quitte l’inventaire. Le nouveau résident entre au journal avec huit points de confiance en plus. Un dossier déjà arrivé mène à son journal. Il ne peut pas être facturé une deuxième fois.

## Lisibilité et réglages

La phase est indépendante sur les deux premières fréquences. Sur les suivantes, le réglage de la hauteur ou du cap entraîne aussi la phase. Une révolution couvre douze crans de cap et huit de phase. La hauteur a deux butées, à −3 et +3. Le guide indique la prochaine direction et le nombre de crans. Le texte, le pourcentage et les indications de la presse restent disponibles avec le son coupé.

Les quatorze [visiteurs originaux](CREATURE_AI.md) ont une apparence, une voix et une série de une à trois empreintes chacun. Le plafond de rareté ouvre respectivement 2, 4, 6, 8, 10, 12, 13 et 14 dossiers avant application des filtres. Un filtre ou une fiche masquée suspend sa visite. Il n’efface ni la collection ni le registre. Le pack peut être coupé et rétabli dans la même sauvegarde.

La caméra de jeu s’adapte à la zone libre. **F8** produit un cadrage plein écran sans commandes. **F2** ouvre les sauvegardes. Une pression sur Échap pendant le glissement annule la prévisualisation. Chaque geste relâché et validé reçoit une révision. La simulation [contrôle](../../prototype/observatory.py) à nouveau l’alignement, l’ordre, le coût et la disponibilité au moment de traverser.

## Épreuves reproductibles

Depuis la racine du dépôt, avec les dépendances web et Playwright installées, exécuter les commandes suivantes.

```sh
python -B -m unittest discover -s prototype -p test_observatory.py
cd web
node --test test_parallax.js
python -B -m unittest test_server.SimulationTests.test_parallax_signal_relics_and_membership_cross_profiles
npm run build
python -B observatory_smoke.py
python -B audio_smoke.py --sky /tmp/Parallaxes.wav
```

- Les 8 064 départs couvrent chaque fréquence, secteur, hauteur et phase. Deux gestes suffisent pour atteindre le centre et la bonne phase. Le premier règle le cap et la hauteur ensemble. Le second compense la phase après couplage.
- Le test de transfert change de profil entre les opérations et vérifie aussi le dernier visiteur, dont la fiche requiert trois empreintes. Le test de navigateur couvre le premier passage, l’annulation, la reprise, la photo, quatre fenêtres et le texte à 130 %.
- Le contrôle audio passe par le mélangeur Web Audio à 48 kHz. Une prise de 30 secondes contient les cinq gestes, les voix des quatorze visiteurs et une coupure du son. Le contrôleur vérifie les deux canaux, le côté de chaque mouvement de bague, la crête et le silence final. Aucun enregistrement de tiers n’est nécessaire.

Les tailles d’écran simulées et le rendu logiciel ne donnent aucune mesure de débit sur un téléphone physique.
