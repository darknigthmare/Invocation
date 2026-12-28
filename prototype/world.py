"""Small transactional world model for the vertical slice."""
from dataclasses import dataclass, field, asdict
from uuid import uuid4
import json
from affinity import invoke_affinity
from simulation import Genome
from anatomy import resolve, MODULES
import astral
import brewing
import reliquary
import witnesses
import mortar
import retort
import crossroads
import tide
import dream as dreams
import bonds
import duplex
import companions
import chapters
import fireflies
import gantry
import loom
import rose
import recital
import telephone
import observatory
import armature
import nacre as pearls
import mirror as doubles
from packs import active_families, effective_packs, filter_change, mask_change, preset, valid_filters, valid_masks
from wing import PRIORITIES, ROOMS, WING, adjacent, connected, new_scout, new_spark, new_wing, patrol_step, relocate, valid_wing, yield_quantity
from estate import (
    BREACH, CROPS, CRYPT, DELIVERY, DEVICES, EGGS, LOG_LIMIT, PLOTS, RELICS,
    breach_target, egg_schedule, enchant, ingredient_names, market_offers, seal_target, validate_threshold,
)
import random
import hashlib
import re
import unicodedata


BYPRODUCTS = {
    "biped": "POU-004",
    "quadruped": "ORG-002",
    "floating": "LIQ-002",
    "arachnid": "ANA-017",
    "serpentine": "ANA-013",
    "flying": "ANA-003",
    "amorphous": "ORG-005",
    "articulated_object": "BIO-023",
}

REALMS = {
    "void": ("POU-001", "ANA-002", "COS-004"),
    "inferno": ("POU-004", "ANA-001", "INF-001"),
    "frost": ("POU-017", "LIQ-020", "DIM-023"),
}
EXPEDITION_BONUS = 60

# Stable IDs are persisted; progress comes from durable records, never the
# rolling event log or a progress count supplied by a client.
CONTRACTS = {
    "feeding": ("Première ration", "Nourrir un spécimen.", 1, 25),
    "raising": ("Étude comparée", "Élever deux archétypes différents pendant 10 cycles chacun en habitat alimenté.", 2, 80),
    "mutation": ("Plasticité", "Modifier un trait par mutation.", 1, 50),
    "hybrid": ("Héritage", "Obtenir un hybride de deux donneurs.", 1, 100),
    "expedition": ("Premier relevé", "Revenir d’une dimension avec les trois prélèvements.", 1, 40),
    "exploration": ("Atlas des mondes", "Réussir une expédition complète dans chaque dimension.", 3, 150),
    "garden": ("Première floraison", "Récolter les cristaux d’une jardinière.", 1, 25),
    "herbarium": ("Herbier des Veilles", "Récolter chacune des trois variétés de la serre.", len(CROPS), 75),
    "mechanic": ("Mécanique occulte", "Installer un automate dans un habitat.", 1, 30),
    "watch": ("Veille autonome", "Laisser un automate intervenir dans un habitat.", 1, 45),
    "hatching": ("Première éclosion", "Faire éclore un œuf astral à la nurserie.", 1, 45),
    "echo": ("Résonance retrouvée", "Restaurer l’écho d’un résident dans la crypte.", 1, 50),
    "delivery": ("Première livraison", "Ouvrir un coffre du comptoir et ranger son contenu.", 1, 30),
    "warden": ("Veilleur des seuils", "Isoler et sceller une faille persistante dans une cellule.", 1, 40),
    "architect": ("Architecte de verre", "Récolter une orchidée de verre dans le vivarium de l’aile.", 1, 45),
    "bond": ("À l’unisson", "Répondre aux trois demandes d’un même résident au salon des murmures.", 1, 55),
    "dragon": ("Le Dragon des failles", "Invoquer un dragon des failles au Creuset astral.", 1, 65),
    "mirror": ("Le Sas des doubles", "Démasquer une imitation et terminer la traversée du sas.", 1, 75),
    "dream": ("La Volière des songes", "Faire éclore un papillon des songes.", 1, 95),
    "tide": ("Les Marées de verre", "Invoquer une raie spectrale avec deux liquides.", 1, 85),
}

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
    escaped: bool = False
    stress: int = 0
    contamination: int = 0
    age: int = 0
    products: int = 0
    mutations: list = field(default_factory=list)
    parents: list = field(default_factory=list)
    cooldown: int = 0
    name: str = ""
    note: str = ""
    satiety: int = 80
    stimulation: int = 70
    meals: int = 0
    resident_cycles: int = 0
    activity_until: int = 0
    egg_seed: str | None = None
    echo_of: str | None = None
    astral: dict | None = None
    tide: dict | None = None
    dream: dict | None = None

    @classmethod
    def restore(cls, row):
        # Preserve resolved anatomy, including mutations, even for an unhatched egg.
        row["genome"] = Genome(**row["genome"])
        if "anatomy" not in row:
            row["anatomy"] = resolve(row["genome"])
        return cls(**row)

    def clean(self):
        self.contamination = max(0, self.contamination - 40)

    def interact(self, action, cycle):
        if action == "feed":
            self.satiety = min(100, self.satiety + 50)
            self.energy = min(100, self.energy + 10)
            self.meals += 1
            memory, behavior, duration, trust = "fed", "feeding", 2, 4
        elif action == "play":
            if self.energy < 10:
                raise ValueError("Too tired to play")
            self.stimulation = min(100, self.stimulation + 45)
            self.energy -= 5
            memory, behavior, duration, trust = "played", "playing", 3, 6
        elif action == "rest":
            self.energy = min(100, self.energy + 25)
            memory, behavior, duration, trust = "slept", "sleeping", 4, 2
        else:
            raise ValueError("Unknown interaction")
        # A varied routine earns trust. Repetition still satisfies the need.
        if self.memory[-1:] != [memory]:
            self.trust = min(100, self.trust + trust)
        self.memory = (self.memory + [memory])[-32:]
        self.stress = max(0, self.stress - 5)
        self.behavior = behavior
        self.activity_until = cycle + duration

    def choose_behavior(self, cycle):
        if cycle < self.activity_until:
            return self.behavior
        if self.energy < 25:
            return "seeking_energy"
        if self.stress >= 60:
            return "agitated"
        if self.habitat is None:
            return "awaiting_transfer"
        if self.satiety < 25:
            return "hungry"
        if self.stimulation < 25:
            return "bored"
        if self.trust >= 60 and {"fed", "played"} <= set(self.memory[-4:]):
            return "friendly"
        return {"curious":"exploring", "docile":"resting", "solitary":"hiding",
                "territorial":"patrolling"}[self.personality]

@dataclass
class AstralEgg:
    """A fixed future specimen, kept outside the population until manual hatching."""
    uid: str
    specimen: Entity
    started: int
    schedule: dict

    @property
    def ready_at(self):
        return max(hours[-1] for hours in self.schedule.values())

    def status(self, cycle):
        acquired = {phase: sum(end <= cycle for end in hours) for phase, hours in self.schedule.items()}
        total = sum(len(hours) for hours in self.schedule.values())
        remaining = max(0, self.ready_at - cycle)
        return {
            "archetype": self.specimen.genome.family, "seed": self.specimen.egg_seed,
            "started": self.started, **acquired, "growth": sum(acquired.values()) / total,
            "remaining": remaining, "ready": remaining == 0,
        }


