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

# New descriptors are versioned separately to preserve existing saved anatomy.
EXTENDED = {
 "arachnid":{"head":["cluster","masked"],"arms":[0,2],"legs":[8],"eyes":[2,6,8],"tail":["none","stinger"]},
 "serpentine":{"head":["reptilian","hooded","triple"],"arms":[0,2],"legs":[0],"eyes":[2,4],"tail":["long","spined"]},
 "flying":{"head":["avian","horned","smooth"],"arms":[0,2],"legs":[2],"eyes":[2,4],"tail":["feathered","spined"],"wings":[2,4]},
 "amorphous":{"head":["none","cluster"],"arms":[0,2,4],"legs":[0],"eyes":[0,2,6],"tail":["none","tendril"]},
 "articulated_object":{"head":["mask","orb","none"],"arms":[0,2],"legs":[0,2,4],"eyes":[0,2],"tail":["none","cable"]},
}
MODULES.update(EXTENDED)
SURFACES=["smooth","scaled","chitin","crystal","metal","spectral"]
def resolve_extended(genome):
    result=resolve(genome)
    rng=random.Random(genome.seed ^ 0xA8B5)
    result["surface"]=rng.choice(SURFACES)
    result["palette"]=rng.choice(["ash","obsidian","ivory","verdigris","violet","ember"])
    result["scale_percent"]=rng.choice([75,100,125,150])
    return result
