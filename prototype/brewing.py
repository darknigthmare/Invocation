"""Shared vial accounting and birth validation for special rituals."""
import re

from anatomy import MODULES
import astral
import retort
import tide
import dream


def handle_flask(world, move, liquid=None, ml=None):
    """Keep one physical 100 ml bottle separate from the shared ritual stock."""
    flask = world.flask
    if move == "take":
        if flask is not None or liquid not in tide.TIDE["liquids"] or not world.inventory.get(liquid, 0):
            raise ValueError("Unavailable flask")
        world.inventory[liquid] -= 1
        world.flask = {"liquid": liquid, "poured": 0, "left": 100, "lost": 0, "dropped": False}
        return
    if not flask:
        raise ValueError("Unavailable flask")
    if move == "pick" and flask["dropped"]:
        flask["dropped"] = False
        return
    if flask["dropped"]:
        raise ValueError("Pick up flask")
    if move == "pour" and type(ml) is int and 0 < ml <= flask["left"]:
        flask["left"] -= ml
        flask["poured"] += ml
        return
    if move == "drop" and flask["left"]:
        lost = min(3, flask["left"])
        flask["left"] -= lost
        flask["lost"] += lost
        flask["dropped"] = True
        world._record("spill", f"Verrière · Fiole renversée. {lost} ml perdus.", liquid=flask["liquid"], ml=lost)
        return
    if move == "return":
        liquid = flask["liquid"]
        # Recombine both clean volumes. Only a spill is irreversible. The
        # ritual debits the measured dose later, on a successful birth.
        amount = world.vials[liquid] + flask["left"] + flask["poured"]
        sealed, world.vials[liquid] = divmod(amount, 100)
        world.inventory[liquid] = world.inventory.get(liquid, 0) + sealed
        if flask["lost"]:
            world.spills[liquid] = world.spills.get(liquid, 0) + flask["lost"]
        world.flask = None
        return flask.copy()
    raise ValueError("Invalid pour")


def check_flask(world):
    flask = world.flask
    if flask is not None:
        if (type(flask) is not dict or flask.keys() != {"liquid", "left", "poured", "lost", "dropped"}
                or flask["liquid"] not in tide.TIDE["liquids"] or type(flask["dropped"]) is not bool
                or any(type(flask[k]) is not int or flask[k] < 0 for k in ("left", "poured", "lost"))
                or flask["left"] + flask["poured"] + flask["lost"] != 100
                or (flask["dropped"] and not flask["lost"]) or (flask["left"] and flask["lost"] % 3)):
            raise ValueError("Invalid flask")
    if (type(world.spills) is not dict or any(key not in tide.TIDE["liquids"]
            or type(ml) is not int or not 0 < ml <= 10**9 for key, ml in world.spills.items())):
        raise ValueError("Invalid spills")


def consume(world, catalyst, amounts):
    """Use the remnants first, then at most one sealed vial per liquid."""
    if world.inventory.get(catalyst, 0) < 1:
        if catalyst == tide.TIDE["catalyst"]:
            raise ValueError("Missing tide catalyst")
        raise ValueError("Missing astral crystal")
    remaining = {key: world.vials[key] - ml for key, ml in amounts.items()}
    for key, ml in remaining.items():
        if ml < 0 and world.inventory.get(key, 0) < 1:
            raise ValueError("Missing astral vial")
    # No stock changes until every component has been checked.
    for key, ml in remaining.items():
        if ml < 0:
            world.inventory[key] -= 1
            ml += 100
        world.vials[key] = ml
    world.inventory[catalyst] -= 1


def rewind_traits(entity, target=None):
    """Rewind to birth or stop at a matching echo appearance, on a copy."""
    if type(entity.anatomy) is not dict or type(entity.mutations) is not list:
        raise ValueError("Invalid ritual traits")
    if any(type(value) not in (str, int) for value in entity.anatomy.values()):
        raise ValueError("Invalid ritual traits")
    traits = entity.anatomy.copy()
    for change in reversed(entity.mutations):
        if traits == target:
            break
        if type(change) is not dict or type(change.get("trait")) is not str:
            raise ValueError("Invalid ritual mutation")
        key = change["trait"]
        options = MODULES[entity.genome.rig].get(key, ())
        before, after = change.get("before"), change.get("after")
        if (type(before) not in (str, int) or type(after) is not type(before)
                or before not in options or after not in options or before == after or after != traits.get(key)):
            raise ValueError("Invalid ritual mutation")
        traits[key] = before
    return traits