@dataclass
class World:
    inventory: dict = field(default_factory=dict)
    entities: dict = field(default_factory=dict)
    habitats: dict = field(default_factory=lambda: {"physical":["biped","quadruped"],"spectral":["floating"]})

    power: dict = field(default_factory=lambda: {"physical":True,"spectral":True})
    outages: dict = field(default_factory=dict)
    events: list = field(default_factory=list)

    credits: int = 100
    market_stock: dict = field(default_factory=lambda: {"MIN-001":10,"MIN-002":10,"LIQ-001":10,"LIQ-002":10,"LIQ-003":10,"ANA-001":10,"POU-004":10,"ORG-002":10})

    enabled_packs: list = field(default_factory=lambda:["CORE"])

    environment: dict = field(default_factory=dict)
    cycles: int = 0
    expedition: dict | None = None
    expeditions: dict = field(default_factory=lambda: dict.fromkeys(REALMS, 0))
    claimed: list = field(default_factory=list)
    plots: list = field(default_factory=lambda: [None] * PLOTS)
    harvests: dict = field(default_factory=lambda: dict.fromkeys(CROPS, 0))
    devices: dict = field(default_factory=dict)
    incidents: list = field(default_factory=list)
    relics: list = field(default_factory=list)
    equipped: str | None = None
    egg: AstralEgg | None = None
    crypt: dict | None = None
    orders: list = field(default_factory=list)
    deliveries: int = 0
    breaches: dict = field(default_factory=dict)
    sealed: int = 0
    scenario: str = "classic"
    journey: dict | None = None
    wing: dict = field(default_factory=new_wing)
    bonds: dict = field(default_factory=dict)
    vials: dict = field(default_factory=astral.empty_vials)
    mirror: dict | None = None
    reports: dict = field(default_factory=dict)
    dream: dict = field(default_factory=dreams.empty)
    transmissions: dict = field(default_factory=dict)
    relief: dict | None = None
    cargo: list = field(default_factory=list)
    crate: dict | None = None
    flask: dict | None = None
    spills: dict = field(default_factory=dict)
    plates: dict = field(default_factory=dict)
    voices: dict = field(default_factory=dict)
    mortar: dict | None = None
    workbench: dict | None = None
    passages: dict = field(default_factory=dict)
    duplex: dict | None = None
    companions: dict = field(default_factory=dict)
    basket: dict | None = None
    content_filters: list = field(default_factory=list)
    masked_families: list = field(default_factory=list)
    rose: dict | None = None
    figures: dict = field(default_factory=dict)
    recital: dict | None = None
    exchange: dict | None = None
    observatory: dict | None = None
    armature: dict | None = None
    nacre: dict | None = None
    laurels: dict = field(default_factory=dict)

    def _record(self, event_type, message, **context):
        """A player-facing timeline independent of the simulation event history."""
        habitat = context.get("habitat")
        if habitat is not None:
            label = {"physical": "Enclos physique", "spectral": "Chambre spectrale"}.get(habitat, habitat)
            message = f"{label} · {message}"
        if "index" in context:
            message = f"Jardinière {context['index'] + 1} · {message}"
        self.incidents.append({"type": event_type, "cycle": self.cycles, "message": message, **context})
        del self.incidents[:-LOG_LIMIT]

    def craft_relic(self, relic):
        if not isinstance(relic, str) or relic not in RELICS:
            raise ValueError("Invalid relic")
        if relic in self.relics:
            raise ValueError("Already crafted")
        recipe = RELICS[relic]
        if self.credits < recipe["cost"]:
            raise ValueError("Insufficient credits")
        ingredients = recipe["ingredients"]
        if any(self.inventory.get(key, 0) < count for key, count in ingredients.items()):
            raise ValueError("Insufficient ingredients")
        self.credits -= recipe["cost"]
        for key, count in ingredients.items():
            self.inventory[key] -= count
        self.relics.append(relic)
        self._record("craft_relic", f"Atelier · {recipe['name']} fabriqué.", relic=relic)
        return recipe["cost"]

    def equip_relic(self, relic):
        if relic is not None and (not isinstance(relic, str) or relic not in self.relics):
            raise ValueError("Unowned relic")
        if self.equipped == relic:
            return
        target = self.equipped if relic is None else relic
        status = "retiré" if relic is None else "équipé"
        self.equipped = relic
        self._record("equip_relic", f"{RELICS[target]['name']} {status}.", relic=target,
                     enabled=relic is not None)

    @property
    def expedition_bonus(self):
        return EXPEDITION_BONUS + (30 if self.equipped == "ring" else 0)

    def _in_wing(self, room=None):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if room is not None and self.wing["at"] != room:
            raise ValueError(f"Reach wing {room}")
        if room in ("store", "dome") and not self.wing["power"]:
            raise ValueError("Wing unpowered")
        return self.wing

    def wing_move(self, room, slot):
        wing = self._in_wing()
        gantry.fixed(self)
        rooms = wing["rooms"]
        wing["rooms"] = relocate(rooms, room, slot)
        if slot in rooms.values():
            message = "Deux pièces interverties."
        else:
            row, column = divmod(slot, 3)
            message = f"{ROOMS[room]} en case {'ABC'[column]}{row + 1}."
        self._record("wing_move", f"Aile de verre · {message}", room=room, slot=slot)

    def wing_remove_lab(self):
        wing = self._in_wing()
        gantry.fixed(self)
        scout = wing["scout"]
        if "lab" not in wing["rooms"] or "lab" in (wing["at"], scout["at"], scout.get("spark", {}).get("at")):
            raise ValueError("Occupied wing lab")
        target = wing["rooms"].copy()
        del target["lab"]
        if not connected(target):
            raise ValueError("Disconnected wing")
        wing["rooms"] = target
        self._record("wing_remove_lab", "Aile de verre · Verrière démontée.")

    def wing_walk(self, room):
        wing = self._in_wing()
        if type(room) is not str or room not in wing["rooms"]:
            raise ValueError("Unknown wing room")
        rooms = wing["rooms"]
        if not adjacent(rooms[wing["at"]], rooms[room]):
            raise ValueError("Wing room not adjacent")
        wing["at"] = room
        self._record("wing_walk", f"Aile de verre · {ROOMS[room]}.", room=room)

    def wing_power(self):
        wing = self._in_wing("gate")
        wing["power"] = not wing["power"]
        status = "Courant rétabli." if wing["power"] else "Courant coupé. Croissance suspendue."
        self._record("wing_power", f"Aile de verre · {status}", power=wing["power"])

    def wing_patrol(self, enabled):
        wing = self._in_wing()
        if type(enabled) is not bool:
            raise ValueError("Invalid patrol setting")
        scout = wing["scout"]
        if enabled == scout["enabled"]:
            return
        scout["enabled"] = enabled
        if enabled:
            status = "Myr part en ronde." if wing["power"] else "Myr attend le retour du courant pour sa ronde."
        else:
            status = "Ronde de Myr suspendue."
        self._record("wing_patrol", f"Aile de verre · {status}", enabled=enabled)

    def wing_orders(self, priority, support):
        scout = self._in_wing()["scout"]
        if type(priority) is not str or priority not in PRIORITIES or type(support) is not bool:
            raise ValueError("Invalid patrol setting")
        if (scout.get("priority", "deadline"), scout.get("support", False)) == (priority, support):
            return
        scout.update(priority=priority, support=support)
        if support:
            scout.setdefault("spark", new_spark())
        extra = "Éclat en renfort." if support else "Ronde en solitaire."
        self._record("wing_orders", f"Myr · {PRIORITIES[priority]}. {extra}", priority=priority, support=support)

    def patrol_queue(self, start):
        return self.patrol_plan(start)[0]

    def patrol_plan(self, start):
        """The preview and the next tick consume exactly the same dispatch plan."""
        scout = self.wing["scout"]
        priority = scout.get("priority", "deadline")
        occupants = {e.habitat: e for e in self.entities.values() if not e.escaped}

        def rank(room):
            deadline = self.breaches[room]["deadline"]
            e = occupants.get(room)
            bias = 0
            if priority == "frail":
                bias = (e.energy - e.stress - e.contamination) if e else 101
            elif priority == "outage":
                bias = int(self.power[room])
            # An imminent opening always beats a more distant warning.
            return deadline > start + 1, bias, deadline, room

        queue = sorted((room for room, b in self.breaches.items()
                        if b["isolated"] is None and b["deadline"] > start), key=rank)
        armed = len(queue) > 1 and scout.get("support") and self.inventory.get("MIN-002", 0) > 0
        if priority != "forecast" or len(queue) < 2:
            return queue, "enabled" if armed else None

        # Each hour gives Myr one free rescue. The first saturated prefix
        # of deadlines must include our next target. Spending a crystal is
        # necessary only if a prefix would overflow, or to fulfil the first
        # joint intervention of a relief mission.
        deadlines = [self.breaches[room]["deadline"] - start for room in queue]
        cutoff = next((d for n, d in enumerate(deadlines, 1) if n >= d), deadlines[-1])
        pressure = next((d for n, d in enumerate(deadlines, 1) if n > d), None)
        reason = None
        if armed:
            if self.relief and not scout.get("assists"):
                reason = "mission"
            elif pressure is not None:
                reason = "pressure"

        def choose(limit):
            def risk(room):
                e = occupants.get(room)
                margin = e.energy - e.stress - e.contamination if e else 200
                if not self.power[room]:
                    margin -= 30
                return margin, self.breaches[room]["deadline"], room

            target = min((room for room in queue
                          if self.breaches[room]["deadline"] - start <= limit), key=risk)
            queue.remove(target)
            return target

        first = choose(cutoff)
        # When only one alert is due now, the second responder can reach
        # the riskiest cell in the next overloaded group. Never bypass
        # another alert in its final hour.
        if reason:
            limit = 1 if deadlines[1] == 1 else pressure or deadlines[-1]
            return [first, choose(limit), *queue], reason
        return [first, *queue], None

    def wing_duet(self, room, deadline):
        """An explicit alternative to one free rescue. The same hour includes a single treatment."""
        wing = self._in_wing()
        scout = wing["scout"]
        if (type(room) is not str or type(deadline) is not int or self.patrol_queue(self.cycles) != [room]
                or self.breaches[room]["deadline"] != deadline):
            raise ValueError("Changed alert")
        if not (wing["power"] and scout["enabled"] and scout.get("support")):
            raise ValueError("Unavailable duo")
        if self.inventory.get("MIN-002", 0) < 1:
            raise ValueError("Missing support crystal")
        resident = next((e for e in self.entities.values() if e.habitat == room and not e.escaped), None)
        if resident is None:
            raise ValueError("Breach requires resident")
        self._advance_hour(resident)

    def _advance_patrol(self, duo):
        scout = self.wing["scout"]
        if not (scout["enabled"] and self.wing["power"]):
            return
        # Respond to the most urgent warning at the start of this hour. Even
        # the last hour before the pulse counts. Report the rescue at tick end.
        start = self.cycles - 1
        queue, assist = self.patrol_plan(start)
        if scout.get("support"):
            # A lone rescue by Myr leaves her partner free to cross a bridge.
            scout.setdefault("spark", new_spark())
            if not assist and duo is None:
                patrol_step(self.wing, reverse=True)
        if not queue:
            patrol_step(self.wing)
            return
        habitat = queue[0]
        self.breaches[habitat]["isolated"] = start
        scout["rescues"] += 1
        if duo is not None:
            scout["spark"]["duets"] += 1
            self.inventory["MIN-002"] -= 1
            removed = min(20, duo.contamination)
            duo.contamination -= removed
            duo.stress = max(0, duo.stress - 15)
            self._record("wing_duet", "Myr et Éclat ont isolé la faille et apaisé son résident. Un cristal consommé.",
                         habitat=habitat, contamination=removed)
            return
        self._record("wing_rescue", "Myr a isolé la faille à distance. Composez le sceau.", habitat=habitat)
        if assist:
            # One projection, a distinct target, payment only on intervention.
            second = queue[1]
            self.breaches[second]["isolated"] = start
            self.inventory["MIN-002"] -= 1
            scout["assists"] = scout.get("assists", 0) + 1
            self._record("wing_assist", "Éclat a isolé la seconde faille. Un cristal consommé.", habitat=second)

    def wing_seed(self):
        wing = self._in_wing("store")
        if wing["growth"] is not None:
            raise ValueError("Wing planter occupied")
        if wing["seed"]:
            raise ValueError("Already carrying wing seed")
        wing["seed"] = True
        self._record("wing_seed", "Aile de verre · Graine d’orchidée de verre en main.")

    def wing_plant(self):
        wing = self._in_wing("dome")
        if wing["growth"] is not None:
            raise ValueError("Wing planter occupied")
        if not wing["seed"]:
            raise ValueError("Missing wing seed")
        wing["seed"] = False
        wing["growth"] = 0
        self._record("wing_plant", "Aile de verre · Orchidée de verre plantée.")

    def wing_harvest(self):
        wing = self._in_wing("dome")
        if wing["growth"] != WING["hours"]:
            raise ValueError("Wing flower not ready")
        # A vein rewards the final layout, including moves made after flowering.
        quantity = yield_quantity(wing)
        self.inventory["MIN-001"] = self.inventory.get("MIN-001", 0) + quantity
        wing["harvests"] += 1
        wing["growth"] = None
        self._record("wing_harvest", f"Aile de verre · {quantity} obsidiennes spectrales récoltées.",
                     ingredient="MIN-001", quantity=quantity)
        return {"ingredient": "MIN-001", "quantity": quantity}

    def _plot(self, index):
        if type(index) is not int or not 0 <= index < len(self.plots):
            raise ValueError("Invalid planter")
        return self.plots[index]

    def sow(self, index, kind):
        if self._plot(index) is not None:
            raise ValueError("Occupied planter")
        if not isinstance(kind, str) or kind not in CROPS:
            raise ValueError("Invalid crop")
        crop = CROPS[kind]
        if self.credits < crop["cost"]:
            raise ValueError("Insufficient credits")
        self.plots[index] = enchant(kind, self.cycles, boosted=self.equipped == "hourglass")
        self.credits -= crop["cost"]
        self._record("sow", f"{crop['name']} en croissance.", index=index, kind=kind)

    def reap(self, index):
        plot = self._plot(index)
        if not plot or plot["ready_at"] > self.cycles:
            raise ValueError("Not ready to reap")
        kind = plot["kind"]
        crop = CROPS[kind]
        ingredient, quantity = crop["ingredient"], crop["quantity"]
        self.inventory[ingredient] = self.inventory.get(ingredient, 0) + quantity
        self.harvests[kind] += 1
        self.plots[index] = None
        self._record("reap", f"Récolte terminée · {crop['name']}.", index=index, kind=kind)
        return {"kind": kind, "ingredient": ingredient, "quantity": quantity}

    def _device(self, habitat, device):
        if not isinstance(habitat, str) or habitat not in self.habitats:
            raise ValueError("Unknown habitat")
        if not isinstance(device, str) or device not in DEVICES:
            raise ValueError("Invalid device")
        return self.devices.get(habitat, {}).get(device)

    def install(self, habitat, device):
        if self._device(habitat, device) is not None:
            raise ValueError("Already installed")
        price = DEVICES[device]["cost"]
        if self.credits < price:
            raise ValueError("Insufficient credits")
        self.credits -= price
        self.devices.setdefault(habitat, {})[device] = {"enabled": True, "uses": 0, "last": None}
        self._record("install", f"{DEVICES[device]['name']} installé.", habitat=habitat, device=device)
        return price

    def set_device(self, habitat, device, enabled):
        installed = self._device(habitat, device)
        if installed is None or type(enabled) is not bool:
            raise ValueError("Invalid device setting")
        if installed["enabled"] != enabled:
            installed["enabled"] = enabled
            status = "activé" if enabled else "désactivé"
            self._record("set_device", f"{DEVICES[device]['name']} {status}.", habitat=habitat, device=device)

    def _threshold(self, habitat, device):
        unit = self.devices.get(habitat, {}).get(device, {})
        return unit.get("threshold", DEVICES[device]["defaultThreshold"])

    def set_threshold(self, habitat, device, threshold):
        unit = self._device(habitat, device)
        if unit is None:
            raise ValueError("Invalid device setting")
        validate_threshold(device, threshold)
        if self._threshold(habitat, device) == threshold:
            return
        spec = DEVICES[device]
        # Keep the original save shape when no override is needed.
        if threshold == spec["defaultThreshold"]:
            unit.pop("threshold", None)
        else:
            unit["threshold"] = threshold
        suffix = "h de panne" if device == "backup" else "%"
        self._record("set_threshold", f"{spec['name']} réglé sur {threshold} {suffix}.",
                     habitat=habitat, device=device, threshold=threshold)

    def _activate(self, habitat, device, message, **context):
        installed = self.devices.get(habitat, {}).get(device)
        if not installed or not installed["enabled"]:
            return False
        installed["uses"] += 1
        installed["last"] = self.cycles
        self._record(device, message, habitat=habitat, device=device, **context)
        return True

    def depart(self, theme, *, forks=False):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if not isinstance(theme, str) or theme not in REALMS:
            raise ValueError("Unknown realm")
        if type(forks) is not bool:
            raise ValueError("Invalid oath")
        self.expedition = {"theme": theme, "collected": []}
        if forks:
            self.expedition["fork"] = crossroads.enter()
        self.events.append({"type": "depart", "theme": theme, "cycle": self.cycles})

    def collect(self, index):
        if self.expedition is None:
            raise ValueError("No expedition")
        theme = self.expedition["theme"]
        if type(index) is not int or not 0 <= index < len(REALMS[theme]):
            raise ValueError("Unknown node")
        if index in self.expedition["collected"]:
            raise ValueError("Already collected")
        crossroads.allow(self, index)
        ingredient = REALMS[theme][index]
        self.inventory[ingredient] = self.inventory.get(ingredient, 0) + 1
        self.expedition["collected"].append(index)
        self.events.append({"type": "collect", "theme": theme, "index": index,
                            "ingredient": ingredient, "cycle": self.cycles})
        return ingredient

    def return_home(self):
        if self.expedition is None:
            raise ValueError("No expedition")
        theme = self.expedition["theme"]
        count = len(self.expedition["collected"])
        bonus = 0
        if count == len(REALMS[theme]):
            bonus = self.expedition_bonus
            self.credits += bonus
            self.expeditions[theme] += 1
        crossroads.record(self)
        self.expedition = None
        result = {"theme": theme, "count": count, "bonus": bonus}
        self.events.append({"type": "return", "cycle": self.cycles, **result})
        return result

    def contracts(self):
        entities = self.entities.values()
        devices = [d for room in self.devices.values() for d in room.values()]
        progress = {
            "feeding": sum(e.meals for e in entities),
            "raising": len({e.genome.family for e in entities if e.resident_cycles >= 10}),
            "mutation": sum(len(e.mutations) for e in entities),
            "hybrid": sum(len(e.parents) == 2 and e.genome.version != pearls.VERSION for e in entities),
            "expedition": sum(self.expeditions.values()),
            "exploration": sum(n > 0 for n in self.expeditions.values()),
            "garden": sum(self.harvests.values()),
            "herbarium": sum(n > 0 for n in self.harvests.values()),
            "mechanic": len(devices),
            "watch": sum(d["uses"] for d in devices),
            "hatching": self.hatches,
            "echo": sum(e.echo_of is not None for e in entities),
            "delivery": self.deliveries,
            "warden": self.sealed,
            "architect": self.wing["harvests"],
            "bond": sum(bonds.bonded(record) for record in self.bonds.values()),
            "dream": sum(e.dream is not None for e in entities),
            "tide": sum(e.tide is not None for e in entities),
            "dragon": sum(e.astral is not None for e in entities),
            "mirror": len(self.reports),
        }
        return [
            {"id": key, "title": title, "description": description,
             "progress": min(target, progress[key]), "target": target,
             "reward": reward, "claimed": key in self.claimed}
            for key, (title, description, target, reward) in CONTRACTS.items()
        ]

    def claim(self, contract_id):
        contract = next((c for c in self.contracts() if c["id"] == contract_id), None)
        if not contract or contract["claimed"] or contract["progress"] < contract["target"]:
            raise ValueError("Contract unavailable")
        reward = contract["reward"]
        self.claimed.append(contract_id)
        self.credits += reward
        self.events.append({"type": "claim", "id": contract_id, "reward": reward,
                            "cycle": self.cycles})
        return reward

    def rename(self, uid, name):
        # Bound work before normalizing decomposed Unicode input.
        if not isinstance(name, str) or len(name) > 128:
            raise ValueError("Invalid name")
        name = unicodedata.normalize("NFC", name.strip())
        if not re.fullmatch(r"[\w ’'-]{0,32}", name):
            raise ValueError("Invalid name")
        self._living(uid).name = name
        self.events.append({"type": "rename", "entity": uid, "name": name, "cycle": self.cycles})

    def annotate(self, uid, note):
        if not isinstance(note, str) or len(note) > 500:
            raise ValueError("Invalid note")
        # Preserve text verbatim, but reject control codes and lone surrogates.
        if any(c not in "\n\r\t" and unicodedata.category(c) in {"Cc", "Cs"} for c in note):
            raise ValueError("Invalid note")
        self._living(uid).note = note

    def interact(self, uid, action):
        entity = self.entities[uid]
        if entity.escaped or entity.habitat is None or not self.power.get(entity.habitat, True):
            raise ValueError("Powered habitat required")
        entity.interact(action, self.cycles)
        self.events.append({"type": action, "entity": uid, "cycle": self.cycles})

    def _can_offer(self, entity):
        return (not entity.escaped and entity.habitat is not None and self.power.get(entity.habitat, True)
                and entity.genome.rig in self.habitats.get(entity.habitat, ()))

    def bond_status(self, uid):
        entity = self.entities[uid]
        visible = entity.genome.family in self.visible_families
        record = self.bonds.get(uid) or bonds.new_bond()
        return bonds.bond_status(entity, record, visible=visible,
                                 available=self.expedition is None and self._can_offer(entity))

    def _bond_partner(self, uid):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if type(uid) is not str or uid not in self.entities:
            raise ValueError("Unknown bond partner")
        entity = self.entities[uid]
        if entity.genome.family not in self.visible_families:
            raise ValueError("Unavailable archetype")
        return entity

    def offer(self, uid, charm, step):
        entity = self._bond_partner(uid)
        if not self._can_offer(entity):
            raise ValueError("Powered habitat required")
        if charm not in bonds.CHARMS:
            raise ValueError("Invalid charm")
        record = self.bonds.get(uid) or bonds.new_bond()
        if type(step) is not int or step != bonds.step(record):
            raise ValueError("Stale offering")
        result = bonds.respond(entity, record, charm, self.cycles)
        self.bonds[uid] = record
        if result == "bonded":
            self._record("bond", "Trois réponses en accord. Rappel d’urgence disponible.",
                         habitat=entity.habitat, entity=uid, charm=charm)
        elif result == "correct":
            self._record("offer", f"Talisman accepté · {len(record['played'])} sur 3.",
                         habitat=entity.habitat, entity=uid, charm=charm)
        return result

    def recall(self, uid):
        entity = self._bond_partner(uid)
        if not entity.escaped:
            raise ValueError("Not escaped")
        record = self.bonds.get(uid)
        if not record or len(record["played"]) != len(bonds.CHARMS):
            raise ValueError("Recall not charged")
        # The circle is always reachable, even with no powered or empty cell.
        record["played"].clear()
        record["recalls"] += 1
        entity.habitat = None
        entity.escaped = False
        entity.behavior = "awaiting_transfer"
        entity.activity_until = 0
        self._record("recall", "Salon des murmures · Le spécimen a rejoint le cercle.", entity=uid)
        return uid

    def build_habitat(self, name, rig, *, paid=False):
        from habitats import defaults
        if not isinstance(name,str) or not name.strip() or name in self.habitats or rig not in MODULES:
            raise ValueError("Invalid habitat")
        from economy import BUILD_COST
        if type(paid) is not bool:
            raise ValueError("Invalid payment setting")
        cost=BUILD_COST[rig] if paid else 0
        if self.credits<cost:
            raise ValueError("Insufficient credits")
        conditions=defaults(rig)
        self.credits-=cost
        self.habitats[name]=[rig]
        self.power[name]=True
        self.environment[name]=conditions
        if self.voices:
            self.voices["order"].append(name)
        if paid:
            self.events.append({"type":"construction","habitat":name,"cost":cost})

    def unlock_market(self):
        from economy import market_catalog
        for key,row in market_catalog().items():
            self.market_stock.setdefault(key,row["stock"])

    def _record_order(self, event_type, order, message):
        ingredient = order["ingredient"]
        name = ingredient_names().get(ingredient, ingredient)
        self._record(event_type, f"Comptoir · {name} × {order['quantity']} · {message}",
                     order=order["id"], ingredient=ingredient, quantity=order["quantity"], total=order["total"])

    def _quote_order(self, ingredient, quantity):
        if type(quantity) is not int or not 1 <= quantity <= DELIVERY["maxQuantity"]:
            raise ValueError("Invalid order quantity")
        offer = market_offers().get(ingredient) if isinstance(ingredient, str) else None
        if offer is None:
            raise ValueError("Unknown order ingredient")
        if any(order["ingredient"] == ingredient for order in self.orders):
            raise ValueError("Duplicate order")
        if len(self.orders) >= DELIVERY["capacity"]:
            raise ValueError("Delivery slots full")
        total = offer["orderPrice"] * quantity
        if self.credits < total or self.market_stock.get(ingredient, 0) < quantity:
            raise ValueError("Insufficient credits or market stock")

        return offer, total

    def order_group(self, items):
        """Check all rows before making a single reservation."""
        if type(items) is not dict or not 2 <= len(items) <= DELIVERY["capacity"]:
            raise ValueError("Invalid group order")
        if len(self.orders) + len(items) > DELIVERY["capacity"]:
            raise ValueError("Delivery slots full")
        prices = [self._quote_order(key, quantity)[1] for key, quantity in items.items()]
        if sum(prices) > self.credits:
            raise ValueError("Insufficient credits or market stock")
        return [self.order(key, quantity) for key, quantity in items.items()]

    def order(self, ingredient, quantity):
        offer, total = self._quote_order(ingredient, quantity)
        # Reserve the same stock used by immediate purchases. The price and
        # deadline are fixed now, even if a future catalog changes the offer.
        order = {
            "id": str(uuid4()), "ingredient": ingredient, "quantity": quantity, "total": total,
            "supplier": offer["supplier"], "ordered": self.cycles,
            "arrival": self.cycles + offer["delay"], "opened": False,
        }
        self.market_stock[ingredient] -= quantity
        self.credits -= total
        self.orders.append(order)
        self._record_order("order", order, f"Commande de {total} crédits. Arrivée dans {offer['delay']} h.")
        return order["id"]

    def _find_order(self, order_id):
        for order in self.orders:
            if order["id"] == order_id:
                return order
        raise ValueError("Unknown order")

    def cancel_order(self, order_id):
        order = self._find_order(order_id)
        if self.cycles >= order["arrival"]:
            raise ValueError("Already delivered")
        self.credits += order["total"]
        self.market_stock[order["ingredient"]] += order["quantity"]
        self.orders.remove(order)
        self._record_order("cancel_order", order, f"Commande annulée. {order['total']} crédits remboursés.")
        return order["total"]

    def _check_cargo(self, ids):
        if (type(ids) is not list or not 2 <= len(ids) <= DELIVERY["capacity"]
                or not all(type(key) is str for key in ids) or len(set(ids)) != len(ids)):
            raise ValueError("Invalid cargo")
        orders = [self._find_order(key) for key in ids]
        if (any(row["arrival"] > self.cycles or row["opened"] for row in orders)
                or len({row["ingredient"] for row in orders}) != len(ids)):
            raise ValueError("Invalid cargo")
        return orders

    def carry_orders(self, ids):
        self._in_wing()
        if self.cargo:
            raise ValueError("Already carrying")
        self._check_cargo(ids)
        self.cargo = ids.copy()
        self._record("carry_orders", f"Comptoir · {len(ids)} lots réunis dans une caisse.")

    def unload_orders(self, unpack):
        if not self.cargo or type(unpack) is not bool:
            raise ValueError("Invalid cargo")
        self._in_wing("store" if unpack else None)
        if unpack:
            gantry.fixed(self)
        orders = self._check_cargo(self.cargo)
        self.cargo = []
        self.crate = None
        if not unpack:
            self._record("return_orders", "Comptoir · La caisse est revenue sans déballage.")
            return {}
        delivered = {}
        for order in orders:
            self.open_order(order["id"])
            self.store_order(order["id"])
            delivered[order["ingredient"]] = order["quantity"]
        return delivered

    def open_order(self, order_id):
        if order_id in self.cargo:
            raise ValueError("Already carrying")
        order = self._find_order(order_id)
        if self.cycles < order["arrival"]:
            raise ValueError("Still in transit")
        if order["opened"]:
            raise ValueError("Already opened")
        order["opened"] = True
        self._record_order("open_order", order, "Coffre ouvert.")

    def store_order(self, order_id):
        order = self._find_order(order_id)
        if not order["opened"]:
            raise ValueError("Unopened order")
        ingredient, quantity = order["ingredient"], order["quantity"]
        self.inventory[ingredient] = self.inventory.get(ingredient, 0) + quantity
        self.orders.remove(order)
        self.deliveries += 1
        self._record_order("store_order", order, "Lot rangé dans la réserve.")
        return {"ingredient": ingredient, "quantity": quantity}

    def tune_habitat(self, name, **changes):
        from habitats import validate
        if name not in self.environment:
            raise ValueError("Specialized habitat required")
        conditions={**self.environment[name],**changes}
        validate(conditions)
        self.environment[name]=conditions

    @property
    def active_packs(self):
        return effective_packs(self.enabled_packs, self.content_filters)

    @property
    def visible_families(self):
        enabled = active_families(tuple(self.active_packs))
        return enabled.difference(self.masked_families) if self.masked_families else enabled

    def mask_family(self, family, hidden):
        self.masked_families = mask_change(self.masked_families, family, hidden)

    def set_collection(self, key):
        self.enabled_packs = preset(key)

    def set_filter(self, name, hidden):
        updated = filter_change(self.content_filters, name, hidden)
        self.content_filters = updated

    def set_pack(self, pack, enabled):
        from packs import configure
        self.enabled_packs = configure(self.enabled_packs,pack,enabled)

    def available_archetypes(self):
        from packs import available
        return [r for r in available(self.active_packs) if r["id"] not in self.masked_families]

    def transform(self, recipe_id, batches=1, *, experimental=False):
        from alchemy import RECIPES, experimental_recipes
        if type(experimental) is not bool:
            raise ValueError("Invalid experimental setting")
        recipes = {**RECIPES, **experimental_recipes()} if experimental else RECIPES
        if recipe_id not in recipes or type(batches) is not int or batches <= 0:
            raise ValueError("Invalid recipe or batch count")
        recipe = recipes[recipe_id]
        required = {k:v*batches for k,v in recipe["inputs"].items()}
        if any(self.inventory.get(k,0) < v for k,v in required.items()):
            raise ValueError("Insufficient ingredients")
        remaining = self.inventory.copy()
        for k,v in required.items():
            remaining[k] -= v
        outputs = {k:v*batches for k,v in recipe["outputs"].items()}
        for k,v in outputs.items():
            remaining[k] = remaining.get(k,0)+v
        self.inventory = remaining
        self.events.append({"type":"alchemy","recipe":recipe_id,"batches":batches,"inputs":required,"outputs":outputs})
        return outputs

    def trade(self, ingredient, quantity, buy=True, *, experimental=False):
        from economy import PRICES,market_catalog
        if type(experimental) is not bool:
            raise ValueError("Invalid experimental setting")
        if experimental:
            PRICES={k:v['price'] for k,v in market_catalog().items()}
        if ingredient not in PRICES or type(quantity) is not int or quantity <= 0 or type(buy) is not bool:
            raise ValueError("Invalid trade")
        price = PRICES[ingredient] if buy else PRICES[ingredient]//2
        total = price*quantity
        if buy:
            if self.credits < total or self.market_stock.get(ingredient,0) < quantity:
                raise ValueError("Insufficient credits or market stock")
            self.credits -= total
            self.market_stock[ingredient] -= quantity
            self.inventory[ingredient] = self.inventory.get(ingredient,0)+quantity
        else:
            if self.inventory.get(ingredient,0) < quantity:
                raise ValueError("Insufficient inventory")
            self.inventory[ingredient] -= quantity
            self.credits += total
            self.market_stock[ingredient] = self.market_stock.get(ingredient,0)+quantity
        self.events.append({"type":"purchase" if buy else "sale","ingredient":ingredient,"quantity":quantity,"total":total})
        return total

    def power_profile(self, uid):
        from power_profiles import resolve_powers
        return resolve_powers(self.entities[uid].genome)

    def ability(self, uid):
        entity = self.entities[uid]
        return {"biped":"ember","quadruped":"resonance","floating":"spectral_echo","arachnid":"silk_weave","serpentine":"thermal_balance","flying":"air_pulse","amorphous":"cohesion","articulated_object":"self_repair"}[entity.genome.rig]

    def activate_ability(self, uid):
        entity = self.entities[uid]
        if entity.escaped or entity.habitat is None or not self.power.get(entity.habitat,True):
            raise ValueError("Powered habitat required")
        if entity.cooldown or entity.energy < 15 or entity.stress >= 60:
            raise ValueError("Ability unavailable")
        ability = self.ability(uid)
        entity.energy -= 15
        entity.cooldown = 5
        if ability == "ember":
            entity.contamination = max(0,entity.contamination-20)
        elif ability in {"resonance","thermal_balance","cohesion"}:
            entity.stress = max(0,entity.stress-15)
        elif ability in {"silk_weave","self_repair"}:
            entity.contamination = max(0,entity.contamination-15)
        else:
            entity.memory = (entity.memory + [ability])[-32:]
        event = {"type":"ability","entity":uid,"ability":ability}
        self.events.append(event)
        return event.copy()

    def _donors(self, first, second, seed):
        if (first == second or type(seed) is not int
                or any(type(uid) is not str or uid not in self.entities for uid in (first, second))):
            raise ValueError("Two distinct donors and integer seed required")
        ids = sorted([first,second])
        donors = [self.entities[k] for k in ids]
        allowed = self.visible_families
        if any(e.genome.family not in allowed for e in donors):
            raise ValueError("Unavailable archetype")
        if donors[0].genome.rig != donors[1].genome.rig:
            raise ValueError("Incompatible donor rigs")
        if any(e.escaped or e.habitat is None or not self.power.get(e.habitat,True) or e.energy < 50 or e.stress >= 40 for e in donors):
            raise ValueError("Donors not ready")
        return ids, donors

    def weave(self, first, second, seed, root, choices, cuts):
        ids, donors = self._donors(first, second, seed)
        if self.inventory.get("LIQ-003",0) < loom.GEL:
            raise ValueError("Three morphogenic gel units required")
        genome, anatomy, mood, record = loom.weave(ids, donors, seed, root, choices, cuts, self.cycles)
        child = Entity(genome, anatomy=anatomy, personality=mood, parents=ids)
        return self._birth(child, donors, record, loom.GEL)

    def hybridize(self, first, second, seed):
        ids, donors = self._donors(first, second, seed)
        if self.inventory.get("LIQ-003",0) < 2:
            raise ValueError("Two morphogenic gel units required")
        payload = json.dumps([1,seed,[(k,asdict(e.genome),e.anatomy) for k,e in zip(ids,donors)]],sort_keys=True)
        digest = int.from_bytes(hashlib.sha256(payload.encode()).digest()[:8],"big")
        rng = random.Random(digest)
        base = rng.choice(donors).genome
        anatomy = {}
        for trait,allowed in MODULES[base.rig].items():
            candidates = [e.anatomy.get(trait) for e in donors if e.anatomy.get(trait) in allowed]
            if not candidates:
                raise ValueError("Missing compatible inherited trait")
            anatomy[trait] = rng.choice(candidates)
        genome = Genome(base.family,base.rig,digest,round(sum(e.genome.stability for e in donors)/2,3),3)
        child = Entity(genome,anatomy=anatomy,personality=rng.choice([e.personality for e in donors]),parents=ids)
        # Freeze the matching donor set before later mutations. Equal values
        # are attributed to both, never guessed from the random draw order.
        record = {
            "cycle": self.cycles,
            "traits": {trait: sum(1 << i for i, donor in enumerate(donors)
                                  if donor.anatomy.get(trait) == value)
                       for trait, value in anatomy.items()},
        }
        return self._birth(child, donors, record, 2)

    def _birth(self, child, donors, record, cost):
        uid = str(uuid4())
        self.entities[uid] = child
        self.transmissions[uid] = record
        self.inventory["LIQ-003"] -= cost
        for e in donors:
            e.energy -= 20
            e.stress = min(100,e.stress+10)
        self.events.append({"type":"hybridization","entity":uid,"parents":child.parents})
        return uid

    def mutate(self, uid, trait, value):
        entity = self.entities[uid]
        if entity.genome.family not in self.visible_families:
            raise ValueError("Unavailable archetype")
        if entity.escaped or entity.habitat is None or not self.power.get(entity.habitat,True):
            raise ValueError("Stable habitat required")
        if entity.energy < 30 or entity.stress >= 60:
            raise ValueError("Specimen not ready")
        allowed = MODULES[entity.genome.rig].get(trait,[])
        if type(value) not in {str,int} or value not in allowed or entity.anatomy.get(trait) == value:
            raise ValueError("Invalid or unchanged trait")
        if self.inventory.get("LIQ-003",0) < 1:
            raise ValueError("Morphogenic gel required")
        previous = entity.anatomy[trait]
        record = {"trait":trait,"before":previous,"after":value,"age":entity.age}
        entity.anatomy = {**entity.anatomy,trait:value}
        entity.mutations.append(record)
        entity.energy -= 20
        entity.stress = min(100,entity.stress+15)
        self.inventory["LIQ-003"] -= 1
        self.events.append({"type":"mutation","entity":uid,**record})
        return record.copy()

    def harvest(self, uid):
        entity = self.entities[uid]
        if entity.escaped or entity.habitat is None or entity.products == 0:
            raise ValueError("No available byproduct")
        ingredient = BYPRODUCTS[entity.genome.rig]
        self.inventory[ingredient] = self.inventory.get(ingredient,0)+entity.products
        quantity = entity.products
        entity.products = 0
        self.events.append({"type":"harvest","entity":uid,"ingredient":ingredient,"quantity":quantity})
        return ingredient, quantity

    def clean(self, habitat):
        if habitat not in self.habitats:
            raise ValueError("Unknown habitat")
        for entity in self.entities.values():
            if entity.habitat == habitat:
                entity.clean()

    def _breach_in(self, habitat):
        if not isinstance(habitat, str) or habitat not in self.habitats:
            raise ValueError("Unknown habitat")
        return self.breaches.get(habitat)

    def start_breach(self, habitat):
        if self._breach_in(habitat) is not None:
            raise ValueError("Breach already active")
        resident = next((e for e in self.entities.values() if e.habitat == habitat and not e.escaped), None)
        if resident is None:
            raise ValueError("Breach requires resident")
        if not self.power.get(habitat, True):
            raise ValueError("Powered habitat required")
        if not any(row["id"] == resident.genome.family for row in self.available_archetypes()):
            raise ValueError("Unavailable archetype")
        delay = BREACH["delay"]
        self.breaches[habitat] = {
            "started": self.cycles, "deadline": self.cycles + delay, "isolated": None,
            "target": breach_target(habitat, self.cycles), "progress": 0,
        }
        self._record("breach_warning", f"Faille détectée. Isolez-la avant son ouverture dans {delay} h.",
                     habitat=habitat)

    def _open_breaches(self):
        # A single pulse strikes the occupants at the deadline, before escapes
        # and automated cleaning. The room stays open even when evacuated.
        due = [room for room, b in self.breaches.items()
               if b["isolated"] is None and b["deadline"] == self.cycles]
        if not due:
            return {}
        previous = {}
        occupants = {e.habitat: uid for uid, e in self.entities.items() if not e.escaped}
        for habitat in sorted(due):
            uid = occupants.get(habitat)
            if uid is None:
                self._record("breach_open", "Faille ouverte dans une cellule vide.", habitat=habitat)
                continue
            resident = self.entities[uid]
            previous[uid] = resident.contamination
            penalty = min(BREACH["contamination"], 100 - resident.contamination)
            resident.contamination += penalty
            witnesses.witness(self, habitat, uid)
            self._record("breach_open", f"Faille ouverte. Contamination du résident +{penalty}.",
                         habitat=habitat, entity=uid, contamination=penalty)
        return previous

    def isolate_breach(self, habitat):
        breach = self._breach_in(habitat)
        if breach is None:
            raise ValueError("No active breach")
        if breach["isolated"] is not None:
            raise ValueError("Breach already isolated")
        # Manual isolation and the three marks require neither power nor a resident.
        breach["isolated"] = self.cycles
        self._record("breach_isolated", "Faille isolée. Activez les trois symboles du sceau.", habitat=habitat)

    def press_symbol(self, habitat, symbol):
        breach = self._breach_in(habitat)
        if breach is None:
            raise ValueError("No active breach")
        if breach["isolated"] is None:
            raise ValueError("Isolate breach first")
        if type(symbol) is not int or not 0 <= symbol < len(BREACH["symbols"]):
            raise ValueError("Invalid breach symbol")
        if symbol != breach["target"][breach["progress"]]:
            breach["progress"] = 0
            self._record("breach_wrong", "Symbole incorrect. Reprenez au premier symbole.", habitat=habitat)
            return "wrong"
        breach["progress"] += 1
        if breach["progress"] < len(breach["target"]):
            return "correct"
        del self.breaches[habitat]
        if self.relief and habitat in self.relief["pending"]:
            self.relief["pending"].remove(habitat)
        self.sealed += 1
        self._record("breach_sealed", "Faille scellée. Les trois symboles sont alignés.", habitat=habitat)
        return "sealed"

    def set_power(self, habitat, enabled):
        if habitat not in self.habitats or type(enabled) is not bool:
            raise ValueError("Invalid habitat or power state")
        if self.power.get(habitat, True) != enabled:
            if enabled:
                self._record("restored", "Alimentation rétablie.", habitat=habitat)
            else:
                self._record("outage", "Courant coupé. Évasion possible après trois cycles.", habitat=habitat)
        self.power[habitat] = enabled
        if enabled:
            self.outages[habitat] = 0

    def distill(self, liquid, dose, path, seed):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if astral.ASTRAL["family"] not in self.visible_families:
            raise ValueError("Unavailable archetype")
        genome, anatomy, personality, recipe = astral.distill(liquid, dose, path, seed)
        uid = str(uuid4())
        specimen = Entity(genome, anatomy=anatomy, personality=personality, astral=recipe)
        brewing.consume(self, astral.ASTRAL["crystal"], {liquid: dose})
        self.entities[uid] = specimen
        self._record("distill", f"Creuset astral · Dragon des failles · {dose} ml · Précision {recipe['score']} %.",
                     entity=uid, liquid=liquid, dose=dose, score=recipe["score"])
        return uid

    def _dream_nest(self, index):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if dreams.DREAM["family"] not in self.visible_families:
            raise ValueError("Unavailable archetype")
        if not dreams.position(index):
            raise ValueError("Invalid dream nest")
        return self.dream["nests"][index]

    def dream_weave(self, index, kind, seed):
        if self._dream_nest(index) is not None:
            raise ValueError("Occupied dream nest")
        cocoon = dreams.weave(kind, seed, self.cycles)
        cost = dreams.DREAM["ingredients"]
        if any(self.inventory.get(key, 0) < amount for key, amount in cost.items()):
            raise ValueError("Missing dream ingredients")
        for key, amount in cost.items():
            self.inventory[key] -= amount
        self.dream["nests"][index] = cocoon
        self._record("dream_weave", f"Nid {index + 1} · Chrysalide tissée · {dreams.NAMES[kind]}.",
                     nest=index, kind=kind)

    def dream_turn(self, prism):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if not dreams.position(prism):
            raise ValueError("Invalid dream prism")
        self.dream["prism"] = prism

    def dream_hatch(self, index):
        nest = self._dream_nest(index)
        if nest is None or nest["step"] < 3:
            raise ValueError("Dream not ready")
        recipe = dict(index=index, hatched=self.cycles, kind=nest["kind"], seed=nest["seed"],
                      started=nest["started"], hours=nest["hours"].copy())
        genome, anatomy, personality = dreams.birth(recipe)
        uid = str(uuid4())
        self.entities[uid] = Entity(genome, anatomy=anatomy, personality=personality, dream=recipe)
        self.dream["nests"][index] = None
        self._record("dream_hatch", f"Nid {index + 1} · Éclosion du papillon · {dreams.NAMES[nest['kind']]}.",
                     nest=index, kind=nest["kind"], entity=uid)
        return uid

    def tide_cast(self, ichor, turns, path, seed):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if tide.TIDE["family"] not in self.visible_families:
            raise ValueError("Unavailable archetype")
        genome, anatomy, personality, recipe = tide.cast(ichor, turns, path, seed)
        uid = str(uuid4())
        specimen = Entity(genome, anatomy=anatomy, personality=personality, tide=recipe)
        brewing.consume(self, tide.TIDE["catalyst"], tide.amounts(ichor))
        self.entities[uid] = specimen
        motif = "Anneau" if recipe["motif"] == "ring" else "Huit"
        self._record("tide_cast", f"Marées de verre · Raie spectrale · {motif} · {ichor} ml d’ichor.",
                     entity=uid, ichor=ichor, turns=turns, motif=recipe["motif"])
        return uid

    def summon(self, glyphs, ingredients, seed, *, experimental=False, archetype=None):
        specimen = self._prepare_specimen(glyphs, ingredients, seed, experimental, archetype)
        uid = str(uuid4())
        self.entities[uid] = specimen
        return uid

    def _prepare_specimen(self, glyphs, ingredients, seed, experimental, archetype):
        """Resolve the specimen and pay once, before manifestation or incubation."""
        if type(experimental) is not bool:
            raise ValueError("Invalid experimental setting")
        if archetype is not None:
            if not experimental:
                raise ValueError("Experimental catalog required")
            from catalog_invocation import invoke_catalog
            genome = invoke_catalog(archetype,glyphs,ingredients,seed,self.active_packs)
        elif experimental:
            from invocation_v3 import invoke_v3
            genome = invoke_v3(glyphs, ingredients, seed)
        else:
            genome = invoke_affinity(glyphs, ingredients, seed)
        if genome.family in self.masked_families:
            raise ValueError("Unavailable archetype")
        if any(self.inventory.get(k,0) < v for k,v in ingredients.items()):
            raise ValueError("Insufficient stock")
        from anatomy import resolve_extended
        anatomy = resolve_extended(genome) if genome.version == 5 else resolve(genome)
        personality = random.Random(genome.seed).choice(["curious", "docile", "solitary", "territorial"])
        specimen = Entity(genome, anatomy=anatomy, personality=personality)
        remaining = self.inventory.copy()
        for key, count in ingredients.items():
            remaining[key] -= count
        self.inventory = remaining
        return specimen

    @property
    def hatches(self):
        return sum(entity.egg_seed is not None for entity in self.entities.values())

    def incubate(self, archetype, seed):
        if self.egg is not None:
            raise ValueError("Nursery occupied")
        if not isinstance(archetype, str) or archetype not in EGGS:
            raise ValueError("Unknown astral egg")
        if type(seed) is not int or not -(2**63) <= seed < 2**64:
            raise ValueError("Invalid egg seed")
        schedule = egg_schedule(archetype, self.cycles)
        specimen = self._prepare_specimen(
            ["origin", "form", "stability"], EGGS[archetype]["ingredients"], seed,
            experimental=True, archetype=archetype,
        )
        specimen.egg_seed = str(seed)
        self.egg = AstralEgg(str(uuid4()), specimen, self.cycles, schedule)
        self._record("incubate", f"Nurserie · Œuf astral {archetype} en incubation.", archetype=archetype)

    def hatch(self):
        egg = self.egg
        if egg is None or self.cycles < egg.ready_at:
            raise ValueError("Egg not ready")
        if egg.specimen.genome.family in self.masked_families:
            raise ValueError("Unavailable archetype")
        self.entities[egg.uid] = egg.specimen
        self.egg = None
        archetype = egg.specimen.genome.family
        self._record("hatch", f"Nurserie · Éclosion de {archetype}.", archetype=archetype, entity=egg.uid)
        return egg.uid

    def _living(self, uid):
        if reliquary.departed(self, uid):
            raise ValueError("Departed specimen")
        return self.entities[uid]

    def _echo_source(self, uid):
        # Conditions can change while a seal is stored, notably after a power cut.
        if not isinstance(uid, str) or uid not in self.entities:
            raise ValueError("Unknown echo source")
        source = self.entities[uid]
        if source.echo_of is not None:
            raise ValueError("Echo cannot be a source")
        if any(e.echo_of == uid for e in self.entities.values()):
            raise ValueError("Echo already restored")
        if not reliquary.departed(self, uid):
            if source.escaped or source.habitat is None or not self.power.get(source.habitat, True):
                raise ValueError("Powered habitat required")
            if source.genome.rig not in self.habitats.get(source.habitat, ()):
                raise ValueError("Incompatible habitat")
        if not any(row["id"] == source.genome.family for row in self.available_archetypes()):
            raise ValueError("Unavailable archetype")
        return source

    def attune(self, uid):
        if self.crypt is not None:
            raise ValueError("Seal already active")
        source = self._echo_source(uid)
        target = seal_target(source.genome.seed)
        self.crypt = {"source": uid, "rings": [0] * len(target), "target": target}
        self._record("attune", f"Crypte · Sceau lié à {source.genome.family}.", source=uid)

    def turn_ring(self, ring, step):
        if self.crypt is None:
            raise ValueError("No active seal")
        rings = self.crypt["rings"]
        if type(ring) is not int or not 0 <= ring < len(rings) or type(step) is not int or step not in (-1, 1):
            raise ValueError("Invalid ring turn")
        rings[ring] = (rings[ring] + step) % len(CRYPT["symbols"])

    def release_seal(self):
        if self.crypt is None:
            raise ValueError("No active seal")
        self._record("release_seal", "Crypte · Sceau libéré sans frais.", source=self.crypt["source"])
        self.crypt = None

    @property
    def seal_ready(self):
        return self.crypt is not None and self.crypt["rings"] == self.crypt["target"]

    def restore_echo(self):
        if self.crypt is None:
            raise ValueError("No active seal")
        if not self.seal_ready:
            raise ValueError("Misaligned seal")
        origin = self.crypt["source"]
        source = self._echo_source(origin)
        ingredients = CRYPT["ingredients"]
        if any(self.inventory.get(key, 0) < count for key, count in ingredients.items()):
            raise ValueError("Insufficient ingredients")

        # The immutable genome and current appearance survive. Everything learned,
        # collected or earned belongs solely to the original individual.
        uid = str(uuid4())
        echo = Entity(source.genome, anatomy=reliquary.appearance(self),
                      personality=source.personality, echo_of=origin)
        for key, count in ingredients.items():
            self.inventory[key] -= count
        self.entities[uid] = echo
        self.crypt = None
        self._record("restore_echo", f"Crypte · Écho {source.genome.family} restauré.",
                     source=origin, entity=uid)
        return uid

    def _destination(self, uid, habitat):
        if type(uid) is not str or uid not in self.entities:
            raise ValueError("Unknown specimen")
        entity = self._living(uid)
        if type(habitat) is not str or entity.genome.rig not in self.habitats.get(habitat, ()):
            raise ValueError("Incompatible habitat")
        if not self.power.get(habitat, True):
            raise ValueError("Habitat unpowered")
        if any(k != uid and e.habitat == habitat for k, e in self.entities.items()):
            raise ValueError("Habitat occupied")
        return entity

    def _mirror_subject(self, uid, room):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        entity = self._destination(uid, room)
        if entity.genome.family not in self.visible_families:
            raise ValueError("Unavailable archetype")
        return entity

    def mirror_open(self, uid, room):
        if self.mirror is not None:
            raise ValueError("Mirror reserved")
        self._mirror_subject(uid, room)
        self.mirror = {"uid": uid, "room": room, "stage": "scan", "prism": False,
                       "pulse": False, "step": 0, "mistakes": 0}
        self._record("mirror_open", "Sas des doubles · Destination réservée.", habitat=room, entity=uid)

    def _mirror_at(self, *stages):
        d = self.mirror
        if d is None or d["stage"] not in stages:
            raise ValueError("Wrong mirror stage")
        return self._mirror_subject(d["uid"], d["room"])

    def mirror_probe(self, probe):
        self._mirror_at("scan")
        if probe not in doubles.MIRROR["probes"]:
            raise ValueError("Invalid mirror probe")
        self.mirror[probe] = True

    def mirror_choose(self, side):
        entity = self._mirror_at("scan")
        d = self.mirror
        if type(side) is not int or side not in (0, 1):
            raise ValueError("Invalid mirror side")
        if not d["prism"] or not d["pulse"]:
            raise ValueError("Missing mirror readings")
        if side != doubles.evidence(entity.genome.seed)[0]:
            d["mistakes"] = min(doubles.MAX_MISTAKES, d["mistakes"] + 1)
            d["prism"] = d["pulse"] = False
            self._record("mirror_miss", "Sas des doubles · Imitation choisie. Reprenez les deux mesures.",
                         habitat=d["room"], entity=d["uid"])
            return False
        d["stage"] = "clear"
        self._record("mirror_clear", "Sas des doubles · Identité confirmée. Traversée autorisée.",
                     habitat=d["room"], entity=d["uid"], side=side)
        return True

    def mirror_flight(self):
        entity = self._mirror_at("clear")
        if entity.genome.rig != "flying" or "airlock" in self.mirror:
            raise ValueError("Wrong mirror stage")
        self.mirror["airlock"] = doubles.flight(0)

    def mirror_advance(self, expected=None):
        entity = self._mirror_at("clear", "crossing")
        d = self.mirror
        extended = "airlock" in d
        if extended and (type(expected) is not int or expected != d["step"]):
            raise ValueError("Wrong mirror stage")
        step = d["step"] + 1
        if step < (doubles.FLIGHT_STEPS if extended else doubles.MIRROR["steps"]):
            if extended:
                d["airlock"] = doubles.flight(step)
            d.update(stage="crossing", step=step)
            return step
        # The target is checked again on every advance. Until this commit the
        # original stays in its current place and cancellation needs no rollback.
        uid, room = d["uid"], d["room"]
        side = doubles.evidence(entity.genome.seed)[0]
        if entity.habitat != room:
            self._place(uid, entity, room)
        self.reports.setdefault(uid, {"room": room, "cycle": self.cycles,
                                      "mistakes": d["mistakes"], "side": side})
        message = ("Sas des ailes · Aller-retour terminé. Deux portes verrouillées." if extended else
                   "Sas des doubles · Imitation démasquée. Traversée terminée.")
        self._record("mirror_pass", message, habitat=room, entity=uid, side=side, mistakes=d["mistakes"])
        self.mirror = None
        return step

    def mirror_cancel(self):
        if self.expedition is not None:
            raise ValueError("Already exploring")
        if self.mirror is None:
            raise ValueError("Wrong mirror stage")
        self._record("mirror_cancel", "Sas des doubles · Réservation levée.",
                     habitat=self.mirror["room"], entity=self.mirror["uid"])
        self.mirror = None

    def transfer(self, uid, habitat):
        if self.mirror and (uid == self.mirror["uid"] or habitat == self.mirror["room"]):
            raise ValueError("Mirror reserved")
        self._place(uid, self._destination(uid, habitat), habitat)

    def tide_placed(self, uid):
        # The only ways out of a habitat are escape and recall. A recall
        # leaves a durable bond, so no additional save flag can go stale.
        e = self.entities[uid]
        return e.tide is not None and (e.habitat is not None or e.escaped or uid in self.bonds)

    def _place(self, uid, entity, habitat):
        if entity.tide and not self.tide_placed(uid):
            penalty = min(entity.tide["pollution"], 100 - entity.contamination)
            entity.contamination += penalty
            if penalty:
                self._record("tide_pollution", f"Première immersion · Contamination +{penalty}.",
                             entity=uid, habitat=habitat, contamination=penalty)
        if entity.escaped:
            self._record("recovery", "Spécimen reconfiné.", entity=uid, habitat=habitat)
        entity.habitat = habitat
        entity.escaped = False
        entity.behavior = "idle"
        entity.activity_until = 0

    def tick(self):
        self._advance_hour()

    def _advance_hour(self, duo=None):
        self.cycles += 1
        self._advance_patrol(duo)
        before_pulse = self._open_breaches()
        growth = self.wing["growth"]
        if self.wing["power"] and growth is not None and growth < WING["hours"]:
            self.wing["growth"] += 1
            if self.wing["growth"] == WING["hours"]:
                self._record("wing_ready", "Aile de verre · Orchidée de verre prête à récolter.")
        for order in self.orders:
            if order["arrival"] == self.cycles:
                self._record_order("arrival", order, "Livraison arrivée. Coffre à ouvrir.")
        if self.egg is not None and self.egg.ready_at == self.cycles:
            archetype = self.egg.specimen.genome.family
            self._record("egg_ready", f"Nurserie · Œuf {archetype} prêt à éclore.", archetype=archetype)
        for index in dreams.advance(self.dream, self.cycles):
            kind = self.dream["nests"][index]["kind"]
            self._record("dream_ready", f"Nid {index + 1} · Chrysalide prête à éclore · {dreams.NAMES[kind]}.",
                         nest=index, kind=kind)
        for index, plot in enumerate(self.plots):
            if plot is not None and plot["ready_at"] == self.cycles:
                kind = plot["kind"]
                self._record("ripe", f"{CROPS[kind]['name']} à récolter.", index=index, kind=kind)
        for habitat in self.habitats:
            self.outages[habitat] = 0 if self.power.get(habitat,True) else self.outages.get(habitat,0)+1
            if (self.outages[habitat] >= self._threshold(habitat, "backup")
                    and self._activate(habitat, "backup", "Relais de secours enclenché. Courant rétabli.")):
                self.power[habitat] = True
                self.outages[habitat] = 0
        for uid, entity in self.entities.items():
            if reliquary.departed(self, uid):
                continue
            if entity.habitat is not None and self.outages.get(entity.habitat,0) >= 3:
                self.events.append({"type":"escape","entity":uid,"habitat":entity.habitat})
                self._record("escape", "Évasion du spécimen.", habitat=entity.habitat, entity=uid)
                entity.habitat = None
                entity.escaped = True
            if entity.escaped:
                entity.behavior = "escaped"
                continue
            entity.cooldown = max(0,entity.cooldown-1)
            entity.age += 1
            powered = entity.habitat is not None and self.power.get(entity.habitat, True)
            sleeping = powered and entity.behavior == "sleeping" and self.cycles < entity.activity_until
            entity.energy = min(100, entity.energy + 2) if sleeping else max(0, entity.energy - 1)
            entity.satiety = max(0, entity.satiety - 1)
            entity.stimulation = max(0, entity.stimulation - (2 if entity.personality == "curious" else 1))
            if powered:
                entity.resident_cycles += 1
            if entity.habitat is not None:
                previous = before_pulse.get(uid, entity.contamination)
                entity.contamination = min(100,entity.contamination+1)
                if powered:
                    if (entity.satiety < self._threshold(entity.habitat, "feeder")
                            and self._activate(entity.habitat, "feeder", "Ration distribuée.", entity=uid)):
                        entity.interact("feed", self.cycles)
                    if (entity.contamination >= self._threshold(entity.habitat, "cleaner")
                            and self._activate(entity.habitat, "cleaner", "Purification automatique.", entity=uid)):
                        entity.clean()
                if previous < 60 <= entity.contamination:
                    self._record("contamination", "Contamination élevée. Nettoyage requis.", habitat=entity.habitat, entity=uid)
            neglected = entity.satiety < 25 or entity.stimulation < 25
            if neglected and entity.age % 10 == 0:
                entity.trust = max(0, entity.trust - 1)
            adverse = (neglected or entity.energy < 25 or entity.contamination >= 60
                       or (entity.habitat is not None and not powered))
            if entity.habitat in self.environment:
                from habitats import suitable
                adverse = adverse or not suitable(entity.genome.rig,self.environment[entity.habitat])
            entity.stress = max(0,min(100,entity.stress+(3 if adverse else -1)))
            if powered and entity.age % 10 == 0 and entity.energy >= 50 and entity.stress < 40 and entity.contamination < 60:
                entity.products = min(5,entity.products+1)
            entity.behavior = entity.choose_behavior(self.cycles)
        if self.journey:
            chapters.pulse(self)
        telephone.pulse(self)
        pearls.pulse(self)

    def care(self, uid):
        entity = self.entities[uid]
        if entity.habitat is None:
            raise ValueError("Transfer required")
        entity.energy = min(100,entity.energy+10)
        gain = 5 if self.equipped == "mirror" else 2
        entity.trust = min(100, entity.trust + gain)
        entity.stress = max(0,entity.stress-10)
        entity.memory = (entity.memory + ["care_received"])[-32:]

    def _check_relief(self):
        if self.scenario != "relief":
            if self.relief is not None:
                raise ValueError("Unexpected watch orders")
            return
        orders = self.relief
        if (type(orders) is not dict or orders.keys() != {"count", "outage", "scarce", "pending"}
                or type(orders["count"]) is not int or orders["count"] not in (2, 3)
                or type(orders["outage"]) is not bool or type(orders["scarce"]) is not bool
                or type(orders["pending"]) is not list):
            raise ValueError("Invalid watch orders")
        original = ["spectral", "physical", "Enclos des braises"][:orders["count"]]
        pending = orders["pending"]
        if (pending != [k for k in original if k in pending] or not set(original) <= self.habitats.keys()
                or len(pending) + self.sealed < len(original)
                or any(room not in self.breaches or self.breaches[room]["started"] != 0 for room in pending)):
            raise ValueError("Invalid watch objectives")

    def _check_transmissions(self):
        if type(self.transmissions) is not dict or not self.transmissions.keys() <= self.entities.keys():
            raise ValueError("Invalid inheritance record")
        loom.validate(self)
        for uid, record in self.transmissions.items():
            child = self.entities[uid]
            if child.genome.version == loom.VERSION:
                continue
            if (len(child.parents) != 2 or len(set(child.parents)) != 2
                    or any(p not in self.entities or p == uid for p in child.parents)
                    or type(record) is not dict or record.keys() != {"cycle", "traits"}
                    or type(record["cycle"]) is not int or not 0 <= record["cycle"] <= self.cycles
                    or type(record["traits"]) is not dict
                    or record["traits"].keys() != MODULES[child.genome.rig].keys()
                    or any(type(mask) is not int or mask not in (1, 2, 3) for mask in record["traits"].values())):
                raise ValueError("Invalid inheritance record")
            # A recorded contribution must be possible in that parent's history.
            original = child.anatomy.copy()
            for change in reversed(child.mutations):
                original[change["trait"]] = change["before"]
            for i, parent in enumerate(child.parents):
                donor = self.entities[parent]
                if donor.genome.rig != child.genome.rig:
                    raise ValueError("Invalid inheritance record")
                history = {(m["trait"], m["before"]) for m in donor.mutations}
                for trait, mask in record["traits"].items():
                    if mask & (1 << i) and donor.anatomy.get(trait) != original[trait] and (trait, original[trait]) not in history:
                        raise ValueError("Invalid inheritance record")

    def dump(self):
        data = asdict(self)
        # Old portable saves use exact canonical JSON. Absence of the ledger
        # conveys unknown origin, including for previously born hybrids.
        if self.journey is None:
            del data["journey"]
        if not self.masked_families:
            del data["masked_families"]
        if not self.content_filters:
            del data["content_filters"]
        if self.nacre is None:
            del data["nacre"]
        if self.armature is None:
            del data["armature"]
        if self.observatory is None:
            del data["observatory"]
        if self.exchange is None:
            del data["exchange"]
        if self.recital is None:
            del data["recital"]
        if not self.laurels:
            del data["laurels"]
        if self.rose is None:
            del data["rose"]
        if not self.figures:
            del data["figures"]
        if self.basket is None:
            del data["basket"]
        if not self.companions:
            del data["companions"]
        if self.duplex is None:
            del data["duplex"]
        if not self.passages:
            del data["passages"]
        if self.workbench is None:
            del data["workbench"]
        if self.mortar is None:
            del data["mortar"]
        if not self.voices:
            del data["voices"]
        if not self.plates:
            del data["plates"]
        if self.crate is None:
            del data["crate"]
        if not data["cargo"]:
            del data["cargo"]
        if self.flask is None:
            del data["flask"]
        if not self.spills:
            del data["spills"]
        if self.relief is None:
            del data["relief"]
        if not data["transmissions"]:
            del data["transmissions"]
        return json.dumps(data, sort_keys=True)

    @classmethod
    def load(cls,payload):
        d = json.loads(payload)
        if ("mirror" in d) != ("reports" in d):
            raise ValueError("Incomplete mirror save")
        # Dataclass defaults fill missing fields on old saves.
        d["entities"] = {uid: Entity.restore(row) for uid, row in d["entities"].items()}
        if d.get("egg") is not None:
            egg = d["egg"]
            egg["specimen"] = Entity.restore(egg["specimen"])
            d["egg"] = AstralEgg(**egg)
        if "power" not in d:
            d["power"] = dict.fromkeys(d["habitats"], True)
        if "cycles" not in d:
            d["cycles"] = max((e.age for e in d["entities"].values()), default=0)
        if isinstance(d.get("wing"), dict) and "scout" not in d["wing"]:
            d["wing"]["scout"] = new_scout()
        world = cls(**d)
        if not valid_masks(world.masked_families):
            raise ValueError("Invalid card mask")
        if not valid_filters(world.content_filters):
            raise ValueError("Invalid content filters")
        if world.cargo != []:
            world._check_cargo(world.cargo)
        world._check_transmissions()
        world._check_relief()
        for units in world.devices.values():
            for device, unit in units.items():
                if "threshold" in unit:
                    validate_threshold(device, unit["threshold"])
        dreams.validate(world)
        retort.validate(world.workbench, world.cycles)
        brewing.validate(world)
        rose.validate(world)
        recital.validate(world)
        telephone.validate(world)
        observatory.validate(world)
        armature.validate(world)
        pearls.validate(world)
        doubles.validate(world)
        reliquary.validate(world)
        witnesses.validate(world)
        mortar.validate(world.mortar)
        crossroads.validate(world, REALMS)
        if not valid_wing(world.wing, world.cycles):
            raise ValueError("Invalid glass wing")
        if world.crate is not None and not gantry.valid(world, world.crate):
            raise ValueError("Invalid landing")
        if (type(world.bonds) is not dict or not world.bonds.keys() <= world.entities.keys()
                or any(not bonds.valid_record(record, world.entities[uid], world.cycles)
                       for uid, record in world.bonds.items())):
            raise ValueError("Invalid bond")
        duplex.validate(world)
        companions.validate(world)
        fireflies.validate(world)
        chapters.validate(world)
        return world
