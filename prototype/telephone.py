"""Three-digit exchanges at the optional DLC10 switchboard."""

from functools import cache

from anatomy import resolve_extended
from catalog_invocation import invoke_catalog

RATES = (0, 1, 5, 25, 50, 100)
PERIOD = 3
FEE = {"MIN-001": 1}
GLYPHS = ["origin", "form", "stability"]
REWARD = 8

# Each keepsake unlocks one particular caller. These are ordinary v5
# ingredients and seeds, also reproducible at the ritual table.
KEEPSAKES = {
    "JOK-1": ("Canard en plastique", 10333),
    "JOK-2": ("Biscuit carbonisé", 20444),
    "JOK-3": ("Manuel des dérogations", 31065),
    "DLC10-A1": ("Croûte de pizza", 41335),
    "DLC10-A2": ("Vis en trop", 51316),
    "DLC10-A3": ("Café froid", 60744),
    "DLC10-A4": ("Nez de clown", 70196),
    "DLC10-A5": ("Poussière de canapé", 82269),
    "DLC10-A6": ("Télécommande", 90175),
    "DLC10-B1": ("Ticket de caisse", 101029),
    "DLC10-B2": ("Clochette de cuivre", 110406),
    "DLC10-B3": ("Chaussette solitaire", 120759),
    "DLC10-B4": ("Carton d’emballage", 131479),
    "DLC10-B5": ("Papier bulle", 140798),
    "DLC10-B6": ("Clé USB", 150713),
}
CALLERS = tuple(KEEPSAKES)
CASES = (
    (
        "Mauvais numéro",
        "Allô, le royaume des vivants ? Je dois rendre un battement de cœur.",
        "Rappelez à l’envers. Lisez les trois chiffres de droite à gauche.",
        "Le cœur bat de nouveau. On vous l’a laissé en consigne.",
    ),
    (
        "Formulaire B‑12",
        "Mon formulaire de plainte s’est plaint de moi. Il exige un autre formulaire.",
        "Lisez les cases dans l’ordre des tampons I, II, III.",
        "La plainte a été classée dans les éloges.",
    ),
    (
        "Mini-portail",
        "Mon pouce est de l’autre côté du monde. Il agite un petit drapeau.",
        "Pour chaque chiffre, composez celui d’en face, cinq positions plus loin sur le cadran.",
        "Votre correspondant a récupéré son pouce et un dé à coudre.",
    ),
    (
        "Congés infernaux",
        "Mes vacances commencent avant ma naissance. Le train a déjà deux jours d’avance.",
        "Avancez chaque chiffre de deux crans. Après le 9, reprenez au 0.",
        "Départ confirmé. Les bagages prendront le train suivant.",
    ),
    (
        "Voix inversées",
        "J’ai éternué. Les trois voix du chœur ont changé de propriétaire.",
        "Composez les chiffres du son le plus grave au plus aigu. Les étiquettes donnent la hauteur.",
        "Les voix sont revenues. Le ténor miaule encore un peu.",
    ),
    (
        "Gravité ridicule",
        "Le plafond vient de tomber vers le haut. J’y ai laissé mes chaussons.",
        "La gravité s’inverse. Lisez d’abord le chiffre le plus haut, puis les deux plus bas par ordre de hauteur.",
        "Le plafond est rentré. Les chaussons refusent de descendre.",
    ),
    (
        "Réunion sans fin",
        "Nous siégeons depuis trois siècles pour décider de l’heure de la pause.",
        "Commencez par la présidence, puis avancez d’une chaise vers la droite. Après la dernière, reprenez à gauche.",
        "La pause est votée. Elle durera trois siècles.",
    ),
    (
        "Grève des touches",
        "Deux chiffres ont quitté leur poste. Ils réclament le droit à la virgule.",
        "De gauche à droite, sautez les deux postes en grève.",
        "Accord signé. Chaque touche aura son quart d’heure de silence.",
    ),
    (
        "Faux seigneur",
        "Un coussin vient de déclarer la fin du monde. Il a trois boucliers.",
        "Pour chaque bouclier, composez le complément à neuf. Un bouclier à 6 demande un 3.",
        "Le coussin capitule. Il demande une taie à sa taille.",
    ),
    (
        "Objet divin",
        "La cuillère sacrée dédouble tout ce qu’elle touche. Y compris cette phrase.",
        "Doublez chaque chiffre. Pour un résultat à deux chiffres, ne gardez que les unités.",
        "La cuillère est sous scellés. Les deux tiroirs aussi.",
    ),
)


def require(ok, message="Invalid exchange"):
    if not ok:
        raise ValueError(message)


def number(n, lower=0, upper=10**9):
    return type(n) is int and lower <= n <= upper


