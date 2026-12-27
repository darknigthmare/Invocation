# L’Aile de verre

**Jouable dans l’édition web 0.8.0.** Le joueur aménage trois pièces depuis une maquette suspendue dans un observatoire. Les récoltes vont dans la réserve de la partie. Les heures écoulées sur la maquette comptent pour toute la demeure.

> J’ai laissé le sas sous tension. Quand le verre chantera, regarde où les cristaux ont repoussé. La fleur aime avoir les pieds dans la pierre.
>
> Sélène, veilleuse de jour

## Un plan qui se déplace avec vous

Dans le menu, choisir **La demeure → Aile de verre**. En exploration, **U** ouvre la maquette. La capuche rouge et la bordure dorée indiquent votre position. Les ponts se forment entre les pièces qui partagent un côté. Les flèches suivent ces ponts. On peut aussi toucher le bâtiment ou utiliser le bandeau du bas. Si une pièce est à deux ponts, le bandeau donne le nom de l’étape intermédiaire.

| Au départ | Fonction | Repère |
| --- | --- | --- |
| B3 · Sas fixe | Couper ou rétablir l’alimentation commune | Deux tours bleues |
| B2 · Réserve | Prendre une graine gratuite | Étagères de fioles et alambic |
| A2 · Vivarium | Planter et récolter une orchidée de verre | Coupole verte |
| C3 · Veine | Offrir un supplément si le vivarium la recouvre à la récolte | Cristaux violets |

Les colonnes A, B, C vont de gauche à droite. Les rangées 1, 2, 3 partent du fond. Les neuf touches de la rangée numérique suivent cet ordre en mode aménagement. **1** désigne A1 et **9** désigne C3.

Glisser la réserve ou le vivarium sur une case turquoise. Autre possibilité, choisir **Aménager** ou **R**, sélectionner la pièce avec les flèches gauche et droite, puis toucher sa destination ou appuyer sur la touche correspondante. **Échap** quitte ce mode sans déplacement. Le jeu valide le plan complet avant de changer la position des pièces. Pour inverser deux pièces, déposer l’une sur l’autre ou choisir **Échanger**.

Tous les plans conservent une issue praticable vers le sas. Les pièces peuvent se toucher en diagonale mais aucun pont ne les relie en diagonale. Avec les trois pièces initiales, seize dispositions sont possibles. A1 et C1 restent hors de portée avec trois modules et le sas en B3. Le déplacement emporte les occupants, la graine en main, la plante et sa croissance. Les noms des pièces identifient les lieux dans la sauvegarde. Les coordonnées indiquent où ils se trouvent à cet instant.

## Suivre la veine d’améthyste

La touche **E** propose la prochaine étape. Rejoindre la réserve et prendre une graine. Passer au vivarium puis planter. Une seule culture est possible à la fois. Après **trois heures sous tension**, l’orchidée fleurit. **T** ouvre l’horloge. Une heure s’écoule aussi toutes les douze secondes d’exploration active. Les panneaux suspendent l’avance automatique. La plante continue de pousser pendant une expédition.

La récolte donne deux obsidiennes spectrales. **Sur la veine, elle en donne trois.** Seul l’emplacement au moment de la récolte compte. On peut encore déplacer la fleur adulte. La veine suit le cycle C3 → B1 → A3 → C3. Le bouton violet ouvre un plan qui précise sa position. Une récolte hors de la veine déplace aussi les cristaux. La première récolte débloque la prime unique **Architecte de verre** de 45 crédits, à réclamer avec **C**.

Une coupure suspend les interactions de culture, la croissance et la ronde de Myr. La fleur conserve ses acquis. Une graine en main reste disponible. L’alimentation des habitats de la galerie est indépendante. L’aménagement, la marche, le plan et le retour au sanctuaire restent disponibles.

## Myr, sentinelle de verre

Le bouton **Myr** ouvre la fiche et le portrait de la sentinelle. **F8** permet de conserver son portrait sans le panneau. La ronde est facultative et commence sur ordre. Le joueur peut la suspendre à tout moment. Myr reste alors sur sa dernière pièce et garde sa prochaine étape en mémoire.

Myr quitte le sas, visite la réserve, rejoint le vivarium puis rentre au sas. Elle avance d’un pont par heure alimentée. Une ronde sans intervention dure quatre heures sur un plan fixe à trois pièces. Lors d’un réaménagement, elle recalcule le prochain pont. Traverser le sas en chemin vers le vivarium ne termine pas une ronde.

À chaque heure, une faille encore en avertissement dans la [Galerie des Veilleurs](GALLERY.md) a priorité sur la marche. Par défaut, Myr isole à distance celle dont l’échéance est la plus proche. À échéance égale, l’identifiant interne de la cellule les départage. L’intervention remplace le déplacement de cette heure. Elle est encore possible au début de la dernière heure avant le choc. Le registre indique la cellule protégée. La sentinelle n’utilise ni ration ni ingrédient.

Le joueur doit encore composer le sceau. Myr ne se charge ni des failles déjà ouvertes ni des cellules isolées. Elle ne nettoie pas la contamination et ne touche pas aux automates. Elle reste en service pendant une expédition tant que l’aile est alimentée.

## Deux parcours à reproduire

