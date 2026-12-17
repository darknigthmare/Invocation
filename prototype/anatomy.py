"""Deterministic anatomical descriptors, not meshes."""
import random
MODULES = {
 "biped": {"head":["horned","masked","smooth"],"arms":[2,4],"legs":[2],"eyes":[2,4,6],"tail":["none","spined"]},
 "quadruped":{"head":["canine","reptilian","triple"],"arms":[0],"legs":[4],"eyes":[2,6],"tail":["whip","spined"]},
 "floating":{"head":["orb","veil","faceless"],"arms":[0,2],"legs":[0],"eyes":[0,1,6],"tail":["none","mist"]}
}
def resolve(genome):
    rng = random.Random(genome.seed)
    return {key:rng.choice(values) for key,values in MODULES[genome.rig].items()}
