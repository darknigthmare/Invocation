"""Time, deliveries, enchanted planters and equipment for the fictional estate."""
import csv
from functools import cache
from math import cos, tau
from pathlib import Path

from economy import market_catalog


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
        "thresholds": [25, 35, 50], "defaultThreshold": 35,
        "description": "Sert une ration quand la satiété descend sous 35 %.",
    },
    "cleaner": {
        "name": "Purificateur", "cost": 65,
        "thresholds": [20, 35, 50], "defaultThreshold": 35,
        "description": "Nettoie la cellule dès 35 % de contamination.",
    },
    "backup": {
        "name": "Relais de secours", "cost": 95,
        "thresholds": [1, 2], "defaultThreshold": 2,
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

EGGS = {
    "INF-3": {"ingredients": {"MIN-001": 1, "POU-004": 1}, "light": 3, "dark": 3},
    "INF-4": {"ingredients": {"MIN-001": 2, "ANA-001": 1}, "light": 4, "dark": 2},
    "SPE-1": {"ingredients": {"MIN-002": 1, "LIQ-002": 1}, "light": 2, "dark": 4},
}

CRYPT = {
    "ingredients": {"MIN-001": 1, "LIQ-002": 1},
    "symbols": ["Lune", "Soleil", "Étoile", "Œil", "Flamme", "Onde"],
}

DELIVERY = {"capacity": 3, "maxQuantity": 10}

BREACH = {"delay": 3, "contamination": 20, "symbols": CRYPT["symbols"]}

PLOTS = 3
LOG_LIMIT = 64
START_HOUR = 18


def validate_threshold(device, value):
    if device not in DEVICES or type(value) is not int or value not in DEVICES[device]["thresholds"]:
        raise ValueError("Invalid device threshold")


def market_offers():
    """Keep immediate purchase prices and add the delayed price and transit time."""
    offers = market_catalog()
    for row in offers.values():
        # Round 75% up to the next whole credit per item, before multiplying.
        row["orderPrice"] = (row["price"] * 3 + 3) // 4
        row["delay"] = 2 + 2 * row["tier"]
    return offers


@cache
def ingredient_names():
    """Human-readable labels for the estate register, shared across orders."""
    path = Path(__file__).resolve().parents[1] / "data/ingredients/index.csv"
    with path.open(encoding="utf-8", newline="") as stream:
        return {row["id"]: row["name"] for row in csv.DictReader(stream)}


def order_status(order, cycle):
    remaining = max(0, order["arrival"] - cycle)
    return {**order, "remaining": remaining, "ready": remaining == 0}


def _three_marks(seed, available):
    target = []
    for _ in range(3):
        seed, position = divmod(seed, len(available))
        target.append(available.pop(position))
    return target


def seal_target(seed):
    """Choose three distinct symbols from the genome, excluding the starting mark."""
    return _three_marks(seed, list(range(1, len(CRYPT["symbols"]))))


def breach_target(habitat, started):
    """The pattern belongs to the room and hour, independent of residents and packs."""
    seed = started + sum(i * ord(ch) for i, ch in enumerate(habitat, 1))
    return _three_marks(seed, list(range(len(BREACH["symbols"]))))


def breach_status(breach, cycle):
    """An early isolation permanently disarms the clock, even after reloading."""
    isolated = breach["isolated"]
    deadline = breach["deadline"]
    aggravated = (cycle if isolated is None else isolated) >= deadline
    phase = "isolated" if isolated is not None else "open" if aggravated else "warning"
    return {
        "started": breach["started"], "deadline": deadline, "phase": phase,
        "remaining": deadline - cycle if phase == "warning" else 0,
        "target": breach["target"], "progress": breach["progress"], "aggravated": aggravated,
    }


def clock(cycle):
    day, hour = divmod(START_HOUR + cycle, 24)
    daylight = round((1 - cos(tau * hour / 24)) / 2, 6)
    return {"day": day + 1, "hour": hour, "daylight": daylight}


def egg_schedule(archetype, started):
    """Keep the end cycles of the six hours that charge the astral egg."""
    recipe = EGGS[archetype]
    schedule = {"light": [], "dark": []}
    for cycle in range(started, started + 24):
        phase = "light" if 6 <= (START_HOUR + cycle) % 24 < 18 else "dark"
        if len(schedule[phase]) < recipe[phase]:
            schedule[phase].append(cycle + 1)
    return schedule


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
