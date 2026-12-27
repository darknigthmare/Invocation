"""A four-stroke mill uses the same infernal ash recipe as the quick workbench."""
from alchemy import RECIPES

RECIPE = "infernal_ash"
SOURCE = "ANA-001"
PRODUCT = "POU-004"
STROKE = 100
END = 4 * STROKE
MAX_BATCH = 3


def empty():
    return {"version": 0, "tray": 0, "travel": 0, "loaded": 0, "returned": 0, "milled": 0}


def validate(state):
    if state is None:
        return
    if (type(state) is not dict or state.keys() != empty().keys()
            or any(type(n) is not int or not 0 <= n <= 10**9 for n in state.values())
            or state["tray"] > MAX_BATCH or state["travel"] > END or not state["tray"] and state["travel"]
            or state["loaded"] != state["tray"] + state["returned"] + state["milled"]
            or state["version"] < (state["loaded"] + MAX_BATCH - 1) // MAX_BATCH):
        raise ValueError("Invalid mill record")


def turn(world, move, version, amount=None):
    """Debit at loading, credit only on ejection. Each acknowledged gesture has a revision."""
    state = (world.mortar or empty()).copy()
    if type(version) is not int or version != state["version"]:
        raise ValueError("Stale mill")
    tray = state["tray"]
    progress = state["travel"]
    stock = world.inventory.copy()
    result = None
    if move == "load":
        if tray or type(amount) is not int or not 1 <= amount <= MAX_BATCH:
            raise ValueError("Invalid mill load")
        if stock.get(SOURCE, 0) < amount:
            raise ValueError("Insufficient ingredients")
        state["loaded"] += amount
        state["tray"] = amount
        stock[SOURCE] -= amount
    elif not tray:
        raise ValueError("Empty mill")
    elif move == "press":
        if (type(amount) is not int or progress == END
                or not 0 < amount <= STROKE - progress % STROKE):
            raise ValueError("Invalid mill stroke")
        state["travel"] += amount
        result = state["travel"]
    elif move in ("return", "collect") and amount is None:
        if move == "collect":
            if progress != END:
                raise ValueError("Incomplete mill")
            state["milled"] += tray
            key = PRODUCT
        else:
            state["returned"] += tray
            key = SOURCE
        state.update(tray=0, travel=0)
        stock[key] = stock.get(key, 0) + tray
        result = {key: tray}
    else:
        raise ValueError("Invalid mill stroke")
    state["version"] += 1
    validate(state)
    world.inventory, world.mortar = stock, state
    if move == "collect":
        recipe = RECIPES[RECIPE]
        world.events.append({"type": "alchemy", "recipe": RECIPE, "batches": tray,
                             "inputs": {k: v * tray for k, v in recipe["inputs"].items()},
                             "outputs": result})
        world._record("mill", f"Mortier · Cendre infernale recueillie × {tray}.", count=tray)
    return result
