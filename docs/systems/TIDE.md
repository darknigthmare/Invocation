# Les Marées de verre · La raie spectrale

**Jouable en 0.12.0** dans les éditions Three.js avec WebGL 2. À la verrière, la dose colore la raie, le sceau décide de sa taille et le brassage détermine ce qu’elle apportera dans son premier bassin. L’horloge automatique s’arrête pendant le rituel.

## Premier passage à la verrière

1. Rentrer de l’expédition et choisir **La demeure → Marées** ou appuyer sur **F**. Dans le [Salon des murmures](WHISPERS.md), cette touche commande le portrait.
2. Garder le curseur à **50 ml** d’ichor. L’ectoplasme complète les 100 ml. Tourner la roue dans le sens horaire jusqu’à **4 tours**. Tourner à rebours pour corriger ou utiliser les boutons **−** et **+**. Au clavier, hors du curseur, **←** et **→** ajustent la dose par pas de 5 ml, **↑** et **↓** modifient le nombre de tours.
3. Appuyer sur **E** ou choisir **Tracer le sceau**. Dessiner un grand anneau sur la lentille, au doigt ou à la souris. Revenir près du point de départ. Le nom du signe et les traits prévus apparaissent quand le geste est reconnu. **Retour arrière** efface le trait. Les modèles **Anneau** et **Huit** sont aussi disponibles avec **1** et **2**.
4. Conserver la graine **42** puis choisir **Invoquer** ou appuyer sur **E** hors du champ de saisie. Observer la raie Améthyste à deux yeux. Encaisser les **85 crédits** du contrat, bâtir un bassin pour **80 crédits** et choisir **Installer**. Un habitat compatible, libre et alimenté convient aussi.
5. Choisir **Portrait** ou appuyer sur **E**. Glisser pour tourner autour de la raie, prendre une photo sans interface avec **F8** et revenir avec **Échap**. Dès la deuxième naissance, **Banc** réunit la raie choisie et jusqu’à deux autres raies de la demeure, même en attente de bassin. Cette vue laisse les résidents à leur place.

## Quatre feuillets avec trois invocations

L’icône du livre ouvre l’**Atlas des marées**. Après la première installation, choisir **Mélanger** et garder la même graine pour les deux essais suivants. Pour dessiner le huit, former deux boucles de taille voisine en sens opposés, avec un croisement au centre. Un huit couché ou debout convient.

| Ichor / ectoplasme | Tours | Sceau | Raie à la naissance | Stabilité | Contamination à la première installation |
| --- | ---: | --- | --- | ---: | ---: |
| 50 / 50 ml | 4 | Anneau | Améthyste, 2 yeux, 100 %, queue lisse | 100 % | +0 |
| 70 / 30 ml | 1 | Huit | Corail, 4 yeux, 125 %, queue épineuse | 70 % | +30 |
| 30 / 70 ml | 4 | Anneau | Lagune, 2 yeux, 100 %, queue lisse | 100 % | +0 |

L’anneau révèle *La cloche noyée* et le huit *La passe jumelle*. La première installation d’une raie issue d’un mélange à quatre tours révèle *Le puits de sel*. Réunir les trois robes ouvre *Le phare sous la tour*. L’atlas relit les recettes des résidents, même après une mutation. La raie du cercle classique, les échos de [la Crypte](CRYPT.md) et les hybrides ne portent pas ces recettes.

En partie classique, avec une seule construction et sans autre dépense, les trois essais laissent **505 crédits**, **deux obsidiennes** et **150 ml de chaque liquide**. Il reste pour chacun une fiole fermée et un fond de 50 ml. La prime du contrat se réclame une seule fois.

## Coût et première immersion

