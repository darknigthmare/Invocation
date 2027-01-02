# Level design · La demeure et ses dimensions

Ce document fixe les règles d’espace, les mesures et les preuves. Statuts utilisés : **intégré** (dans le jeu), **testé** (contrôle reproductible), **proposé** (à prototyper). Aucun plan n’est **validé** : cela demande des joueurs et du matériel cible.

## Ce que l’espace doit raconter

1. **Voir avant d’atteindre.** Un objectif se montre depuis un point de décision, puis le chemin s’en écarte.
2. **Un lieu, une forme.** On doit reconnaître une destination à son plan, sans sa couleur.
3. **Le détour paie, le demi-tour non.** Revenir sur ses pas doit rester un choix. Le retour au sanctuaire est disponible partout.
4. **L’heure est le prix de la distance.** L’horloge automatique avance d’une heure toutes les 12 secondes de marche. Partir loin pendant une alerte est une décision.
5. **Les carrefours respirent.** Pas d’éclat, pas de décor devant la vue, une boussole au sol.

## Métriques du joueur

| Mesure | Valeur | Source |
| --- | ---: | --- |
| Hauteur de caméra | 1,65 m | [navigation](../../web/src/navigation.js) |
| Marche | 2,9 m/s | [plans](../../web/src/levels.js) |
| Course | 4,7 m/s | [scène](../../web/src/scene.js) |
| Marche assistée | 4,6 m/s | [navigation](../../web/src/navigation.js) |
| Passerelles, caisse en main | 2,41 m/s, 3,14 m/s en course | [passerelles](../../web/src/gantry-walk.js) |
| Portée d’un éclat | 2,05 m | [navigation](../../web/src/navigation.js) |
| Rayon praticable d’un îlot | 2,78 m | [plans](../../web/src/levels.js) |
| Largeur praticable d’un pont | 2,46 m | [plans](../../web/src/levels.js) |

## Les trois dimensions · intégré et testé

Jusqu’ici, les trois destinations partageaient un même plan en Y de quatre îlots. Seuls le décor et le butin changeaient. Chaque monde possède maintenant son plan. Le [Carrefour des feux](DIMENSION_ENGINE.md) conserve le Y d’origine, sur lequel ses grilles sont modelées.

| Plan | Îlots | Ponts | Parcours guidé | Marche | Course | Ordre le plus long |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Y d’origine (Carrefour) | 4 | 3 | 41,4 m | 14,3 s | 8,8 s | 52,3 m |
| Îles du Néant | 5 | 5 | 54,6 m | 18,8 s | 11,6 s | 78,8 m |
| Forges écarlates | 6 | 5 | 79,0 m | 27,2 s | 16,8 s | 104,0 m |
| Givre éternel | 6 | 6 | 68,5 m | 23,6 s | 14,6 s | 105,8 m |

Distances de centre à centre, sans les énigmes ni l’observation du décor. Les durées sont calculées, pas chronométrées auprès de joueurs.

```text
   NÉANT · la ronde      FORGES · la nef       GIVRE · les lacets
         II                    III                    ·
       /    \                   |                  /    \
     I        III               ·——II            II       III
       \    /                   |                  \    /
         ·                  I——·                      ·
         |                      |                       \
       seuil                  seuil                      I
                                                       /
                                                   seuil
```

**Îles du Néant — choisir un sens.** Du carrefour, l’éclat II est droit devant, de l’autre côté du vide. Aucun pont n’y mène directement. Les deux sens de la ronde ont la même longueur et aucun ne demande de revenir sur ses pas.

**Forges écarlates — tenir l’axe ou s’en écarter.** Trois arches alignées cadrent le cœur magmatique dès le seuil. Les deux chapelles latérales demandent de quitter l’axe, une fois à gauche, une fois à droite. C’est la traversée la plus longue : à la marche, elle dépasse deux heures de la demeure. Une faille s’ouvre après trois heures.

**Givre éternel — perdre puis retrouver le cap.** Le premier pont part de biais. Le chemin se replie sous une arche brisée puis s’ouvre sur une boucle. Commencer par l’ouest économise 7 m.

### Règles contrôlées

Le [contrôle des plans](../../web/test_levels.js) refuse un plan qui enfreint une de ces règles :

- deux îlots à plus de 9,5 m, des ponts de 9,5 à 20 m ;
- au moins 70° entre deux ponts d’un même îlot, pour qu’on les distingue et que leurs balises ne gênent pas ;
- aucun pont à moins de 5 m d’un îlot qu’il ne dessert pas ;
- aucun pied d’arche sur une surface praticable ;
- la piste mène à chaque éclat depuis tout point praticable, toujours au-dessus du sol ;
- l’ordre proposé par la piste est le plus court possible ;
- premier éclat à moins de 9 s de marche, traversée guidée sous 30 s ;
- aucun décor devant l’éclat II vu du carrefour du Néant.