@cache
def guest(family):
    return invoke_catalog(family, GLYPHS, FEE, KEEPSAKES[family][1], ("CORE", "DLC10"))


@cache
def rules():
    return dict(
        period=PERIOD,
        rates=RATES,
        default=5,
        bonus=REWARD,
        fee=FEE,
        cases=[dict(title=t, quote=q, clue=c, answer=a) for t, q, c, a in CASES],
        guests={
            family: dict(
                item=item,
                seed=str(seed),
                genome=str(guest(family).seed),
                anatomy=resolve_extended(guest(family)),
            )
            for family, (item, seed) in KEEPSAKES.items()
        },
    )


def order(case, family, when):
    """Return a short printed strip and its unique routing number.

    Vary the strip per incoming call. For a rehearsal the same caller and
    case always use the same strip. Leading zeroes are significant.
    """
    k = (1 + CALLERS.index(family)) * 761 + case * 221 + (when // PERIOD) * 991
    pool = list(range(10))
    row = []
    for _ in range(5 if case == 7 else 3):
        k = (k * 48271) % 2147483647
        row.append(pool.pop(k % len(pool)))
    key = [(1, 2, 0), (2, 0, 1), (2, 1, 0), (0, 2, 1)][k % 4]
    labels = [""] * len(row)
    if case == 0:
        code = row[::-1]
    elif case in (1, 4, 5):
        ranks = {
            1: ("I", "II", "III"),
            4: ("Grave", "Médium", "Aigu"),
            5: ("9 m", "5 m", "1 m"),
        }[case]
        labels = [ranks[i] for i in key]
        code = [row[key.index(i)] for i in range(3)]
    elif case == 2:
        code = [(d + 5) % 10 for d in row]
    elif case == 3:
        code = [(d + 2) % 10 for d in row]
    elif case == 6:
        start = 1 + k % 2
        labels[start] = "Présidence"
        code = row[start:] + row[:start]
    elif case == 7:
        labels[k % 2] = labels[2 + k % 3] = "Grève"
        code = [d for d, tag in zip(row, labels) if not tag]
    elif case == 8:
        code = [9 - d for d in row]
    else:
        code = [2 * d % 10 for d in row]
    return [dict(digit=d, label=tag) for d, tag in zip(row, labels)], "".join(map(str, code))


def fresh():
    return dict(rate=5, slots=0, calls=0, stamps=[], awards={}, invited={}, revision=0, line=None)


def available(world):
    if "DLC10" not in world.active_packs:
        return ()
    visible = world.visible_families
    return tuple(f for f in CALLERS if f in visible)


def line(family, case, when, demo):
    return dict(family=family, case=case, when=when, demo=demo, up=False, digits="", errors=0)


def episode(calls):
    # All ten faults per ten callers, offset by one after each pair of
    # rounds. With all guests visible, each pair occurs once per 150 calls.
    n = calls - 1
    return (3 * n + n // 30) % 10


def pulse(world):
    if world.cycles % PERIOD or "DLC10" not in world.enabled_packs:
        return
    roster = available(world)
    if not roster:
        return
    if world.exchange is None:
        world.exchange = fresh()
    db = world.exchange
    if db["line"] is not None:
        return
    # Coprime step traverses every centile once per hundred eligible slots
    # on the three-hour grid. Changing the rate never rewinds the sequence.
    rank = (37 * db["slots"]) % 100
    db["slots"] += 1
    if rank >= db["rate"]:
        return
    i = db["calls"]
    family = (
        roster[(i * 7) % len(roster)] if len(roster) == len(CALLERS) else roster[i % len(roster)]
    )
    db["calls"] += 1
    db["revision"] += 1
    db["line"] = line(family, episode(db["calls"]), world.cycles, False)
    world._record("ring", "Standard des curiosités · Un correspondant attend.", archetype=family)


def suspended(db, roster):
    call = db["line"]
    return bool(call and (call["family"] not in roster or (not call["demo"] and not db["rate"])))


def view(world):
    roster = available(world)
    if not roster:
        return None
    db = world.exchange or fresh()
    info = {key: db[key] for key in ("rate", "slots", "calls", "revision")}
    info.update(
        trophies=sorted(episode(n) for n in db["stamps"]),
        keepsakes={f: db["invited"].get(f) for f in db["awards"] if f in roster},
        held=suspended(db, roster),
        line=None,
    )
    if db["line"] and not info["held"]:
        call = db["line"].copy()
        call["slip"] = order(call["case"], call["family"], call["when"])[0]
        info["line"] = call
    return info


def relay(world, revision):
    db = world.exchange or fresh()
    roster = available(world)
    require(roster, "Silent exchange")
    require(number(revision) and db["revision"] == revision, "Stale exchange")
    return db, roster


def turn(world, revision, move, value=None, family=None):
    db, roster = relay(world, revision)
    call = db["line"]
    result = {}
    if move == "rate":
        require(type(value) is int and value in RATES)
        db["rate"] = value
    elif move == "demo":
        require(not call and family in roster and number(value, 0, len(CASES) - 1))
        db["line"] = line(family, value, 0, True)
    elif move == "hang":
        require(call)
        db["line"] = None
    else:
        require(call and not suspended(db, roster), "Silent exchange")
        digits = call["digits"]
        if move == "lift":
            require(not call["up"])
            call["up"] = True
        elif move == "dial":
            require(call["up"] and len(digits) < 3 and number(value, 0, 9))
            call["digits"] += str(value)
        elif move == "erase":
            require(call["up"] and digits)
            call["digits"] = digits[:-1]
        elif move == "send":
            require(call["up"] and len(digits) == 3)
            case = call["case"]
            caller = call["family"]
            _, target = order(case, caller, call["when"])
            if digits != target:
                call["errors"] += 1
                call["digits"] = ""
                result = dict(connected=False, matches=sum(a == b for a, b in zip(target, digits)))
            else:
                first = not call["demo"] and case not in {episode(n) for n in db["stamps"]}
                token = not call["demo"] and caller not in db["awards"]
                if first:
                    db["stamps"].append(db["calls"])
                    world.credits += REWARD
                if token:
                    db["awards"][caller] = db["calls"]
                if not call["demo"]:
                    world._record(
                        "connect", f"Standard · {CASES[case][0]} résolu.", archetype=caller
                    )
                db["line"] = None
                result = dict(connected=True, bonus=REWARD if first else 0, token=token)
        else:
            raise ValueError("Invalid exchange")
    db["revision"] += 1
    world.exchange = db
    return result


def invite(world, revision, family):
    db, roster = relay(world, revision)
    require(family in roster and family in db["awards"] and family not in db["invited"])
    uid = world.summon(GLYPHS, FEE, KEEPSAKES[family][1], experimental=True, archetype=family)
    world.entities[uid].trust += 10
    world.entities[uid].memory.append("correspondent")
    db["invited"][family] = uid
    db["revision"] += 1
    world._record(
        "guest", "Standard · Un correspondant franchit la ligne.", archetype=family, entity=uid
    )
    return uid


def validate(world):
    db = world.exchange
    if db is None:
        return
    require(type(db) is dict and db.keys() == fresh().keys())
    require(number(world.cycles) and number(db["slots"], 0, world.cycles // PERIOD))
    require(number(db["calls"], 0, db["slots"]) and number(db["revision"], db["calls"]))
    require(type(db["rate"]) is int and db["rate"] in RATES)
    call = db["line"]
    served = db["calls"]
    if call is not None:
        require(type(call) is dict and call.keys() == line("", 0, 0, False).keys())
        require(type(call["up"]) is bool and type(call["demo"]) is bool)
        require(number(call["case"], 0, len(CASES) - 1) and call["family"] in CALLERS)
        require(number(call["when"], 0, world.cycles))
        require(number(call["errors"], 0, db["revision"] // 4))
        digits = call["digits"]
        require(type(digits) is str and len(digits) <= 3 and all(c in "0123456789" for c in digits))
        require(call["up"] or not (digits or call["errors"]))
        if call["demo"]:
            require(call["when"] == 0)
        else:
            require(served and call["case"] == episode(served))
            require(call["when"] % PERIOD == 0 and call["when"] >= db["slots"] * PERIOD)
            served -= 1
        require(
            db["revision"]
            >= db["calls"] + call["demo"] + call["up"] + 4 * call["errors"] + len(digits)
        )
    stamps, awards, invited = db["stamps"], db["awards"], db["invited"]
    require(
        type(stamps) is list
        and len(stamps) <= len(CASES)
        and all(number(n, 1, served) for n in stamps)
    )
    require(sorted(stamps) == stamps and len({episode(n) for n in stamps}) == len(stamps))
    require(type(awards) is dict and awards.keys() <= KEEPSAKES.keys())
    require(all(number(n, 1, served) for n in awards.values()))
    require(len(set(awards.values())) == len(awards))
    require(bool(stamps) == bool(awards))
    if stamps:
        require(min(awards.values()) == stamps[0])
        require(
            all(any(episode(n) == episode(m) and m <= n for m in stamps) for n in awards.values())
        )
    require(type(invited) is dict and invited.keys() <= awards.keys())
    for family, uid in invited.items():
        require(type(uid) is str and uid in world.entities)
        require(world.entities[uid].genome == guest(family))
