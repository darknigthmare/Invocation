"""Effects of the 105 catalogued abilities at the carillon.

All targeting and conditions are read from the start of the beat. A power can
therefore charge the lowest bell and ward it without the charge changing the
recipient of the ward. Numeric suffixes follow data/abilities/catalog.csv.
"""

from dataclasses import dataclass
from typing import Callable


@dataclass(frozen=True)
class Gift:
    text: str
    effects: Callable
    when: Callable = lambda s: True


def light(amount, to="target"):
    return "light", to, amount


def ward(amount, to="target"):
    return "ward", to, amount


def breath(amount):
    return "breath", None, amount


def school(surge, glow, first, second, passive, resistance, echo):
    return (surge, glow, (first, second, passive, resistance, echo))


# One interactive action (1 or 2), one passive (3 or 5) and the response
# specific to that school's squall (4). A normal wave never fires the latter.
SCHOOLS = {
    "INF": school(
        "Flamme noire",
        "#ff7844",
        Gift(
            "Donne 3 feux à la cible, ou 5 si elle en a au plus un.",
            lambda s: [light(5 if s.level <= 1 else 3)],
        ),
        Gift(
            "Donne 2 feux à chaque cloche sauf la plus pleine. Protège la cible de 1.",
            lambda s: [light(2, "faint"), light(2, "middle"), ward(1)],
        ),
        Gift(
            "En visant la cloche menacée, absorbe 1 choc et reprend 1 souffle.",
            lambda s: [ward(1), breath(1)],
            lambda s: s.exposed,
        ),
        Gift(
            "Flamme noire · Protège de 2 et ravive la cloche frappée de 1.",
            lambda s: [ward(2, "hit"), light(1, "hit")],
        ),
        Gift(
            "Si la cible a déjà 3 feux, la plus faible gagne 1 feu.",
            lambda s: [light(1, "faint")],
            lambda s: s.level >= 3,
        ),
    ),
    "COS": school(
        "Vide sidéral",
        "#baa1ff",
        Gift(
            "Attire 3 feux vers la cible et 2 vers la plus faible des autres.",
            lambda s: [light(3), light(2, "other")],
        ),
        Gift(
            "Ancre 2 feux et 2 protections sur la cible. La prochaine menace reçoit 1 feu.",
            lambda s: [light(2), ward(2), light(1, "next")],
        ),
        Gift(
            "Quand la cible est celle de la prochaine onde, elle gagne 2 protections.",
            lambda s: [ward(2)],
            lambda s: s.target == s.next,
        ),
        Gift(
            "Vide sidéral · Protège de 2 et donne 1 feu à la prochaine menace.",
            lambda s: [ward(2, "hit"), light(1, "next")],
        ),
        Gift(
            "Si deux cloches sont au même niveau, la troisième gagne 1 feu.",
            lambda s: [light(1, "odd")],
            lambda s: s.odd is not None,
        ),
    ),
    "SPE": school(
        "Passage des ombres",
        "#99ecff",
        Gift(
            "Donne 3 feux à la cible et 2 à la cible précédente. La première fois, les 5 vont ensemble.",
            lambda s: [light(3), light(2, "previous")],
        ),
        Gift(
            "Donne 2 feux à la cible et voile les trois cloches contre 1 choc.",
            lambda s: [light(2), ward(1, "all")],
        ),
        Gift(
            "En changeant de cible, l’ancienne conserve 1 protection.",
            lambda s: [ward(1, "previous")],
            lambda s: s.changed,
        ),
        Gift(
            "Passage des ombres · Protège de 2 et couvre l’onde suivante de 1.",
            lambda s: [ward(2, "hit"), ward(1, "next")],
        ),
        Gift(
            "Si la cible est protégée, elle gagne 1 feu et 1 souffle revient.",
            lambda s: [light(1), breath(1)],
            lambda s: s.cover > 0,
        ),
    ),
    "NEC": school(
        "Lassitude",
        "#ff9d90",
        Gift(
            "Restaure 3 feux sur la cible et 2 sur la dernière cloche frappée.",
            lambda s: [light(3), light(2, "last")],
        ),
        Gift(
            "Donne 1 feu à chacune et 2 protections à la plus faible.",
            lambda s: [light(1, "all"), ward(2, "faint")],
        ),
        Gift(
            "Sur la cloche frappée au tour précédent, rend jusqu’à 2 feux perdus.",
            lambda s: [light(min(2, s.loss))],
            lambda s: s.loss > 0 and s.target == s.last,
        ),
        Gift("Lassitude · Protège de 2 et rend 2 souffles.", lambda s: [ward(2, "hit"), breath(2)]),
        Gift(
            "Au repos, la plus faible gagne 1 feu et 1 protection.",
            lambda s: [light(1, "faint"), ward(1, "faint")],
            lambda s: s.rest,
        ),
    ),
    "LAB": school(
        "Porte errante",
        "#ffcb75",
        Gift(
            "Ancre 3 feux et 1 protection sur la cible. La prochaine onde perd 1 choc.",
            lambda s: [light(3), ward(1), ward(1, "next")],
        ),
        Gift(
            "Ouvre 2 feux sur la cible, 2 sur la prochaine menace et 1 sur sa voisine la plus faible.",
            lambda s: [light(2), light(2, "next"), light(1, "beside")],
        ),
        Gift(
            "La première entrée sur chaque cloche lui donne 1 feu.",
            lambda s: [light(1)],
            lambda s: s.fresh,
        ),
        Gift(
            "Porte errante · Protège de 2 et donne 1 feu à la cloche de gauche au cycle.",
            lambda s: [ward(2, "hit"), light(1, "west")],
        ),
        Gift(
            "Après deux cibles différentes, visiter la troisième éclaire les trois de 1.",
            lambda s: [light(1, "all")],
            lambda s: s.triangle,
        ),
    ),
    "MUT": school(
        "Dédoublement",
        "#84f3b3",
        Gift(
            "La cible gagne 2 feux et copie l’écart avec la plus pleine, jusqu’à 3 de plus.",
            lambda s: [light(2 + min(3, s.peak - s.level))],
        ),
        Gift(
            "Donne 3 feux et une carapace de 2, ou 3 sur une cible sans protection.",
            lambda s: [light(3), ward(2 if s.cover else 3)],
        ),
        Gift(
            "Si la cible partage son niveau avec une autre, les deux voisines gagnent 1 feu.",
            lambda s: [light(1, "others")],
            lambda s: s.pair,
        ),
        Gift(
            "Dédoublement · Protège de 2 et donne 1 feu à la cible choisie.",
            lambda s: [ward(2, "hit"), light(1)],
        ),
        Gift(
            "En visant deux fois de suite la même cloche, son feu augmente de 1.",
            lambda s: [light(1)],
            lambda s: s.repeat,
        ),
    ),
    "BIO": school(
        "Engrenage brisé",
        "#f2ae83",
        Gift(
            "Rend 3 feux à la cible. Ajoute 2 protections à la cloche sous le choc.",
            lambda s: [light(3), ward(2, "hit")],
        ),
        Gift(
            "Recharge la cible de 3 feux et rend 1 souffle. Protège la plus faible de 1.",
            lambda s: [light(3), breath(1), ward(1, "faint")],
        ),
        Gift(
            "En visant la plus faible, pose 1 protection et récupère 1 souffle.",
            lambda s: [ward(1), breath(1)],
            lambda s: s.target == s.faint,
        ),
        Gift(
            "Engrenage brisé · Protège de 2 et renforce la plus faible de 1 protection.",
            lambda s: [ward(2, "hit"), ward(1, "faint")],
        ),
        Gift(
            "Après un don actif, la cible suivante reçoit 1 feu et 1 protection.",
            lambda s: [light(1), ward(1)],
            lambda s: s.after_cast,
        ),
    ),
    "FON": school(
        "Pluie d’ambre",
        "#da98ff",
        Gift(
            "Dépose 1 feu sur chaque cloche et 2 de plus sur celle qui va être frappée.",
            lambda s: [light(1, "all"), light(2, "hit")],
        ),
        Gift(
            "Relie les voisines de la cible. Chacune gagne 2 feux et la cible 1 protection.",
            lambda s: [light(2, "others"), ward(1)],
        ),
        Gift(
            "En protégeant une cloche, la plus faible de ses voisines gagne 2 feux.",
            lambda s: [light(2, "other")],
            lambda s: s.rest,
        ),
        Gift(
            "Pluie d’ambre · Protège de 2 et offre 1 feu à la plus faible.",
            lambda s: [ward(2, "hit"), light(1, "faint")],
        ),
        Gift(
            "Si les trois cloches ont déjà servi, changer de cible donne 1 feu à la précédente.",
            lambda s: [light(1, "previous")],
            lambda s: s.complete and s.changed,
        ),
    ),
    "VEG": school(
        "Soleil blanc",
        "#bde477",
        Gift(
            "Enracine 3 feux et 2 protections sur la cloche choisie.", lambda s: [light(3), ward(2)]
        ),
        Gift(
            "Donne 3 feux à la cible et 1 de plus par autre cloche portant au moins 3 feux.",
            lambda s: [light(3 + s.warm)],
        ),
        Gift(
            "En visant une cloche à 4 feux ou plus, nourrit ses deux voisines de 1.",
            lambda s: [light(1, "others")],
            lambda s: s.level >= 4,
        ),
        Gift(
            "Soleil blanc · Protège de 2 et de 1 de plus si la cloche a 3 feux.",
            lambda s: [ward(2 + int(s.danger_level >= 3), "hit")],
        ),
        Gift(
            "Quand deux ondes frappent la même cloche de suite, elle gagne 2 feux.",
            lambda s: [light(2, "hit")],
            lambda s: s.turn > 0 and s.hit == s.last,
        ),
    ),
    "AQU": school(
        "Sel des marées",
        "#58e5ed",
        Gift(
            "Ravive la cible de 3 feux, reprend 1 souffle et pose 1 protection sur la cible.",
            lambda s: [light(3), breath(1), ward(1)],
        ),
        Gift(
            "Filtre 2 chocs sur la cloche menacée, y ajoute 1 feu et en donne 2 à la cible.",
            lambda s: [ward(2, "hit"), light(1, "hit"), light(2)],
        ),
        Gift(
            "Quand l’onde change de cloche, celle qu’elle quitte gagne 1 feu.",
            lambda s: [light(1, "last")],
            lambda s: s.turn > 0 and s.last != s.hit,
        ),
        Gift(
            "Sel des marées · Protège de 2 et donne 1 feu à la dernière cloche frappée.",
            lambda s: [ward(2, "hit"), light(1, "last")],
        ),
        Gift(
            "Si le niveau le plus bas ne dépasse pas 1, cette cloche gagne 1 feu.",
            lambda s: [light(1, "faint")],
            lambda s: s.floor <= 1,
        ),
    ),
    "INS": school(
        "Éclats de nacre",
        "#fad468",
        Gift(
            "Donne 4 feux à la cible, ou 5 si elle est protégée.",
            lambda s: [light(5 if s.cover else 4)],
        ),
        Gift(
            "Donne 2 feux à la cible, 1 aux deux autres et rappelle 1 souffle.",
            lambda s: [light(2), light(1, "others"), breath(1)],
        ),
        Gift(
            "Après une perte au tour précédent, fortifie la cloche touchée de 2.",
            lambda s: [ward(2, "last")],
            lambda s: s.loss > 0,
        ),
        Gift("Éclats de nacre · Protège la cloche de 3.", lambda s: [ward(3, "hit")]),
        Gift(
            "Avant une rafale, la cloche qui va l’encaisser gagne 1 feu et 1 protection.",
            lambda s: [light(1, "next"), ward(1, "next")],
            lambda s: s.next_surge,
        ),
    ),
    "ARA": school(
        "Chute de cloche",
        "#cfb6ff",
        Gift(
            "Tisse 1 protection par cloche et apporte 2 feux à la plus faible.",
            lambda s: [ward(1, "all"), light(2, "faint")],
        ),
        Gift(
            "Fixe 3 protections sur la cloche sous le choc et donne 2 feux à la cible.",
            lambda s: [ward(3, "hit"), light(2)],
        ),
        Gift(
            "Si la cloche menacée est sans protection, une onde de force 2 ou plus perd 1 choc.",
            lambda s: [ward(1, "hit")],
            lambda s: s.force >= 2 and not s.danger_cover,
        ),
        Gift(
            "Chute de cloche · Protège de 2 et accroche 1 protection à la cloche précédente.",
            lambda s: [ward(2, "hit"), ward(1, "previous")],
        ),
        Gift(
            "Quand une cloche reçoit du feu simple, ses voisines gagnent 1 protection.",
            lambda s: [ward(1, "others")],
            lambda s: s.plain,
        ),
    ),
    "REP": school(
        "Gel mordant",
        "#93ed94",
        Gift(
            "Diffuse 1 feu partout, 1 feu de plus sur la cible et 1 protection sur la menace.",
            lambda s: [light(1, "all"), light(1), ward(1, "hit")],
        ),
        Gift(
            "La cible reçoit 3 feux. Ses voisines prennent chacune 1 protection.",
            lambda s: [light(3), ward(1, "others")],
        ),
        Gift(
            "Sur une onde ordinaire de force 2 ou plus, la cloche frappée gagne 1 feu.",
            lambda s: [light(1, "hit")],
            lambda s: not s.surge and s.force >= 2,
        ),
        Gift(
            "Gel mordant · Protège de 2 et donne 1 feu à la moins pleine des deux autres cloches.",
            lambda s: [ward(2, "hit"), light(1, "adjacent")],
        ),
        Gift(
            "Si la dernière onde a brisé une protection, rend 2 feux à sa cloche.",
            lambda s: [light(2, "last")],
            lambda s: s.broken,
        ),
    ),
    "ABY": school(
        "Fosse obscure",
        "#47d8c6",
        Gift(
            "Accorde 2 feux et 1 protection à la plus faible. La cible reçoit 2 feux.",
            lambda s: [light(2, "faint"), ward(1, "faint"), light(2)],
        ),
        Gift(
            "Illumine les trois cloches de 1. Celles à 1 feu ou moins en gagnent 2 de plus.",
            lambda s: [light(1, "all"), light(2, "dim")],
        ),
        Gift(
            "Quand la cible est la dernière cloche frappée, la prochaine menace perd 2 chocs.",
            lambda s: [ward(2, "next")],
            lambda s: s.turn > 0 and s.target == s.last,
        ),
        Gift(
            "Fosse obscure · Protège de 2 et de 1 de plus à 2 feux ou moins.",
            lambda s: [ward(2 + int(s.danger_level <= 2), "hit")],
        ),
        Gift(
            "En gardant une cloche, la plus faible reçoit 1 feu et 1 souffle revient.",
            lambda s: [light(1, "faint"), breath(1)],
            lambda s: s.rest,
        ),
    ),
    "DIM": school(
        "Couture rompue",
        "#af8aff",
        Gift(
            "Dépose 2 feux sur la cible, 2 sur la cloche à sa droite et 1 sur sa gauche.",
            lambda s: [light(2), light(2, "right"), light(1, "left")],
        ),
        Gift(
            "Fixe 3 feux à la plus faible et 2 protections sur la cible.",
            lambda s: [light(3, "faint"), ward(2)],
        ),
        Gift(
            "Si l’onde dépasse la protection de la cloche menacée et sa lumière, ajoute 2 feux.",
            lambda s: [light(2, "hit")],
            lambda s: s.force > s.danger_cover + s.danger_level,
        ),
        Gift(
            "Couture rompue · Protège de 2 et couvre les deux voisines de 1.",
            lambda s: [ward(2, "hit"), ward(1, "wings")],
        ),
        Gift(
            "À la première visite d’une cloche, sa voisine de droite gagne 1 feu.",
            lambda s: [light(1, "right")],
            lambda s: s.fresh,
        ),
    ),
    "TMP": school(
        "Arrêt du pendule",
        "#eac689",
        Gift(
            "Retient jusqu’à 3 chocs sur la cloche menacée et donne 2 feux à la suivante.",
            lambda s: [ward(3, "hit"), light(2, "next")],
        ),
        Gift(
            "Donne 2 feux à la dernière cloche frappée, 2 à la suivante et 1 à la cible.",
            lambda s: [light(2, "last"), light(2, "next"), light(1)],
        ),
        Gift(
            "Rejouer le même geste sur une autre cible rend 1 feu à l’ancienne cible.",
            lambda s: [light(1, "previous")],
            lambda s: s.same_action and s.changed,
        ),
        Gift(
            "Arrêt du pendule · Protège de 2 et donne 1 feu aux deux voisines de la cloche touchée.",
            lambda s: [ward(2, "hit"), light(1, "wings")],
        ),
        Gift(
            "Aux temps pairs, la cloche choisie gagne 1 feu et 1 souffle revient.",
            lambda s: [light(1), breath(1)],
            lambda s: s.turn % 2 == 1,
        ),
    ),
    "ONI": school(
        "Cauchemar d’encre",
        "#ffaadb",
        Gift(
            "Projette 4 feux sur la cible et 1 protection sur la cloche de droite.",
            lambda s: [light(4), ward(1, "right")],
        ),
        Gift(
            "Couvre de 2 les chocs présent et suivant. La cible prend 2 feux.",
            lambda s: [ward(2, "hit"), ward(2, "next"), light(2)],
        ),
        Gift(
            "En visant la cloche du temps suivant, gagne 1 feu et 1 souffle.",
            lambda s: [light(1), breath(1)],
            lambda s: s.target == s.next,
        ),
        Gift(
            "Cauchemar d’encre · Protège de 2 et donne 1 feu à la cloche de droite de la menace.",
            lambda s: [ward(2, "hit"), light(1, "east")],
        ),
        Gift(
            "En gardant une cloche qui n’est pas menacée, elle reçoit 2 feux.",
            lambda s: [light(2)],
            lambda s: s.rest and not s.exposed,
        ),
    ),
    "ELE": school(
        "Foudre sèche",
        "#79aaff",
        Gift(
            "Convertit la force de l’onde en feux sur la cible et en ajoute 2.",
            lambda s: [light(2 + s.force)],
        ),
        Gift(
            "Donne 3 feux à la cible et 1 aux deux autres.",
            lambda s: [light(3), light(1, "others")],
        ),
        Gift(
            "Quand le souffle est au maximum, la plus faible gagne 2 feux.",
            lambda s: [light(2, "faint")],
            lambda s: s.full,
        ),
        Gift(
            "Foudre sèche · Protège de 2, rend 1 souffle et pose 1 protection sur la cible.",
            lambda s: [ward(2, "hit"), breath(1), ward(1)],
        ),
        Gift(
            "Une rafale donne 1 feu à chacune des trois cloches.",
            lambda s: [light(1, "all")],
            lambda s: s.surge,
        ),
    ),
    "MIN": school(
        "Éboulement",
        "#94dbff",
        Gift(
            "Dépose 2 feux et 3 protections sur la cloche choisie.", lambda s: [light(2), ward(3)]
        ),
        Gift(
            "Accorde 2 feux à la cible. Ajoute 3 feux à la cloche au niveau médian.",
            lambda s: [light(2), light(3, "middle")],
        ),
        Gift(
            "Si la cible a déjà une protection, elle gagne 2 feux.",
            lambda s: [light(2)],
            lambda s: s.cover > 0,
        ),
        Gift(
            "Éboulement · Protège de 2 et ajoute 1 protection à la cloche la plus pleine.",
            lambda s: [ward(2, "hit"), ward(1, "bright")],
        ),
        Gift(
            "Une onde entièrement absorbée laisse 1 feu à sa cloche au temps suivant.",
            lambda s: [light(1, "last")],
            lambda s: s.absorbed,
        ),
    ),
    "ART": school(
        "Rouille vive",
        "#f7ba72",
        Gift(
            "Donne 3 feux à la cible et 2 à la cloche de gauche.",
            lambda s: [light(3), light(2, "left")],
        ),
        Gift(
            "Donne 2 feux à la cible. La dernière cloche frappée gagne 1 feu et 2 protections.",
            lambda s: [light(2), light(1, "last"), ward(2, "last")],
        ),
        Gift(
            "Après une garde, l’ancienne cible gagne 1 feu et la nouvelle 1 protection.",
            lambda s: [light(1, "previous"), ward(1)],
            lambda s: s.after_guard,
        ),
        Gift(
            "Rouille vive · Protège de 2 et protège la cloche suivante de 2.",
            lambda s: [ward(2, "hit"), ward(2, "next")],
        ),
        Gift(
            "Au troisième et au sixième temps, la cible gagne 2 feux.",
            lambda s: [light(2)],
            lambda s: s.turn % 3 == 2,
        ),
    ),
    "CYB": school(
        "Parasite de verre",
        "#5dffc0",
        Gift(
            "Projette 2 feux sur la cible, 2 sur la précédente et 1 sur la suivante.",
            lambda s: [light(2), light(2, "previous"), light(1, "next")],
        ),
        Gift(
            "Donne 4 feux à la plus faible et 2 protections à la prochaine menace.",
            lambda s: [light(4, "faint"), ward(2, "next")],
        ),
        Gift(
            "Quand les trois cloches ont des niveaux différents, la plus faible gagne 1 feu.",
            lambda s: [light(1, "faint")],
            lambda s: s.distinct,
        ),
        Gift(
            "Parasite de verre · Protège de 2 et illumine de 1 la cloche au niveau médian.",
            lambda s: [ward(2, "hit"), light(1, "middle")],
        ),
        Gift(
            "En dépensant le dernier souffle, reprend 1 souffle et couvre la cible de 1.",
            lambda s: [breath(1), ward(1)],
            lambda s: s.cast and s.air == 2,
        ),
    ),
}

GIFTS = {
    f"ABL-{prefix}-{index}": gift
    for prefix, (_, _, row) in SCHOOLS.items()
    for index, gift in enumerate(row, start=1)
}
