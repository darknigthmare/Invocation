# La Volière des songes · Trois nids sous un prisme

**Jouable en 0.13.0** dans les éditions Three.js avec WebGL 2. Trois nids se partagent un prisme. Tourner le prisme change la lumière de tous les nids à la fois. Une seule heure peut donc faire progresser trois chrysalides. L’œuf astral de la nurserie conserve son propre emplacement et son calendrier.

## Faire éclore trois papillons en quatre heures

1. Revenir d’expédition puis ouvrir **La demeure → Songes** ou appuyer sur **Maj + N**. La touche **N** seule ouvre la nurserie.
2. Choisir le nid **I**, la robe **Lune** et la graine **42**. Tisser la chrysalide. Choisir **Soleil** au nid **II** et **Étoile** au nid **III**. Garder la même graine pour les trois. Au clavier, **1**, **2** et **3** choisissent le nid, **↑** et **↓** changent la robe et **E** confirme le tissage hors du champ de saisie.
3. Lire la lumière du **nid I**. Pour la changer, faire glisser le doigt ou la souris horizontalement sur la scène, utiliser les flèches du prisme ou appuyer sur **←** ou **→**. Une rotation est gratuite et ne fait pas passer le temps.
4. Suivre le tableau en choisissant **Avancer 1 h** à chaque ligne. La touche **E** avance d’une heure quand le nid sélectionné contient une chrysalide en cours de maturation. Les chiffres indiquent le nombre de lumières acquises après l’heure.

| Heure écoulée | Lumière au nid I | Au nid II | Au nid III | Progrès I, II, III |
| ---: | --- | --- | --- | --- |
| 1 | Lune | Soleil | Étoile | 1, 1, 1 |
| 2 | Lune | Soleil | Étoile | 1, 1, 2 |
| 3 | Étoile | Lune | Soleil | 2, 2, 2 |
| 4 | Soleil | Étoile | Lune | 3, 3, 3 |

Le deuxième passage sous Étoile compte pour le troisième nid. Les deux autres conservent leurs acquis. Avec cette disposition, trois heures seraient insuffisantes car les nids I et II réclament une rotation dès la deuxième heure, tandis que le nid III doit encore recevoir Étoile.

Choisir **Faire éclore** ou appuyer sur **E**. La chrysalide s’ouvre et libère son nid. **Les nids** ou **Retour arrière** ramènent à la prochaine chrysalide prête. Une éclosion attend indéfiniment la confirmation, même en quittant la pièce.

## Lire la lumière et le temps

| Robe | Première lumière | Deuxième | Troisième | Palette de naissance |
| --- | --- | --- | --- | --- |
| Lune | Lune | Étoile | Soleil | Vert-de-gris |
| Soleil | Soleil | Lune | Étoile | Braise |
| Étoile | Étoile | Étoile | Lune | Violette |

Le symbole du prisme est celui du premier nid. Les deux autres prennent les deux symboles suivants du cycle **Lune → Soleil → Étoile → Lune**. Les trois nids avancent indépendamment d’une étape au plus par heure. Une lumière différente laisse la chrysalide en attente.

Le bouton de conseil ou **A** affiche une suite de lumières au nid I. Le [calcul du chemin le plus court](../../web/src/dream-rules.js) tient compte des trois nids, même si un seul est sélectionné. Deux lumières identiques de suite demandent deux heures. Le conseil ne tourne pas le prisme et ne dépense aucune heure.

L’horloge automatique est suspendue dans la Volière. Le bouton **Avancer 1 h** s’active dès qu’un nid peut progresser. Cette heure s’écoule dans **toute la demeure**. Les plantes de la serre poussent, les commandes se rapprochent, la satiété des résidents baisse et les failles de la [Galerie des Veilleurs](GALLERY.md) continuent de menacer la demeure. L’horloge générale et les heures passées ailleurs éclairent aussi les nids selon le dernier réglage du prisme.

## Coût, carnet et premier envol

Chaque tissage prend une chitine évolutive `ORG-002` et un gel morphogène `LIQ-003`. Les ingrédients sont prélevés ensemble à la confirmation. Un nid occupé, un ingrédient absent ou une graine invalide laisse la réserve intacte. L’éclosion est gratuite.

La première éclosion permet de réclamer **95 crédits** une seule fois. Bâtir une volière pour **100 crédits**, puis choisir **Installer**, ou utiliser un habitat aérien libre et alimenté. Le [Sas des doubles](MIRROR.md) permet aussi d’accompagner le papillon. En partie classique, le parcours des trois nids avec la prime et une construction laisse **495 crédits**, **deux gels** et **aucune chitine**, sans autre dépense.

L’icône du livre ouvre le **Carnet des songes**. Les trois robes révèlent *Le fil pâle*, *L’heure dorée* et *Le ciel à l’envers*. La présence d’un papillon des nids en habitat révèle *Le nom dans la soie*. **Retrouver** montre le papillon d’origine. **Reproduire** prépare sa recette dans le premier nid libre.

Le **Portrait** permet de tourner autour du papillon en glissant. Dès la deuxième éclosion, **Ballet** montre jusqu’à trois papillons en privilégiant les robes différentes. Cette vue laisse chaque résident à sa place. **F8** prend une photo sans interface et **Échap** revient au premier plan.

## Identité et reprise

Le [générateur v8](../../prototype/dream.py) crée un papillon `INS-105` de morphologie volante, avec quatre ailes, deux yeux, une queue de plumes et une surface de cristal. Sa taille et sa stabilité initiales valent 100 %. Seules la robe et la graine entière de −2⁶³ à 2⁶⁴ − 1 déterminent son génome. La robe Lune avec la graine 42 donne la graine de génome `16627230300744122268`, quel que soit le nid ou le temps d’attente. Pour obtenir un autre individu avec le même génome, reprendre la recette et tisser une nouvelle chrysalide. Une mutation, un écho de [la Crypte](CRYPT.md) ou une hybridation ne créent aucune éclosion supplémentaire.

La sauvegarde conserve le réglage, les heures de tissage et les heures de lumière acquises. La [simulation](../../prototype/world.py) vérifie que les trois historiques peuvent provenir d’un seul prisme, qu’aucun nid n’a accueilli deux chrysalides en même temps et que les papillons concordent avec leurs recettes. Les parties antérieures reçoivent trois nids libres. L’œuf, les fioles du [Creuset](CRUCIBLE.md) et des [Marées](TIDE.md) ainsi que les traversées en cours restent indépendants.

L’[aperçu C++17](../../unreal/DREAM.md) a passé 6 613 comparaisons avec Python hors moteur. Le calcul du prisme et les conseils sont vérifiés sur les 6 591 configurations valides. La compilation du nœud Blueprint et la scène Unreal jouable restent à réaliser.
