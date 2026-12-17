"""Small transactional world model for the vertical slice."""
from dataclasses import dataclass, field, asdict
from uuid import uuid4
import json
from affinity import invoke_affinity
from simulation import Genome
from anatomy import resolve
import random

@dataclass
class Entity:
    genome: Genome
    habitat: str | None = None
    energy: int = 100
    anatomy: dict = field(default_factory=dict)
    personality: str = "curious"
    trust: int = 50
    behavior: str = "idle"
    memory: list = field(default_factory=list)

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
        self.entities[uid] = Entity(genome, anatomy=resolve(genome), personality=random.Random(genome.seed).choice(["curious","docile","solitary","territorial"]))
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
            if entity.energy < 25:
                entity.behavior = "seeking_energy"
            elif entity.habitat is None:
                entity.behavior = "awaiting_transfer"
            else:
                entity.behavior = {"curious":"exploring","docile":"resting","solitary":"hiding","territorial":"patrolling"}[entity.personality]

    def care(self, uid):
        entity = self.entities[uid]
        if entity.habitat is None:
            raise ValueError("Transfer required")
        entity.energy = min(100,entity.energy+10)
        entity.trust = min(100,entity.trust+2)
        entity.memory = (entity.memory + ["care_received"])[-32:]

    def dump(self):
        return json.dumps(asdict(self),sort_keys=True)

    @classmethod
    def load(cls,payload):
        d = json.loads(payload)
        entities = {k:Entity(genome=Genome(**v["genome"]), habitat=v["habitat"], energy=v["energy"], anatomy=v.get("anatomy",resolve(Genome(**v["genome"]))), personality=v.get("personality","curious"), trust=v.get("trust",50), behavior=v.get("behavior","idle"), memory=v.get("memory",[])) for k,v in d["entities"].items()}
        return cls(d["inventory"],entities,d["habitats"])
