"""Version 9. A hand-picked inheritance links each thread to its donor."""

from anatomy import MODULES, SURFACES
from brewing import rewind_traits
from simulation import Genome

EXTRA = {
    "surface": SURFACES,
    "palette": ["ash", "obsidian", "ivory", "verdigris", "violet", "ember"],
    "scale_percent": [75, 100, 125, 150],
}
GEL = 3
VERSION = 9


def check(ok):
    if not ok:
        raise ValueError("Invalid loom")


def traits(rig, bodies):
    required = MODULES[rig]
    all_traits = {**required, **EXTRA}
    for donor in bodies:
        check(required.keys() <= donor.keys() <= all_traits.keys())
        check(all(type(v) in (str, int) and v in all_traits[k] for k, v in donor.items()))
    return {
        k: [i for i, body in enumerate(bodies) if k in body]
        for k in all_traits
        if any(k in body for body in bodies)
    }


def weave(ids, donors, seed, root, choices, cuts, cycle):
    check(type(seed) is int and -(2**63) <= seed < 2**64)
    check(root in ids and type(choices) is dict)
    if (
        type(cuts) is not dict
        or cuts.keys() != set(ids)
        or any(
            type(cuts[uid]) is not int or cuts[uid] != len(d.mutations)
            for uid, d in zip(ids, donors)
        )
    ):
        raise ValueError("Moved loom")
    anchor = ids.index(root)
    lead = donors[anchor]
    rig = lead.genome.rig
    bodies = [e.anatomy for e in donors]
    threads = traits(rig, bodies)
    varied = {
        k for k, indices in threads.items() if len(indices) == 2 and bodies[0][k] != bodies[1][k]
    }
    check(choices.keys() == varied and all(uid in ids for uid in choices.values()))
    appearance, contributors = {}, {}
    for key, indices in threads.items():
        picked = ids.index(choices[key]) if key in varied else indices[0]
        appearance[key] = bodies[picked][key]
        contributors[key] = sum(1 << j for j in indices if bodies[j][key] == appearance[key])
    genome = Genome(
        lead.genome.family,
        rig,
        seed % (2**64),
        round(sum(e.genome.stability for e in donors) / 2, 3),
        VERSION,
    )
    record = {
        "cycle": cycle,
        "traits": contributors,
        "loom": {"root": anchor, "cuts": [cuts[uid] for uid in ids], "seed": str(seed)},
    }
    return genome, appearance, lead.personality, record


def rewind(donor, index):
    # A parent can be edited several times in the very same hour. Record the
    # mutation count rather than relying on its age or the time of the save.
    check(type(index) is int and 0 <= index <= len(donor.mutations))
    result = donor.anatomy.copy()
    for change in reversed(donor.mutations[index:]):
        check(type(change) is dict and type(change.get("trait")) is str)
        key = change["trait"]
        check(change.get("after") == result.get(key) and "before" in change)
        result[key] = change["before"]
    return result


def validate(world):
    echoes = set()
    if world.egg is not None:
        check(world.egg.specimen.genome.version != VERSION)
    for uid, e in world.entities.items():
        if e.genome.version != VERSION:
            continue
        check(
            type(e.genome.version) is int
            and type(e.genome.seed) is int
            and type(e.genome.stability) is float
            and e.egg_seed is None
        )
        born = rewind_traits(e)
        if e.echo_of is not None:
            check(type(e.echo_of) is str and e.echo_of not in echoes)
            original = world.entities.get(e.echo_of)
            check(
                original
                and not e.parents
                and original.echo_of is None
                and uid not in world.transmissions
            )
            check(original.genome == e.genome and original.personality == e.personality)
            check(rewind_traits(original, born) == born)
            echoes.add(e.echo_of)
            continue
        record = world.transmissions.get(uid)
        check(type(record) is dict and record.keys() == {"cycle", "traits", "loom"})
        check(type(record["cycle"]) is int and 0 <= record["cycle"] <= world.cycles)
        check(
            type(e.parents) is list
            and len(e.parents) == 2
            and all(type(p) is str and p in world.entities and p != uid for p in e.parents)
        )
        check(e.parents[0] < e.parents[1])
        donors = [world.entities[p] for p in e.parents]
        check(all(d.genome.rig == e.genome.rig for d in donors))
        recipe = record["loom"]
        check(type(recipe) is dict and recipe.keys() == {"root", "cuts", "seed"})
        index, cuts, seed = recipe["root"], recipe["cuts"], recipe["seed"]
        check(type(index) is int and index in (0, 1))
        check(type(cuts) is list and len(cuts) == 2)
        check(
            type(seed) is str
            and 0 < len(seed) <= 21
            and seed == str(int(seed))
            and -(2**63) <= int(seed) < 2**64
            and int(seed) % (2**64) == e.genome.seed
        )
        lead = donors[index]
        check(lead.genome.family == e.genome.family and lead.personality == e.personality)
        check(e.genome.stability == round(sum(d.genome.stability for d in donors) / 2, 3))
        bodies = [rewind(d, n) for d, n in zip(donors, cuts)]
        threads = traits(e.genome.rig, bodies)
        masks = record["traits"]
        check(type(masks) is dict and masks.keys() == born.keys() == threads.keys())
        for key, indices in threads.items():
            mask = sum(1 << i for i in indices if bodies[i][key] == born[key])
            check(mask and type(masks[key]) is int and masks[key] == mask)
