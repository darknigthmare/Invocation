# Le Panier des lucioles

Les quinze mascottes de DLC08 peuvent explorer le bureau du veilleur. Une plume dépasse de l’encrier, une fleur se détache d’un herbier et une luciole peut se cacher jusque dans la bobine de fil. L’anse se rabat et la mascotte saute sur le sous-main. L’objectif est de retrouver les trois lumières dans l’ordre.

## Commencer une piste

1. Activer DLC08 dans le grimoire et laisser les mascottes visibles. Ouvrir le panier depuis les packs ou les soins. En l’absence de compagnon, le raccourci prépare la fiche du mini cerbère.
2. Installer le compagnon dans une cellule compatible, intacte et alimentée. Il lui faut au moins 10 d’énergie, 20 de satiété et un stress inférieur à 40. Terminer son passage au sas ou l’expédition en cours.
3. Choisir la mascotte, puis examiner l’un des six objets au toucher, à la souris ou avec les touches de 1 à 6. Les objets suivent le sens des aiguilles d’une montre, depuis l’encrier. La distance indique le nombre de pas **sur ce cercle**, dans un sens ou dans l’autre. Depuis le 1, « deux pas » désigne le 3 ou le 5. À trois pas il n’y a qu’une possibilité.
4. Chaque indice reste visible jusqu’à la prochaine prise. Les objets déjà éclairés restent acquis. Les trois lucioles doivent venir de trois cachettes différentes.
5. Choisir une seule tâche. Le panier se repose ensuite pendant six heures de simulation, pour l’ensemble de la demeure.

| Touche | Tâche | Effet vérifiable |
| --- | --- | --- |
| 1 | Collecter | Ajouter un cristal abyssal `MIN-002` au stock. |
| 2 | Jardiner | Semer un aster dans le premier pot libre, avec le bonus du sablier s’il est équipé. |
| 3 | Nettoyer | Enlever jusqu’à 40 points de contamination dans chacune des deux cellules occupées éligibles les plus sales. Une panne ou une brèche suspend le nettoyage de la cellule. |

Seules les tâches possibles sont proposées à la validation. Le compagnon dépense 10 d’énergie et gagne jusqu’à 12 de stimulation et 2 de confiance. La recherche seule est gratuite. Le meilleur nombre d’essais et le cumul des tâches figurent au registre. L’abandon conserve les ressources et la prochaine disposition pour ce compagnon. Le repos ne se déclenche qu’après la remise de la récompense.

## Interruption et rendu

Le [registre facultatif](../../prototype/fireflies.py) conserve le compagnon, le numéro de sortie et les essais ordonnés. La simulation recalcule les indices déjà découverts. Le client reçoit les distances et les captures, sans liste des cachettes à venir dans l’interface. Les données restent locales, sans mécanisme anti-triche. Une commande périmée est refusée avant la remise d’un gain. Le retrait du pack conserve la piste, sa réactivation la rend accessible. La fatigue ou un défaut de confinement suspendent les recherches. Une piste devenue impossible peut être abandonnée.

Le [bureau](../../web/src/scriptorium.js) réunit les reliures et les accessoires par matériau. Les tiroirs, gemmes et ferrures emploient des instances. Le cuir et le noyer utilisent leurs propres cartes de couleur, de normales et d’occlusion. Les lucioles, leurs ailes et leurs traînées suivent une prise. Les voix et les impacts sont positionnés sur l’objet choisi. Les indices restent accessibles sans son. La réduction des mouvements place immédiatement le compagnon à destination. La présentation des mascottes sur le bureau utilise une échelle commune sans modifier le génome du résident.

## Vérification

- La [simulation](../../prototype/test_fireflies.py) couvre les 120 ordres possibles, les quinze compagnons, les tâches, la reprise et les entrées invalides.
- Le [test de projection](../../web/test_basket.js) contrôle le cadrage, le passage en photo, l’anse et les indices. Le [parcours navigateur](../../web/basket_smoke.py) rejoue une sortie, recharge à deux endroits et vérifie le jardin et le repos.
- Depuis `web`, `node basket-audit.mjs` fait sauter chaque mascotte entre les sites aux deux échelles génétiques extrêmes. Le test vérifie les sommets des maillages opaques par rapport à des volumes de sécurité autour du bureau, de l’anse et des objets. Il exclut les ombres et accepte la compression du coussin. `--sample` limite le parcours aux départs du panier et aux diagonales passant par le centre. Il ne couvre ni les mutations manuelles ni les collisions entre triangles à l’intérieur d’une mascotte.

**Mesures de la 0.19.** Les 36 trajets dirigés par sujet représentent six départs du panier et trente sauts entre deux objets distincts. Pour les trente sujets, le test à 30 Hz a examiné 34 560 poses et 350 081 126 positions de sommets. La marge minimale relevée entre les sommets et l’enveloppe du panier atteint 5,69 mm. Aucun franchissement des volumes contrôlés n’a été observé. Les trois niveaux du décor comptent 104 434, 64 624 et 42 940 triangles. La cloche ouverte à sa base garde toutes ses rangées. Le mode photo rappelle les 104 434 triangles.
