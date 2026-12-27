"""Letters from the former keepers, shared by the client and the simulation."""

# One route visits several existing activities. The objectives refer to
# durable measures (see chapters.measures) and to destinations, never to HTML.
TASKS = {
    "feeding": (
        "Servir une ration",
        1,
        "habitat",
        "Installez un résident puis nourrissez-le dans sa cellule.",
    ),
    "raising": (
        "Élever deux familles",
        2,
        "habitat",
        "Laissez deux familles distinctes passer dix heures chacune dans un habitat alimenté.",
    ),
    "ward": (
        "Sceller une faille",
        1,
        "gallery",
        "Isolez la cellule puis répétez les trois symboles. Une faille peut aussi être ouverte manuellement.",
    ),
    "repel": (
        "Sceller trois failles",
        3,
        "gallery",
        "Le sceau de chaque cellule reste accessible après une coupure. Rétablissez le courant pour éviter une fuite.",
    ),
    "seal": (
        "Invoquer par la Rose",
        1,
        "rose",
        "Posez les six pierres, déposez les ingrédients et répondez au feu jusqu’à la naissance.",
    ),
    "greet": (
        "Échanger deux saluts",
        2,
        "meet",
        "À la Confluence, lisez les postures d’un bipède et d’un quadrupède de vos cellules. Respectez le recul demandé.",
    ),
    "school": (
        "Remporter un concert",
        1,
        "carillon",
        "Confiez un passage à un résident installé. Gardez quatre lumières par cloche. Les répétitions ne comptent pas.",
    ),
    "echo": (
        "Rappeler un écho",
        1,
        "crypt",
        "Liez une empreinte et alignez les trois anneaux. Vérifiez le prix du rappel dans la crypte.",
    ),
    "lab": (
        "Extraire deux formules",
        2,
        "retort",
        "Terminez deux recettes différentes dans la Verrière. Videz entièrement le dernier récipient.",
    ),
    "hatch": (
        "Faire éclore un œuf",
        1,
        "nursery",
        "Chargez la couveuse. Laissez passer les heures claires et sombres puis ouvrez la coque.",
    ),
    "loom": (
        "Tisser une naissance",
        1,
        "loom",
        "Placez deux parents de même morphologie dans des cellules distinctes. Choisissez leurs traits sur le métier.",
    ),
    "mutation": (
        "Transformer un trait",
        1,
        "evolve",
        "Modifiez un trait chez un résident de la demeure avec le gel de mutation.",
    ),
    "journey": (
        "Ramener trois prélèvements",
        1,
        "portal",
        "Visitez une dimension. Prélevez ses trois ressources avant le retour.",
    ),
    "atlas": (
        "Compléter les trois voyages",
        3,
        "portal",
        "Rapportez les trois prélèvements de chaque dimension, y compris ceux du Vide.",
    ),
    "wings": (
        "Récolter une orchidée",
        1,
        "wing",
        "Cultivez une orchidée dans le vivarium de l’aile de verre, sous tension.",
    ),
    "garden": (
        "Récolter les trois cultures",
        3,
        "garden",
        "Dans la serre, plantez puis récoltez chacune des trois variétés de cristaux.",
    ),
    "mirror": (
        "Traverser avec l’original",
        1,
        "mirror",
        "Réservez une cellule compatible libre. Comparez les mesures du prisme et la pulsation des deux silhouettes.",
    ),
    "dream": (
        "Libérer un papillon",
        1,
        "dream",
        "À la Volière, tissez une chrysalide puis accordez vos deux lentilles avant l’éclosion.",
    ),
    "tide": (
        "Faire naître une raie",
        1,
        "tide",
        "Dosez les deux essences et tracez une figure fermée à la table des Marées.",
    ),
    "dragon": (
        "Éveiller le dragon",
        1,
        "crucible",
        "Suivez la recette du Creuset astral. Surveillez la température et le volume versé.",
    ),
    "bond": (
        "Gagner la confiance",
        1,
        "whisper",
        "Au salon, répondez aux trois demandes d’un même résident.",
    ),
    "auto": (
        "Obtenir une intervention",
        1,
        "habitat",
        "Dans une cellule occupée, activez un automate. À 80 de satiété et sans autre repas, le distributeur réglé à 50 intervient après 31 h.",
    ),
    "contracts": (
        "Encaisser cinq contrats",
        5,
        "contracts",
        "Encaissez les primes des études terminées dans le registre des contrats.",
    ),
    "families": (
        "Réunir douze familles",
        12,
        "book",
        "Invoquez des fiches différentes. Une famille ne compte qu’une fois, même avec plusieurs spécimens.",
    ),
    "forms": (
        "Réunir quatre morphologies",
        4,
        "book",
        "Au cercle, sélectionnez des fiches de quatre silhouettes différentes.",
    ),
    "model": (
        "Donner vie à une sculpture",
        1,
        "model",
        "Au cabinet, choisissez une silhouette puis modelez ses traits et confirmez sa création.",
    ),
    "gallery": (
        "Sculpter les huit silhouettes",
        8,
        "model",
        "Donnez vie à un modèle de chacune des huit morphologies. Les doubles et les échos ne comptent pas.",
    ),
    "delivery": (
        "Ranger une livraison",
        1,
        "depot",
        "Commandez au marché. À l’arrivée du coffre, ouvrez-le au comptoir et rangez son contenu.",
    ),
}