- Une invocation réussie consomme une obsidienne spectrale `MIN-001` et 100 ml de mélange. Le curseur règle l’ichor `LIQ-001` au millilitre près entre 20 et 80 ml. L’ectoplasme `LIQ-002` fournit le complément.
- Les deux fonds de fiole sont communs au [Creuset astral](CRUCIBLE.md). Chaque liquide puise d’abord dans son fond puis, si nécessaire, dans un nouveau flacon de 100 ml. Après un dragon à 60 ml d’ichor, une raie à 40 ml finit exactement la fiole d’ichor. Le brouillon ne réserve rien. Un manque ou un geste refusé laisse les trois stocks intacts.
- De 20 à 44 ml d’ichor, la robe est **Lagune**. De 45 à 55 ml inclus, elle est **Améthyste**. De 56 à 80 ml, elle est **Corail**. L’anneau donne toujours deux yeux et une taille de 100 %, le huit quatre yeux et une taille de 125 % à la naissance.
- La roue va de 0 à 8 tours. Chaque tour d’écart avec 4 ajoute dix points de pollution. La stabilité initiale vaut 100 % moins cette pollution. La queue est lisse de 3 à 5 tours et épineuse aux autres réglages.
- À la première installation réussie, la pollution s’ajoute à la contamination de la raie, plafonnée à 100. Dans le [Sas des doubles](MIRROR.md), seule la quatrième étape applique cet effet. En cas d’annulation ou de panne avant l’arrivée, la pollution attend le prochain transfert réussi. Après les soins, un déménagement ou un rappel, la même raie ne reçoit plus ce supplément.

## Reprise, parité et limites

Dans l’atlas, **Retrouver** montre l’individu existant. **Reproduire** recharge la préparation et son tracé. Confirmer crée un autre résident et prélève de nouveau les ingrédients. La sauvegarde web garde séparément le brouillon, qui peut contenir un geste inachevé.

Le [lecteur du tracé](../../prototype/tide_trace.py) accepte de 7 à 256 couples entiers dans le carré de 0 à 1 000. La largeur ou la hauteur doit atteindre 220 unités, et le rapport du grand côté au petit côté doit rester inférieur ou égal à 3,5. L’écart entre les extrémités ne doit pas dépasser 26 % du grand côté. Après normalisation, la longueur, l’aire signée et le nombre de tours autour de plusieurs points distinguent les deux signes. Un gribouillis fermé peut donc être refusé.

La [simulation Python](../../prototype/tide.py) valide chaque `tide_cast`. Pour la famille `AQU-105`, le génome v7 dépend de la dose, des tours, du signe reconnu et de la graine entière de −2⁶³ à 2⁶⁴ − 1. Le navigateur transmet la graine en texte pour préserver les chiffres. Inverser le sens d’un anneau conserve le génome à recette égale. La première recette du tableau avec la graine 42 produit la graine de génome `4996158004835170179`. Les anciens générateurs restent lisibles.

Le [client web](../../web/src/tide-rules.js) prédit le signe et la robe avant la dépense. L’[aperçu C++17](../../unreal/TIDE.md) a été comparé au calcul Python sur 14 098 cas hors moteur en 0.18.0. La compilation du nœud Blueprint dans Unreal Engine 5.6 et la scène jouable Unreal restent à vérifier. La naissance, les transferts, les paiements et la sauvegarde sont assurés par la simulation Python.

## Les trois sillages · 0.18.0

Le troisième signe est le **Trèfle**. Dessiner trois boucles autour d’un même cœur, dans le même sens, sans lever le doigt. Revenir au point de départ. Le modèle guidé se trouve à côté du huit et répond à **3**. Une raie née du trèfle possède **quatre yeux et une taille de 150 %**. Elle révèle le cinquième feuillet de l’atlas, *Les trois sillages*. La dose, les tours, les coûts et le premier transfert suivent les mêmes règles que pour les deux autres signes.

Le lecteur conserve la priorité de l’anneau et du huit pour préserver les recettes existantes. Il cherche ensuite trois groupes distincts autour de 24 points équidistants. Les enroulements doivent avoir le même signe. Une figure trop comprimée ou une boucle trop petite peut être refusée. Pour corriger le dessin, élargir les lobes et espacer leurs axes d’environ un tiers de tour.

