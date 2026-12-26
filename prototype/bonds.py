"""Individual conversations. A save holds the choices, never generated UI text."""
from functools import lru_cache

from packs import available

CHARMS = ("moon", "feather", "sun")
CLUES = {
    "curious": {
        "moon": "Que fait la lune quand je dors ? Approche-la, je voudrais me reposer.",
        "feather": "La plume a bougé ! Fais-la danser encore, je veux jouer.",
        "sun": "Ce soleil tient dans ta main ? J’aimerais sentir sa chaleur pour me rassurer.",
    },
    "solitary": {
        "moon": "Le silence me manque. Laisse-moi la lune pour que je puisse dormir.",
        "feather": "On pourrait jouer sans faire de bruit. Fais glisser la plume vers moi.",
        "sun": "Reste un instant. La chaleur du soleil me réconforterait.",
    },
    "territorial": {
        "moon": "À toi de monter la garde. Sous la lune, je pourrai enfin me reposer.",
        "feather": "Je parie que je peux attraper la plume avant toi. On joue ?",
        "sun": "J’ai entendu des pas derrière la porte. Montre-moi le soleil pour me rassurer.",
    },
    "docile": {
        "moon": "Ta voix me berce. Accroche la lune près de moi, j’ai besoin de repos.",
        "feather": "Reste jouer avec moi. Tu veux bien faire voler la plume ?",
        "sun": "J’ai froid depuis ton départ. Un rayon de soleil me ferait du bien.",
    },
}
ACCEPTED = {
    "moon": "La lumière baisse. Je peux fermer les yeux.",
    "feather": "Encore un tour ! Cette fois, la plume est à moi.",
    "sun": "Tout s’apaise quand tu es là. Merci.",
}
DECLINED = {
    "moon": "Je ne veux pas dormir. Écoute encore.",
    "feather": "Range la plume, je n’ai pas envie de jouer.",
    "sun": "Le soleil m’éblouit. Essaie un autre signe.",
}


@lru_cache(maxsize=32)
def active_families(packs):
    return frozenset(row["id"] for row in available(packs))


def new_bond():
    return {"played": [], "miss": None, "recalls": 0}


def bonded(record):
    return record["recalls"] > 0 or len(record["played"]) == len(CHARMS)


def step(record):
    # The counter never rewinds on a recall. Delayed clicks from an earlier
    # series cannot grant a second care bonus in the new one.
    return len(CHARMS) * record["recalls"] + len(record["played"])


def request(entity, record):
    if record["miss"] is not None:
        return record["miss"]["wanted"]
    needs = {
        "moon": 100 - entity.energy,
        "feather": 100 - entity.stimulation,
        "sun": entity.stress + max(0, 50 - entity.trust),
    }
    preference = {
        "curious": "feather", "solitary": "moon", "docile": "sun",
        "territorial": "sun" if entity.genome.seed % 2 else "feather",
    }
    needs[preference[entity.personality]] += 36
    unused = (charm for charm in CHARMS if charm not in record["played"])
    return max(unused, key=needs.get, default=None)


def bond_status(entity, record, *, visible, available):
    played = record["played"]
    ready = len(played) == len(CHARMS)
    wanted = request(entity, record) if visible and available and not ready else None
    last = accepted = None
    reaction = ""
    if visible:
        if record["miss"] is not None:
            last, accepted = record["miss"]["offered"], False
            reaction = DECLINED[last]
        elif played:
            last, accepted = played[-1], True
            reaction = ACCEPTED[last]
            if ready:
                reaction += " Si je m’égare, appelle-moi. Je retrouverai le cercle."
        elif record["recalls"]:
            reaction = "J’ai reconnu ta voix. Me voici de retour au cercle."
    return {
        "step": step(record), "progress": len(played), "recalls": record["recalls"],
        "bonded": bonded(record), "ready": ready, "request": wanted,
        "clue": CLUES[entity.personality][wanted] if wanted else "",
        "reaction": reaction, "last": last, "accepted": accepted,
    }


def respond(entity, record, charm, cycle):
    wanted = request(entity, record)
    if wanted is None:
        raise ValueError("Bond already charged")
    if charm != wanted:
        # Keep the same question through a wait, power outage or save/load.
        record["miss"] = {"offered": charm, "wanted": wanted}
        return "wrong"
    record["miss"] = None
    record["played"].append(charm)
    if charm == "moon":
        entity.energy = min(100, entity.energy + 20)
        memory, behavior = "slept", "sleeping"
    elif charm == "feather":
        entity.stimulation = min(100, entity.stimulation + 25)
        memory, behavior = "played", "playing"
    else:
        entity.stress = max(0, entity.stress - 15)
        memory, behavior = "care_received", "friendly"
    entity.trust = min(100, entity.trust + 3)
    entity.memory = (entity.memory + [memory])[-32:]
    entity.behavior = behavior
    entity.activity_until = cycle + 2
    return "bonded" if len(record["played"]) == len(CHARMS) else "correct"


def valid_record(record, entity, cycles):
    if type(record) is not dict or record.keys() != new_bond().keys():
        return False
    played, miss, recalls = record["played"], record["miss"], record["recalls"]
    if type(recalls) is not int or not 0 <= recalls <= cycles // 3:
        return False
    if type(played) is not list or len(played) > len(CHARMS) or any(c not in CHARMS for c in played):
        return False
    if len(played) != len(set(played)):
        return False
    if entity.habitat is None and not entity.escaped:
        # A specimen at the circle can only have a spent recall.
        return recalls > 0 and not played and miss is None
    if miss is None:
        return bool(played or recalls)
    return (type(miss) is dict and miss.keys() == {"offered", "wanted"}
            and miss["wanted"] in CHARMS and miss["offered"] in CHARMS
            and miss["wanted"] not in played and miss["offered"] != miss["wanted"])