# title, signature, opening, four pairs (task, letter on completing the task), final title
STORIES = {
    "career": (
        "La maison sans maître",
        "Louison, intendante",
        "À mon retour, une seule tasse fumait sur la table. Nous étions deux cent douze à habiter ici.",
        (
            ("seal", "La tasse vient de se remplir. La maison a recompté ses hôtes."),
            ("feeding", "Le premier invité a laissé une miette sur le seuil. J’y ai vu un merci."),
            ("raising", "Deux noms ont reparu sur la nappe, brodés d’un fil que je croyais usé."),
            (
                "contracts",
                "Tu peux rayer mon nom du registre. À toi de dresser la table, désormais.",
            ),
        ),
        "Intendant des seuils",
    ),
    "sandbox": (
        "Les clefs sous le lierre",
        "Basile, jardinier",
        "J’ai enterré la clef du verger. Pour la retrouver, cherche ce qui pousse même dans la nuit.",
        (
            ("garden", "Les cristaux chantent à trois voix quand on les met dans la même poche."),
            ("wings", "Leur chant a fendu une racine. Elle s’enroulait autour d’une serrure."),
            ("dream", "Un battement de soie suffit pour faire tourner cette petite porte."),
            ("tide", "Le verger flotte sous la serre. Les raies y font tomber les fruits mûrs."),
        ),
        "Jardinier des marées",
    ),
    "creative": (
        "Le huitième miroir",
        "Alda, sculptrice",
        "On m’a demandé huit statues. J’ai rendu huit socles vides. Les modèles ont préféré partir ensemble.",
        (
            ("model", "Il y a encore la marque de mon pouce, juste derrière son oreille."),
            ("mutation", "Un trait a changé. J’avais oublié le plaisir de me laisser surprendre."),
            ("loom", "Deux profils dans la même ombre. Le métier dessine mieux que moi."),
            (
                "gallery",
                "Je te lègue mes huit socles. Place-les au jardin. On s’y assoit très bien.",
            ),
        ),
        "Modeleur de songes",
    ),
    "nightmare": (
        "Six heures avant l’aube",
        "Nox, guetteuse",
        "Une cloche bat toutes les six heures. À chaque coup, quelqu’un essaie une autre fenêtre.",
        (
            ("ward", "Le verre est froid. Un doigt a dessiné trois traits de notre côté."),
            ("auto", "Les roues de cuivre tournent même lorsque je ferme les yeux. Enfin."),
            (
                "repel",
                "Trois fenêtres intactes. Un visage s’attarde encore dans le miroir du palier.",
            ),
            (
                "mirror",
                "La bonne ombre est rentrée. Je dors cette nuit. La cloche reste à ta garde.",
            ),
        ),
        "Vigie de minuit",
    ),
    "collector": (
        "L’atlas inachevé",
        "Aliénor, relieuse",
        "Le livre que je t’envoie a douze fermoirs et aucune page. Présente-lui une forme qu’il ne connaît pas.",
        (
            ("hatch", "Un morceau de coquille vient de se glisser sous la couverture."),
            ("forms", "Quatre feuillets se sont ouverts. Les dessins changent au toucher."),
            ("school", "La marge a retenu la vibration d’une cloche. Approche un peu l’oreille."),
            (
                "families",
                "Les douze fermoirs ont cédé. Au revers, le livre a dessiné ton portrait.",
            ),
        ),
        "Relieur des merveilles",
    ),
    "research": (
        "La preuve par deux",
        "Héloïse, verrière",
        "Mon dernier relevé contient deux écritures. Répète mes expériences et dis-moi où je change de main.",
        (
            ("lab", "Les deux essences troublent le verre exactement à la même hauteur."),
            ("mutation", "J’ai souligné le trait variable en rouge. L’autre main aussi."),
            (
                "loom",
                "Ce fil est double depuis le premier nœud. As-tu gardé une loupe près de toi ?",
            ),
            (
                "echo",
                "J’ai enfin reconnu la seconde écriture. Mon écho tient sa plume de la main gauche.",
            ),
        ),
        "Maître de la Verrière",
    ),
    "containment": (
        "Le serment du guet",
        "Orso, serrurier",
        "Sous chaque plaque de cuivre, j’ai gravé le nom de celle ou celui qui dort de l’autre côté.",
        (
            ("ward", "Premier tour de clef. La vibration de la porte s’est tue."),
            (
                "delivery",
                "Dans la paille du coffre, j’ai trouvé un morceau de la serrure disparue.",
            ),
            (
                "repel",
                "Les trois gâches sont en place. Il reste à reconnaître le pas de nos pensionnaires.",
            ),
            (
                "bond",
                "On a frappé trois fois. J’ai répondu. La porte est restée ouverte toute la soirée.",
            ),
        ),
        "Gardien des noms",
    ),
    "revival": (
        "La chambre d’ambre",
        "Agathe, archiviste",
        "Un nom s’efface de la plaque. Il me reste sa première empreinte et quelques heures de lumière.",
        (
            ("echo", "La voix a retrouvé sa hauteur. Elle a demandé si le temps avait été long."),
            (
                "feeding",
                "Je lui ai servi le même repas. Cette fois, la première bouchée l’a fait rire.",
            ),
            ("bond", "Nous avons parlé du passé. Son souvenir de la pièce est différent du mien."),
            ("dream", "Le papillon est allé se poser sur la plaque. Un nom nouveau y apparaît."),
        ),
        "Archiviste des secondes vies",
    ),
    "cosmic": (
        "Le ciel dans un puits",
        "Silas, arpenteur",
        "Une étoile s’est noyée dans notre puits. Son reflet m’indique une destination chaque soir.",
        (
            ("journey", "Les trois échantillons s’aimantent. Une aiguille pointée vers le fond."),
            ("tide", "Une raie a traversé la lumière. Une route se dessine dans son sillage."),
            ("atlas", "Mes trois cartes forment un cône. La pointe coïncide avec la margelle."),
            (
                "dragon",
                "Le souffle du dragon a vidé le puits. L’étoile a repris sa place au-dessus de nous.",
            ),
        ),
        "Arpenteur du Vide",
    ),
    "infernal": (
        "Les hôtes du brasier",
        "Isabeau, maîtresse des feux",
        "J’ai réuni deux voisins autour du dernier foyer. Chacun prétend que l’autre lui a volé sa flamme.",
        (
            ("greet", "Ils ont réussi à échanger un signe. Leurs ombres se touchent déjà."),
            (
                "raising",
                "Après dix heures, le feu brûle toujours. Chaque hôte l’alimente à son tour.",
            ),
            ("school", "À la troisième cloche, les deux voix ont trouvé une note commune."),
            (
                "dragon",
                "Un troisième voisin vient de demander une place. Il a apporté de quoi chauffer tout l’hiver.",
            ),
        ),
        "Maître des braises",
    ),
}
