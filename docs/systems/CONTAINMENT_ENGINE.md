# Confinement et habitats
Un habitat déclare volume, accès, enveloppe maximale, température, humidité, lumière, énergie, barrières, enrichissements, capacité sociale et tags dimensionnels. Une entité déclare exigences et tolérances ; score de compatibilité explicable. Les êtres intelligents autonomes disposent d'espaces résidentiels et de possibilités de départ.
États : libre, transfert, résident, quarantaine, instable, échappé, retour dimensionnel. Transfert avec réservation de destination, contrôle des accès et annulation récupérable. Pas de disparition silencieuse. Les entités immatérielles utilisent des ancres fictives ; colosses via habitat dimensionnel.
Incidents : surcharge, panne, conflit, contamination, mutation, rupture de barrière, disparition. Alertes graduées, diagnostic, isolation, récupération et journal. Automatisation : distributeur, régulation, capteurs, assistants, maintenance ; possibilité de reprendre la main.
Tests : destination pleine, coupure énergétique, changement de taille, sauvegarde pendant transfert, habitat incompatible, simulation distante, désactivation d'un pack.

## Réception du grand sas · J05

Le [parcours de conduite](MIRROR.md) possède seize commandes et quatre franchissements. Les [essais de sauvegarde](../../prototype/test_airlock.py) rechargent chacun des seize arrêts avant et pendant une panne, vérifient les commandes périmées, les réservations, l’annulation et les champs incohérents. Le [parcours web](../../web/airlock_smoke.py) convoque un Dragon des failles à 150 % avec quatre ailes (REP-110, graine 12), recharge les portes ouvertes A puis B et vérifie le rapport unique et l’anatomie finale.

Dans `web/`, lancer `AIRLOCK_FRAMES=60 node --test test_airlock.js`. Les [relevés](../../web/test_airlock.js) utilisent le volume englobant des sommets animés à chaque échantillon, dans les deux sens, et les deux bras de caméra. Les poses sont échantillonnées à raison de 60 intervalles par étape. Cette fréquence est indépendante de la vitesse de rendu de la machine.

| Modèle à quatre ailes, taille 150 % | Poses | Envergure maximale | Marge minimale dans le passage |
| --- | ---: | ---: | ---: |
| REP-110 | 961 | 6,708 | 0,155 |
| INS-105 | 961 | 4,970 | 0,951 |
| INS-103 | 961 | 5,074 | 0,261 |

Les cotes sont exprimées en unités de scène pour une ouverture de 5,70 et un plafond de contrôle à 5,31. Les trois essais emploient le même gabarit d’anatomie pour comparer les articulations. Ils ne couvrent pas toutes les mutations. Le jeu contrôle les arrêts du chariot. Le mouvement entre deux arrêts est local au client.