1. **Une livraison de cristal.** Commencer avec cinq obsidiennes et 500 crédits. Déplacer le vivarium en C3, prendre une graine et planter. Couper le courant au sas, passer trois heures et enregistrer dans un emplacement manuel. Recharger et retrouver la croissance inchangée. Alimenter l’aile, attendre trois heures et récolter. Le stock atteint huit obsidiennes et la prime porte le solde à 545 crédits. La veine se trouve maintenant en B1.
2. **La relève de Sélène.** Dans une nouvelle première garde, rejoindre l’aile et activer Myr avant 21 h. Avancer d’une heure. La chambre II est isolée. Suspendre la ronde, sauvegarder et reprendre. Réactiver Myr et rejoindre la galerie. Terminer le sceau avec Onde, Lune puis Soleil. La mission et les primes gardent les mêmes conditions que lors d’un isolement manuel.

## Limites de cette version

La maquette correspond à une aile spécialisée. Déplacer sa réserve ne déplace pas le marché du sanctuaire. Les intérieurs en vue subjective, les extensions au-delà des quatre pièces et les trajets indépendants du renfort restent à produire. Le [duo local](WHISPERS.md) est disponible dans le salon.


## Ordres de la relève · 0.17.0

Sous **Myr**, choisir de traiter par échéance, de secourir les résidents les plus fragiles ou de donner la priorité aux pannes. Une faille dans sa dernière heure passe toujours avant les autres. Dans chaque groupe, le mode fragilité classe par énergie moins stress et contamination, du plus faible au plus élevé. Le mode panne place les cellules privées de courant en tête. L’échéance puis l’identifiant tranchent les égalités. Une panne de la cellule visée n’empêche pas l’intervention. Une panne de l’aile arrête la ronde.

**Éclat** est une projection de Myr. Si son renfort est activé et qu’il reste une deuxième alerte au début de la même heure, la projection la protège contre un cristal abyssal. Le coût est prélevé au moment de la seconde intervention. La simple activation, une alerte isolée ou un cristal manquant n’entraînent aucune dépense. Lorsque deux cellules différentes sont protégées, le registre consigne les deux interventions.

Les [tests de ronde](../../prototype/test_relief.py) vérifient les priorités, les stocks et les interruptions. Pour vérifier le résultat à l’écran, choisir trois failles, une panne et un seul cristal. Désigner les pannes comme prioritaires puis avancer d’une heure. La chambre spectrale est protégée, le cristal est consommé et une alerte reste à traiter.

## Quatrième pièce · La Verrière · 0.18.0

Ouvrir **Aménager → Verrière** et choisir un socle libre en turquoise. Le module est fourni avec l’aile. Il n’entraîne aucune dépense. Les anciennes parties gardent leur plan à trois pièces jusqu’à l’installation. Une fois la Verrière sous tension, y entrer et appuyer sur **E** pour rejoindre [les Marées](TIDE.md). Si une [caisse](DELIVERY.md) est en main, le chemin vers la réserve a priorité.

Pour créer un passage obligé, installer d’abord la Verrière en B1 puis échanger sa place avec la réserve en B2. Le sas rejoint la réserve et le vivarium par le laboratoire. Le joueur et Myr tiennent compte de tous les ponts disponibles et franchissent une seule porte à chaque déplacement. Les flèches gauche et droite permettent aussi de choisir la pièce en mode aménagement.

Sous **Aménager → Verrière**, **Démonter** est refusé si Myr, Éclat ou le joueur se trouve dans cette pièce ou si un bâtiment serait séparé du sas. Déplacer la Verrière pour rétablir un chemin avant le retrait. Le retrait n’affecte ni la fiole en attente sur l’établi ni les recettes.

La [vérification Python](../../prototype/test_workshop.py) recense 108 plans connectés à quatre pièces, dont 66 autorisent un retrait sans occupant et 42 perdraient au moins un passage. Le [contrôle JavaScript](../../web/test_wing.js) vérifie toutes les destinations, les échanges et le modèle animé de la nouvelle pièce.

## Ronde inverse et secours en duo · J16

Avec **Éclat en renfort**, la luciole ambrée passe par le vivarium, la réserve puis le sas. La ronde de Myr commence par la réserve. Les deux assistants empruntent un pont par heure libre. Un secours solitaire laisse l’autre assistant avancer. Une coupure suspend les deux trajets. La maquette montre chaque position, y compris au repos. La fiche de Myr indique le prochain pont d’Éclat, les tours accomplis et les soins en duo.

Si une seule alerte menace un occupant, **Secourir en duo** dépense une heure et un cristal. Myr isole la cellule. Éclat réduit la contamination de 20 points au plus et le stress de 15 points au plus, avant la simulation de l’heure. Les deux assistants restent sur place. L’intervention laisse une ligne au registre, compte pour un sauvetage et demande encore la composition du sceau. Une cible différente, une nouvelle échéance ou un paiement impossible annulent tout l’ordre. Le bouton ordinaire **Avancer d’une heure** permet toujours l’isolement gratuit d’une seule alerte par Myr.

## Passerelles à pied · 0.19

Dans la maquette, choisir les empreintes **Parcourir les passerelles à pied**. Les vitraux marquent les portes réellement reliées. Le nom sur le fronton indique l’autre rive. Le plan du dessous, les commandes du courant et les deux assistants partagent le même état. À la jonction des deux moitiés d’un pont, le moteur valide le changement de salle avant de reprendre la marche. Un refus replace le joueur du côté de départ.

Sans [caisse de voyage](DELIVERY.md), la balise conduit à la graine en réserve puis au vivarium. Planter, attendre la floraison et récolter comme dans la maquette. La carte reste accessible par l’icône du plan. Une caisse laissée au sol garde sa position sur le pont ou dans la pièce. La reprendre ou la rendre au comptoir avant de déplacer une salle.
