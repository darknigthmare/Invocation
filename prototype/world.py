"""Small transactional world model for the vertical slice."""
from dataclasses import dataclass, field, asdict
from uuid import uuid4
import json
from affinity import invoke_affinity
from simulation import Genome

@dataclass
class Entity:
    genome: Genome
    habitat: str | None = None
    energy: int = 100

@dataclass
class World:
    inventory: dict = field(default_factory=dict)
    entities: dict = field(default_factory=dict)
    habitats: dict = field(default_factory=lambda: {"physical":["biped","quadruped"],"spectral":["floating"]})

    def summon(self, glyphs, ingredients, seed):
        genome = invoke_affinity(glyphs, ingredients, seed)
        if any(self.inventory.get(k,0) < v for k,v in ingredients.items()):
            raise ValueError("Insufficient stock")
        uid = str(uuid4())
        remaining = self.inventory.copy()
        for k,v in ingredients.items():
            remaining[k] -= v
        self.entities[uid] = Entity(genome)
        self.inventory = remaining
        return uid

    def transfer(self, uid, habitat):
        entity = self.entities[uid]
        if entity.genome.rig not in self.habitats.get(habitat,[]):
            raise ValueError("Incompatible habitat")
        if any(k != uid and e.habitat == habitat for k,e in self.entities.items()):
            raise ValueError("Habitat occupied")
        entity.habitat = habitat

    def tick(self):
        for entity in self.entities.values():
            entity.energy = max(0,entity.energy-1)

    def care(self, uid):
        entity = self.entities[uid]
        if entity.habitat is None:
            raise ValueError("Transfer required")
        entity.energy = min(100,entity.energy+10)

    def dump(self):
        return json.dumps(asdict(self),sort_keys=True)

    @classmethod
    def load(cls,payload):
        d = json.loads(payload)
        entities = {k:Entity(Genome(**v["genome"]),v["habitat"],v["energy"]) for k,v in d["entities"].items()}
        return cls(d["inventory"],entities,d["habitats"])