def replay(version, recipe):
    if (type(recipe) is not dict or type(recipe.get("seed")) is not str
            or not re.fullmatch("-?[0-9]{1,20}", recipe["seed"])):
        raise ValueError("Invalid ritual recipe")
    seed = int(recipe["seed"])
    if version == 6:
        if type(recipe.get("grade")) is not int or type(recipe.get("score")) is not int:
            raise ValueError("Invalid astral recipe")
        birth = astral.distill(recipe.get("liquid"), recipe.get("dose"), recipe.get("path"), seed)
        return birth, {recipe["liquid"]: recipe["dose"]}
    if type(recipe.get("pollution")) is not int:
        raise ValueError("Invalid tide recipe")
    birth = tide.cast(recipe.get("ichor"), recipe.get("turns"), recipe.get("path"), seed)
    return birth, tide.amounts(recipe["ichor"])


def validate(world):
    # Each successful brew keeps its original individual. Recompute all
    # remnants from these births even after the rolling log has expired.
    remaining = astral.empty_vials()
    if (type(world.vials) is not dict or world.vials.keys() != remaining.keys()
            or any(type(v) is not int or not 0 <= v < 100 for v in world.vials.values())):
        raise ValueError("Invalid vials")
    if world.egg:
        egg = world.egg.specimen
        if egg.astral is not None or egg.tide is not None or egg.dream is not None or egg.genome.version in (6, 7, 8):
            raise ValueError("Invalid ritual egg")
    if "tide" in world.claimed and not any(e.tide is not None for e in world.entities.values()):
        raise ValueError("Invalid tide reward")
    echoes = set()
    for entity in world.entities.values():
        version = entity.genome.version
        if ((entity.astral is not None and version != 6)
                or (entity.tide is not None and version != 7)
                or (entity.dream is not None and version != 8)):
            raise ValueError("Invalid ritual version")
        if version not in (6, 7, 8):
            continue
        if (entity.parents != [] or entity.egg_seed is not None or type(version) is not int
                or type(entity.genome.seed) is not int or type(entity.genome.stability) is not float
                or entity.genome.rig != ("serpentine" if version == 7 else "flying")):
            raise ValueError("Invalid ritual origin")
        recipe = {6: entity.astral, 7: entity.tide, 8: entity.dream}[version]
        born = rewind_traits(entity)
        if entity.echo_of is not None:
            uid = entity.echo_of
            source = world.entities.get(uid) if type(uid) is str else None
            if (not source or uid in echoes or recipe is not None or source.echo_of is not None
                    or source.genome != entity.genome or source.personality != entity.personality):
                raise ValueError("Invalid ritual echo")
            # An echo can reflect a source from before its latest mutation.
            if rewind_traits(source, born) != born:
                raise ValueError("Invalid ritual echo traits")
            echoes.add(uid)
            continue
        if version == 8:
            if recipe is None or dream.birth(recipe) != (entity.genome, born, entity.personality):
                raise ValueError("Inconsistent dream birth")
            continue
        (genome, anatomy, personality, expected), amounts = replay(version, recipe)
        if (recipe != expected or entity.genome != genome or entity.personality != personality
                or born != anatomy):
            raise ValueError("Inconsistent ritual recipe")
        for liquid, ml in amounts.items():
            remaining[liquid] = (remaining[liquid] - ml) % 100
    check_flask(world)
    for liquid, ml in world.spills.items():
        remaining[liquid] = (remaining[liquid] - ml) % 100
    # Full charges are multiples of a sealed 100 ml unit. Only the ongoing
    # spectral draw changes a remainder before collection ends.
    remaining["LIQ-002"] = (remaining["LIQ-002"] + retort.drawn(world.workbench)) % 100
    if remaining != world.vials:
        raise ValueError("Inconsistent vials")