L’[audit en navigateur](../../web/levels-audit.mjs) joue les trois traversées et le Carrefour : départ, trois éclats, rechargement au premier, astrolabe, retour et prime.

### Modifier ou ajouter un plan

1. Décrire îlots, liaisons, îlots à butin et arches dans [levels.js](../../web/src/levels.js). L’îlot 0 est le seuil. Collision, piste, mini-carte et maçonnerie lisent cette même source.
2. Garder **trois éclats**, indices 0 à 2. La sauvegarde ne contient que ces indices, jamais une coordonnée. Une position enregistrée qui tombe hors du nouveau plan ramène au seuil.
3. Lancer `node --test test_levels.js` puis `npm run build` et `npm run audit:levels` dans `web/`.
4. Regarder les captures : `node levels-audit.mjs dossier`. Un plan correct sur le papier peut cacher sa propre vue.

## La demeure · intention d’origine

Plan fonctionnel initial : entrée/livraisons → bureau → réserve → atelier → sas → salle rituelle → sas de transfert → deux habitats. Chambre personnelle et accès technique en périphérie. Éviter les trajets répétitifs : stockage près de l'atelier, lavage près des sas.
Extensions par modules : bibliothèque, laboratoire de réanimation, quarantaine, vivarium, aquarium, spectres, observatoire, biomécanique, serveurs, salon, musée, serre, crypte. Chaque module a alimentation, accès, ventilation fictive, sécurité et points d'interaction. Les salles spécialisées sont des configurations, non des bâtiments obligatoires.
Flux séparés : joueur, livraison, spécimens, déchets, énergie. Portes et couloirs dimensionnés selon enveloppe de créature ; transfert alternatif pour colosses. Sas avec état lisible, possibilité de retour en cas d'incident.
Progression : restaurer pièces existantes puis extensions souterraines. Portails instanciés facultatifs. Pas de monde ouvert.
Validation : parcours complet sans chargement bloquant, navigation de toutes tailles compatibles, visibilité des alarmes, accès de secours, placement mobilier sans obstruction, persistance des objets.

### Rôle des lieux jouables

| Lieu | Question posée au joueur | Lien avec les autres |
| --- | --- | --- |
| [Sanctuaire](RITUAL_ENGINE.md) | Qui faire venir, et avec quelle dose ? | Consomme la réserve, alimente les cellules |
| [Galerie](GALLERY.md) | Qui protéger en premier ? | Reçoit les failles, dépend du courant |
| [Aile de verre](WING.md) | Quel plan garde tout le monde relié à la sortie ? | Porte Myr, la caisse et le vivarium |
| [Comptoir](DELIVERY.md) | Payer plus cher ou attendre ? | Ses délais courent pendant les traversées |
| [Crypte](CRYPT.md) | De qui garder l’empreinte ? | Prolonge un résident au-delà de son départ |
| [Marées](TIDE.md), [Creuset](CRUCIBLE.md) | Quel facteur changer, et un seul ? | Partagent les mêmes fioles |
| [Volière](DREAM.md) | Servir un nid maintenant ou trois ensuite ? | Chaque essai coûte une heure partout |
| [Sas](MIRROR.md) | Lequel des deux est le mien ? | Passage obligé des grands transferts |
| [Dimensions](DIMENSION_ENGINE.md) | Ai-je le temps de partir ? | Ramènent trois prélèvements et une prime, pendant que la maison continue |

## Propositions à prototyper

Classées par preuve attendue, aucune n’est commencée.

- **Un signe par monde.** Une interaction propre à chaque plan (sens de la ronde, chaleur des chapelles, pont exposé du Givre). À ne retenir que si des joueurs décrivent les trois mondes autrement que par leur couleur.
- **Le quatrième îlot.** Un fragment de récit facultatif hors piste, sans crédit. Mesurer combien de joueurs s’en écartent.
- **Trajets de la demeure.** Relever les allers-retours réels d’une première garde avant de déplacer une seule pièce.

## Essais auprès de joueurs · à faire

Cinq personnes, sans consigne, piste désactivée. Relever : premier éclat ramassé, sens choisi dans la ronde, demi-tours, temps réel, et la réponse à « dessinez le plan du monde que vous venez de quitter ». Si moins de trois dessins se distinguent, revoir les formes avant les décors.
