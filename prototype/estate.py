"""Time, enchanted planters, relics and habitat equipment for the fictional estate."""
from math import cos, tau


CROPS = {
    "moon": {
        "name": "Lys de lune", "cost": 0, "ingredient": "MIN-001", "quantity": 2,
        "points": 8, "bonus": "night",
        "description": "Ses pétales captent la lumière des lunes. Croissance doublée de 18 h à 6 h.",
    },
    "ember": {
        "name": "Rose de braise", "cost": 3, "ingredient": "POU-004", "quantity": 3,
        "points": 10, "bonus": "day",
        "description": "Une étincelle dort entre ses épines. Croissance doublée de 6 h à 18 h.",
    },
    "star": {
        "name": "Aster céleste", "cost": 5, "ingredient": "MIN-002", "quantity": 2,
        "points": 12, "bonus": "twilight",
        "description": "Ses cristaux vibrent à la lisière des mondes. Croissance doublée de 5 h à 8 h et de 17 h à 20 h.",
    },
}

DEVICES = {
    "feeder": {
        "name": "Distributeur", "cost": 55,
        "description": "Sert une ration quand la satiété descend sous 35 %.",
    },
    "cleaner": {
        "name": "Purificateur", "cost": 65,
        "description": "Nettoie la cellule dès 35 % de contamination.",
    },
    "backup": {
        "name": "Relais de secours", "cost": 95,
        "description": "Rétablit le courant au deuxième cycle de panne, avant une évasion.",
    },
}

RELICS = {
    "hourglass": {
        "name": "Sablier des Veilles", "cost": 25,
        "ingredients": {"MIN-001": 2, "POU-004": 1},
        "description": "Les fleurs semées avec le sablier gagnent 1 point de croissance de plus par heure, même après son retrait.",
    },
    "ring": {
        "name": "Anneau des Failles", "cost": 40,
        "ingredients": {"MIN-002": 2, "POU-001": 1},
        "description": "La prime de retour avec les trois éclats passe de 60 à 90 crédits.",
    },
    "mirror": {
        "name": "Miroir de givre", "cost": 30,
        "ingredients": {"MIN-001": 1, "POU-017": 1},
        "description": "Chaque soin manuel rapporte 5 points de confiance au lieu de 2, jusqu’à 100.",
    },
}

PLOTS = 3
LOG_LIMIT = 64
START_HOUR = 18


def clock(cycle):
    day, hour = divmod(START_HOUR + cycle, 24)
    daylight = round((1 - cos(tau * hour / 24)) / 2, 6)
    return {"day": day + 1, "hour": hour, "daylight": daylight}


def _gain(kind, cycle, boosted):
    # Each cycle represents the hour that begins at this instant.
    hour = (START_HOUR + cycle) % 24
    bonus = CROPS[kind]["bonus"]
    if bonus == "twilight":
        favored = 5 <= hour < 8 or 17 <= hour < 20
    else:
        favored = (6 <= hour < 18) == (bonus == "day")
    return 1 + int(favored) + int(boosted)


def enchant(kind, cycle, *, boosted=False):
    """Lock in the hourglass effect at sowing, independent of later equipment."""
    end = cycle
    charge = 0
    while charge < CROPS[kind]["points"]:
        charge += _gain(kind, end, boosted)
        end += 1
    plot = {"kind": kind, "planted": cycle, "ready_at": end}
    if boosted:
        plot["boosted"] = True
    return plot


def plot_status(plot, cycle):
    """Expose progress without saving mutable UI percentages or a second clock."""
    if plot is None:
        return None
    kind, start = plot["kind"], plot["planted"]
    boosted = plot.get("boosted", False)
    remaining = max(0, plot["ready_at"] - cycle)
    growth = 1.0
    if remaining:
        # A growing plot spans at most twelve hours, even on a very old save.
        charge = sum(_gain(kind, tick, boosted) for tick in range(start, cycle))
        growth = charge / CROPS[kind]["points"]
    status = {"kind": kind, "planted": start, "remaining": remaining,
              "growth": growth, "ready": remaining == 0}
    if boosted:
        status["boosted"] = True
    return status