Le [corpus synthétique](../../web/test_tide_parity.py) comporte des variations de sens, d’inclinaison, de départ, d’échantillonnage et de tremblement. Python et JavaScript ont donné les mêmes réponses sur les 6 500 essais.

| Intention | Anneau lu | Huit lu | Trèfle lu | Refus |
| --- | ---: | ---: | ---: | ---: |
| Anneau | 1 500 | 0 | 0 | 0 |
| Huit | 0 | 1 481 | 0 | 19 |
| Trèfle | 0 | 0 | 1 246 | 254 |
| Tracé aléatoire | 0 | 0 | 0 | 2 000 |

Ces chiffres décrivent les dessins générés pour le test. Pour mesurer la reconnaissance en partie, il reste à recueillir une série de tracés volontaires au clavier assisté, à la souris et au tactile, puis à distinguer les refus des confusions.

## Saisir une fiole · 0.18.0

Dans **Marées**, choisir **Saisir** sur l’ichor ou l’ectoplasme. Une fiole fermée de 100 ml quitte la réserve. L’établi montre séparément le fond de fiole, l’éprouvette et la perte. Glisser vers le bas pour prévisualiser le volume puis relâcher pour le verser. Les boutons **+ 1 ml** et **+ 10 ml** et les touches **→** et **↑** permettent de finir au millilitre près. Une interruption avant relâchement annule la seule prévisualisation.

- **Lâcher** renverse jusqu’à 3 ml du liquide encore dans la fiole. Le liquide de l’éprouvette reste protégé. Revenir dans les Marées après une sauvegarde montre la fiole au sol. Choisir **Ramasser** ou **E**, puis reprendre la mesure.
- **Doser** reprend la quantité mesurée entre 20 et 80 ml. L’autre liquide complète les 100 ml. En dehors de cet intervalle, **Ranger la fiole** conserve le réglage antérieur. **E** confirme l’action indiquée. Les quantités propres rejoignent le stock commun au Creuset. Les pertes restent au registre. L’invocation prélève la recette une seule fois.
- Essai de contrôle avec une fiole d’ichor. Après 50 ml versés et un lâcher, vérifier 47 ml restants, 50 ml versés et 3 ml perdus après reprise. Ramasser, ajouter 10 ml et doser. Il reste 97 ml utilisables. Après une naissance à 60 ml, le fond vaut 37 ml.

Le [contrôle de conservation](../../prototype/test_workshop.py) couvre cent volumes, l’épuisement du fond et le partage avec le Creuset. La fiole est un instrument de mesure sur l’établi. La perte correspond à un geste explicite avec un plafond fixe. La chute libre et la simulation physique du liquide dans les pièces restent à développer.

## Boucles inclinées · 0.19.0

Le point doré indique où refermer le trait. Si le dessin est trop court, ouvert ou déséquilibré, la table propose un geste de correction. Une deuxième lecture des boucles, de leur orientation et de leur enroulement intervient après les règles précédentes. Les motifs déjà validés conservent leur lecture.

Sur le [jeu de dessins déterministe](../../tools/gesture_cases.py), l’Anneau reste à 1 500 réussites sur 1 500. Le Huit passe de 1 481 à 1 500 et le Trèfle de 1 246 à 1 499. Les 2 000 tracés aléatoires sont refusés. Une seconde série fait varier les angles, l’espacement des points et la taille de chaque pétale indépendamment.

| Deuxième série | Effectif | Lectures correctes en 0.18 | Lectures correctes en 0.19 |
| --- | ---: | ---: | ---: |
| Anneau | 400 | 400 | 400 |
| Huit | 400 | 42 | 400 |
| Trèfle | 400 | 325 | 400 |
| Ouverture, double tour ou quatre pétales | 1 200 | — | 1 200 refus |

Les 8 900 réponses de Python, du navigateur et du noyau C++17 concordent. Les générateurs emploient des formes mathématiques. Il reste à comparer les gestes de volontaires sur différents appareils.
