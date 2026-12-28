"""Local, stateless HTTP adapter for the browser game and Python simulation."""
import argparse
import base64
import csv
import hmac
import json
import os
import re
import secrets
import sys
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

WEB = Path(__file__).resolve().parent
DATA = WEB.parent / "data"
# The prototype uses sibling imports, as when running prototype/cli.py.
sys.path.insert(0, str(WEB.parent / "prototype"))
from alchemy import RECIPES, experimental_recipes
from anatomy import MODULES
from astral import ASTRAL
from tide import TIDE
from dream import DREAM
from cli import G, new_world
from economy import BUILD_COST
from estate import (
    BREACH, CROPS, CRYPT, DELIVERY, DEVICES, EGGS, RELICS,
    breach_status, clock, market_offers, order_status, plot_status,
)
from habitats import KEYS, defaults
from mirror import MIRROR, status as mirror_status
from packs import FILTERS, collections, manifest
from power_profiles import resolve_powers
from wing import WING
import loom
import reliquary
import witnesses
import crossroads
import duplex
import companions
import chapters
import fireflies
import gantry
import rose
import retort
import recital
import telephone
import observatory
import armature
import nacre
from world import BYPRODUCTS, EXPEDITION_BONUS, REALMS, World

STARTER = {
    "MIN-001": 5, "MIN-002": 3, "LIQ-001": 3, "LIQ-002": 3,
    "LIQ-003": 5, "ANA-001": 3, "POU-004": 3, "ORG-002": 3,
}
MAX_BODY = 2 * 1024 * 1024
# Powers depend only on the frozen genome and the catalog, and otherwise
# require re-reading two CSV files per entity on every simulation step.
powers = lru_cache(maxsize=512)(resolve_powers)


def catalog():
    def rows(name):
        with (DATA / name).open(encoding="utf-8", newline="") as stream:
            return list(csv.DictReader(stream))

    recipes = {**RECIPES, **experimental_recipes()}
    return {
        "ingredients": rows("ingredients/index.csv"),
        "creatures": rows("creatures/index.csv"),
        "abilities": rows("abilities/catalog.csv"),
        "recipes": [dict(row, id=key) for key, row in recipes.items()],
        "byproducts": BYPRODUCTS,
        "rigs": json.loads((DATA / "creatures/rig_profiles.json").read_text("utf-8")),
        "profiles": json.loads((DATA / "ingredients/profiles.json").read_text("utf-8")),
        "packs": list(manifest().values()),
        "filters": FILTERS,
        "collections": collections(),
        "chapters": chapters.library(),
        "basket": fireflies.RULES,
        "retort": retort.patterns(),
        "rose": rose.RULES,
        "carillon": recital.rules(),
        "telephone": telephone.rules(),
        "observatory": observatory.rules(),
        "nacre": nacre.rules(),
        "armature": armature.rules(),
        "gantry": gantry.METRICS,
        "market": market_offers(),
        "delivery": DELIVERY,
        "modules": MODULES,
        "loom": {"cost": loom.GEL, "version": loom.VERSION, "extra": loom.EXTRA},
        "buildCosts": BUILD_COST,
        "habitatDefaults": {rig: defaults(rig) for rig in MODULES},
        "realms": REALMS,
        "expeditionBonus": EXPEDITION_BONUS,
        "crops": CROPS,
        "devices": DEVICES,
        "relics": RELICS,
        "eggs": EGGS,
        "crypt": CRYPT,
        "breach": BREACH,
        "wing": WING,
        "astral": ASTRAL,
        "tide": TIDE,
        "dream": DREAM,
        "mirror": MIRROR,
    }


class ActionError(Exception):
    """A message safe to display in the game's interface."""


def local_key(path):
    """Keep the signing key across restarts, outside the static file tree."""
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        key = path.read_bytes()
        if len(key) != 32:
            raise RuntimeError("Clé locale de sauvegarde endommagée.")
        return key
    with os.fdopen(fd, "wb") as stream:
        key = secrets.token_bytes(32)
        stream.write(key)
    return key


def signature(key, payload):
    return hmac.digest(key, payload.encode("ascii"), "sha256").hex()


def restore(key, save):
    # Authenticate before deserialization. Never accept the browser's state
    # projection as simulation input (in particular, seeds exceed 53 bits).
    if isinstance(save, str) and save.isascii():
        payload, _, tag = save.partition(".")
        if payload.startswith("v1:") and hmac.compare_digest(signature(key, payload), tag):
            try:
                return World.load(base64.urlsafe_b64decode(payload[3:]))
            except ValueError as exc:
                raise ActionError("Sauvegarde incompatible ou endommagée.") from exc
    raise ActionError("Sauvegarde invalide ou créée sur un autre serveur.")


def snapshot(key, world, result):
    # Bound rolling history on long-running sessions. Identity and genealogy
    # are kept independently of this log.
    world.events = world.events[-256:]
    raw = world.dump().encode("utf-8")
    payload = "v1:" + base64.urlsafe_b64encode(raw).decode("ascii")
    if len(payload) > MAX_BODY - 65536:
        raise ActionError("Limite de taille de la sauvegarde atteinte.")
    state = json.loads(raw)
    state["active_packs"] = world.active_packs
    enabled = world.visible_families
    hidden = {uid for uid, e in world.entities.items() if e.genome.family not in enabled}
    # Signed save and genealogy retain their original data. Redact only
    # the material prepared for the current view, including old notices.
    for notice in state["incidents"]:
        if ((type(notice.get("archetype")) is str and notice["archetype"] not in enabled)
                or any(type(notice.get(k)) is str and notice[k] in hidden for k in ("entity", "source"))):
            notice["message"] = "Dossier masqué · Le résident est conservé."
    state["contracts"] = world.contracts()
    if world.journey:
        state["legacy"] = chapters.report(world, state["contracts"])
    state["walkers"] = companions.paths(world)
    state["nacre"] = nacre.view(world)
    state.pop("armature", None)
    forge = armature.view(world)
    if forge is not None:
        state["armature"] = forge
    state.pop("observatory", None)
    museum = observatory.view(world)
    if museum is not None:
        state["observatory"] = museum
    state.pop("exchange", None)
    board = telephone.view(world)
    if board is not None:
        state["exchange"] = board
    if world.recital:
        state["recital"] = recital.view(world)
    if world.rose:
        state["blockedRose"] = rose.suspended(world)
    trail = fireflies.panel(world)
    if trail is None:
        state.pop("basket", None)
    else:
        state["trail"] = trail
    if world.expedition and "fork" in world.expedition:
        state["crossing"] = crossroads.panel(world)
    state["expeditionBonus"] = world.expedition_bonus
    state["clock"] = clock(world.cycles)
    state["plots"] = [plot_status(plot, world.cycles) for plot in world.plots]
    state["orders"] = [order_status(order, world.cycles) for order in world.orders]
    state["breaches"] = {room: breach_status(b, world.cycles) for room, b in world.breaches.items()}
    state["egg"] = world.egg.status(world.cycles) if world.egg else None
    state["hatches"] = world.hatches
    state["patrolQueue"], state["patrolAssist"] = world.patrol_plan(world.cycles)
    if state["crypt"] is not None:
        state["crypt"]["ready"] = world.seal_ready
        if world.crypt["source"] in world.plates and world.crypt["source"] not in hidden:
            state["crypt"]["appearance"] = reliquary.appearance(world)
    if world.mirror is not None:
        seed = world.entities[world.mirror["uid"]].genome.seed
        state["mirror"] = mirror_status(world.mirror, seed)
    del state["bonds"]
    for uid, entity in state["entities"].items():
        entity["bond"] = world.bond_status(uid)
        entity["tidePlaced"] = world.tide_placed(uid)
        entity["genome"]["seed"] = str(entity["genome"]["seed"])
        entity["powers"] = powers(world.entities[uid].genome)
        entity["ability"] = world.ability(uid)
        entity["rehearsal"] = recital.blocked(world, uid)
    return {"save": payload + "." + signature(key, payload), "state": state, "result": result}


ERRORS = {
    "Invalid testament": "Vérifiez les clauses du testament et la silhouette choisie.",
    "Closed reserves": "Le réassort libre est réservé au bac à sable et au mode créatif.",
    "Closed testament": "Cette lettre est déjà ouverte ou attend le chapitre précédent.",
    "Unfinished testament": "Terminez cet objectif avant de lever le sceau.",
    "Closed studio": "Le cabinet de sculpture est réservé au mode créatif.",
    "Closed model": "Le cabinet a changé. Vérifiez le dernier modèle.",
    "Invalid model seed": "Entrez une graine positive ou nulle sur 64 bits.",
    "Invalid collection preset": "Cette sélection de packs n’existe pas.",
    "Invalid card mask": "Vérifiez la fiche à masquer.",
    "Foundry closed": "Ce plan est masqué. Rétablissez sa fiche ou choisissez un autre assemblage.",
    "Stale winding": "Le montage a changé. Vérifiez la position des pièces.",
    "Still waters": "Vérifiez les cellules, les fiches et le repos de chaque résident.",
    "Stale tide": "La chambre a changé. Vérifiez le dernier mouvement.",
    "Invalid surge": "Le passage est bloqué. Modifiez la direction ou la goutte.",
    "Invalid pearl record": "Les courants de cette chambre sont incompatibles.",
    "Changed pearl imprint": "Un résident a changé. Reprenez l’empreinte au début.",
    "Unavailable current": "Ce couple de formes ne permet pas cette transformation.",
    "Tide table busy": "Achevez ou quittez le courant en cours.",
    "Pearl gates closed": "Guidez chaque goutte à sa destination.",
    "Pearl fee": "Certains ingrédients de la chambre manquent en réserve.",
    "Invalid armature": "Vérifiez le module et l’emplacement choisis.",
    "Incomplete winding": "Le courant doit traverser les quatre pièces.",
    "Invalid observatory": "Vérifiez les réglages de la lunette et les empreintes choisies.",
    "Stale lens": "Le musée a déjà enregistré ce geste.",
    "Closed observatory": "Le musée est fermé. Vérifiez les filtres et les visiteurs disponibles.",
    "Defocused lens": "Alignez les trois repères avant de fixer le signal.",
    "Wrong impressions": "Vérifiez la rareté et l’ordre des empreintes.",
    "Invalid exchange": "Vérifiez les touches et la position du combiné.",
    "Stale exchange": "La ligne a changé depuis ce geste.",
    "Silent exchange": "Correspondant indisponible. Vérifiez le pack, le filtre et la fréquence.",
    "Invalid retort": "Examinez la charge, les deux robinets et la position des leviers.",
    "Stale retort": "Le laboratoire a déjà enregistré ce geste.",
    "Reverse paddle": "Au trait de cuivre, inversez le sens du courant.",
    "Wrong pin": "Cette agrafe est verrouillée. Suivez les signes du plan.",
    "Off pressure": "Placez l’aiguille dans la zone dorée avant de purger.",
    "Empty siphon": "Versez une mesure d’ichor dans la Verrière et reprenez la fiole.",
    "Open receiver": "Le soutirage a commencé. Finissez de vider la cuve.",
    "Invalid carillon": "Vérifiez la cloche, le geste et la réserve de souffle.",
    "Occupied carillon": "Terminez ou rangez la partition en cours.",
    "Laurel earned": "Ce laurier est déjà acquis. Choisissez la répétition.",
    "Closed carillon": "Il faut un résident libre dans un habitat compatible, alimenté et sans faille.",
    "Tired ringer": "Attendez la fin du repos. Surveillez aussi la faim, la tension et l’énergie.",
    "Stale recital": "La partition a avancé. Vérifiez le numéro du prochain temps.",
    "Invalid trail": "Choisissez un objet libre sur le bureau.",
    "Stale trail": "La piste a changé. Regardez le panier avant de rejouer.",
    "Basket resting": "Laissez les lucioles se reposer entre deux sorties.",
    "Closed basket": "La mascotte doit être libre dans une cellule compatible, alimentée et sans faille.",
    "Tired mascot": "Nourrissez ou reposez la mascotte avant la sortie.",
    "Incomplete trail": "Retrouvez les trois lucioles avant de choisir une tâche.",
    "Clean house": "Les cellules accessibles sont propres.",
    "Full garden": "Libérez une jardinière avant de semer l’aster.",
    "Invalid encounter": "Choisissez deux résidents différents et un geste pour chacun.",
    "Closed path": "Les deux résidents ont besoin d’une cellule compatible, alimentée et sans faille.",
    "Old encounter": "L’heure a changé. Vérifiez la posture des deux résidents.",
    "Resting companions": "Laissez les résidents se reposer entre deux rencontres.",
    "Invalid testimony": "Composez la réponse avec les deux signes des témoins.",
    "No apparition": "Aucune silhouette dans cette travée.",
    "Already engraved": "Une empreinte est déjà gravée pour ce résident.",
    "Living donor required": "Gravez d’abord l’empreinte d’un résident de la demeure.",
    "Unsafe departure": "Scellez la faille de la cellule avant le départ.",
    "Invalid imprint": "Choisissez l’empreinte gravée ou la dernière apparence.",
    "Departed specimen": "Ce résident a quitté la demeure. Sa lignée reste consultable.",
    "Unknown specimen": "Sélectionnez un spécimen de la demeure.",
    "Mirror reserved": "Terminez la traversée ou annulez la réservation au Sas des doubles.",
    "Wrong mirror stage": "Cette étape du sas est indisponible.",
    "Invalid mirror probe": "Choisissez le prisme ou le pouls.",
    "Invalid mirror side": "Désignez le véritable spécimen à gauche ou à droite.",
    "Missing mirror readings": "Relevez les deux indices avant de désigner le véritable spécimen.",
    "Invalid dream nest": "Choisissez l’un des trois nids.",
    "Invalid dream prism": "Choisissez l’une des trois positions du prisme.",
    "Invalid dream kind": "Choisissez Lune, Soleil ou Étoile.",
    "Occupied dream nest": "Ce nid abrite déjà une chrysalide.",
    "Missing dream ingredients": "Il faut une chitine évolutive et un gel morphogène pour tisser la chrysalide.",
    "Dream not ready": "Attendez que la chrysalide ait reçu ses trois lumières.",
    "Invalid tide dose": "Versez entre 20 et 80 ml d’ichor.",
    "Invalid tide turns": "Mélangez de zéro à huit tours complets.",
    "Invalid tide trace": "Fermez le trait en anneau, en huit ou en trèfle.",
    "Missing tide catalyst": "Il manque une obsidienne spectrale.",
    "Invalid astral liquid": "Choisissez l’ichor primordial ou l’essence ectoplasmique.",
    "Invalid astral dose": "Versez une dose entière de 20 à 100 ml.",
    "Invalid astral path": "Tracez la couronne dans le cadre avec 5 à 300 points.",
    "Incomplete astral crown": "Passez par les cinq jalons dans l’ordre, dans un sens ou dans l’autre.",
    "Missing astral crystal": "Il manque un cristal abyssal.",
    "Missing astral vial": "Le fond de fiole ne suffit pas. Procurez-vous un flacon du liquide choisi.",
    "Unknown bond partner": "Choisissez un spécimen de la demeure.",
    "Duet pending": "Une invitation attend encore une réponse. Terminez-la ou annulez-la.",
    "Stale duet": "Cette invitation n’est plus valable. Écoutez le résident et recommencez.",
    "Duet crystal missing": "Un cristal abyssal est nécessaire pour unir les deux voix.",
    "Invalid charm": "Choisissez la lune, la plume ou le soleil.",
    "Stale offering": "Cette demande a changé. Écoutez le nouveau murmure.",
    "Bond already charged": "Le lien est complet. Gardez le rappel pour une évasion.",
    "Not escaped": "Seul un spécimen en fuite peut être rappelé au cercle.",
    "Recall not charged": "Le rappel de ce spécimen n’est pas chargé.",
    "Unknown wing room": "Choisissez une pièce de l’aile de verre.",
    "Invalid wing slot": "Choisissez l’une des neuf cases du plan.",
    "Fixed wing gate": "Le sas doit rester en place.",
    "Unchanged wing slot": "Cette pièce occupe déjà la case choisie.",
    "Disconnected wing": "Gardez un chemin vers le sas. Les pièces doivent partager un mur.",
    "Wing room not adjacent": "Passez par une pièce voisine reliée par une porte.",
    "Reach wing gate": "Rejoignez le sas pour changer l’alimentation.",
    "Reach wing store": "Rejoignez la réserve de l’aile pour prendre une graine.",
    "Reach wing dome": "Rejoignez le vivarium de l’aile.",
    "Wing unpowered": "Rétablissez le courant depuis le sas.",
    "Changed alert": "Cette alerte a changé. Vérifiez la file de garde.",
    "Unavailable duo": "Activez la ronde et le renfort, puis vérifiez le courant.",
    "Missing support crystal": "Éclat a besoin d’un cristal abyssal.",
    "Invalid patrol setting": "Choisissez de lancer ou de suspendre la ronde de Myr.",
    "Already carrying wing seed": "Vous transportez déjà une graine.",
    "Wing planter occupied": "Récoltez d’abord l’orchidée du vivarium.",
    "Missing wing seed": "Prenez une graine dans la réserve de l’aile.",
    "Wing flower not ready": "Aucune orchidée n’est prête à récolter.",
    "Breach already active": "Scellez la faille de cette cellule avant de lancer une autre expérience.",
    "Breach requires resident": "Transférez un résident dans cette cellule avant de lancer l’expérience.",
    "No active breach": "Aucune faille active dans cette cellule.",
    "Breach already isolated": "Faille déjà isolée. Activez les trois symboles du sceau.",
    "Isolate breach first": "Isolez la faille avant d’activer les symboles.",
    "Invalid breach symbol": "Choisissez l’un des six symboles du sceau.",
    "Occupied wing lab": "Quittez la verrière et attendez la sortie de Myr.",
    "Occupied wing slot": "Choisissez un socle libre pour la verrière.",
    "Lift the case": "Reprenez la caisse ou renvoyez-la au comptoir avant de poursuivre.",
    "Out of reach": "Approchez-vous de la caisse pour la reprendre.",
    "Invalid landing": "La caisse doit rester sur une passerelle ou dans une pièce reliée.",
    "Invalid cargo": "Réunissez deux ou trois lots livrés, encore fermés.",
    "Already carrying": "Votre caisse est en route vers la réserve.",
    "No crossing": "Rejoignez le carrefour avant de toucher aux feux.",
    "Stale lever": "Cette poignée a déjà tourné. Vérifiez la constellation.",
    "Already sworn": "Le serment désigne déjà un pont.",
    "Invalid lever": "Cette poignée ne répond plus.",
    "Locked causeway": "Ce passage est scellé.",
    "Stale mill": "Le plateau a changé. Reprenez le geste à sa nouvelle position.",
    "Invalid mill load": "Placez un à trois crocs dans le mortier vide.",
    "Invalid mill stroke": "Accompagnez le pilon jusqu’à la butée.",
    "Empty mill": "Posez un croc sur le plateau du mortier.",
    "Incomplete mill": "Terminez les quatre passes avant de recueillir la cendre.",
    "Unavailable flask": "Il faut une fiole fermée et les mains libres.",
    "Pick up flask": "Ramassez d’abord la fiole.",
    "Invalid pour": "Vérifiez le volume restant dans la fiole.",
    "Invalid order quantity": "Commandez entre 1 et 10 unités par lot.",
    "Unknown order ingredient": "Cet ingrédient ne figure pas au marché.",
    "Duplicate order": "Une commande de cet ingrédient est déjà en cours.",
    "Delivery slots full": "Les trois emplacements sont occupés. Rangez un lot ou annulez une commande.",
    "Unknown order": "Commande introuvable ou déjà terminée.",
    "Already delivered": "Ce coffre est arrivé. Vous ne pouvez plus annuler la commande.",
    "Still in transit": "Attendez l’arrivée du coffre avant de l’ouvrir.",
    "Already opened": "Ce coffre est déjà ouvert.",
    "Unopened order": "Ouvrez le coffre avant de ranger son contenu.",
    "Unknown echo source": "Sélectionnez un résident de la demeure.",
    "Echo cannot be a source": "Un écho ne peut pas servir d’origine à un autre écho.",
    "Echo already restored": "Ce spécimen possède déjà un écho.",
    "Seal already active": "Libérez le sceau actuel avant de choisir un autre résident.",
    "No active seal": "Aucun sceau actif dans la crypte.",
    "Invalid ring turn": "Tournez l’un des trois anneaux d’un cran vers la gauche ou la droite.",
    "Misaligned seal": "Alignez les trois anneaux sur les symboles du sceau.",
    "Nursery occupied": "Un œuf est déjà dans la nurserie.",
    "Unknown astral egg": "Cette espèce ne possède pas d’œuf astral.",
    "Invalid egg seed": "La graine doit être un nombre entier sur 64 bits.",
    "Egg not ready": "Aucun œuf n’est prêt à éclore.",
    "Invalid relic": "Relique inconnue.",
    "Already crafted": "Cette relique a déjà été fabriquée.",
    "Unowned relic": "Fabriquez cette relique avant de l’équiper.",
    "Invalid planter": "Jardinière inconnue.",
    "Occupied planter": "Récoltez cette jardinière avant de semer à nouveau.",
    "Invalid crop": "Variété inconnue.",
    "Not ready to reap": "Aucune floraison prête à récolter dans cette jardinière.",
    "Invalid device": "Automate inconnu.",
    "Already installed": "Cet automate est déjà installé dans cet habitat.",
    "Invalid device setting": "Installez cet automate avant de le régler.",
    "Invalid device threshold": "Choisissez un seuil proposé par cet automate.",
    "Already exploring": "Revenez à la demeure avant de repartir.",
    "Unknown realm": "Dimension inconnue.",
    "No expedition": "Aucune expédition en cours.",
    "Unknown node": "Point de prélèvement inconnu.",
    "Already collected": "Prélèvement déjà effectué.",
    "Contract unavailable": "Contrat inconnu, incomplet ou déjà récompensé.",
    "Invalid name": "Utilisez au plus 32 lettres, chiffres, espaces, apostrophes ou tirets.",
    "Invalid note": "Saisissez une note en texte simple de 500 caractères maximum.",
    "Too tired to play": "Laissez le spécimen se reposer. Il faut 10 points d’énergie pour jouer.",
    "Invalid habitat": "Nom d’habitat déjà pris ou type incompatible.",
    "Insufficient credits": "Crédits insuffisants.",
    "Specialized habitat required": "Un habitat spécialisé est nécessaire.",
    "Invalid environmental indices": "Réglez chaque indice entre 0 et 100.",
    "Invalid content filters": "Filtre de contenu inconnu.",
    "Invalid pack setting": "Pack inconnu.",
    "Required pack": "Ce pack est indispensable.",
    "Missing dependency": "Activez d’abord les packs requis.",
    "Invalid recipe or batch count": "Recette ou nombre de lots invalide.",
    "Insufficient ingredients": "Ingrédients insuffisants pour cette préparation.",
    "Insufficient credits or market stock": "Crédits ou stock du marchand insuffisants.",
    "Insufficient inventory": "Stock insuffisant dans la réserve.",
    "Powered habitat required": "Placez le spécimen dans un habitat alimenté.",
    "Ability unavailable": "Pouvoir indisponible. Vérifiez le délai, l’énergie et le stress.",
    "Two distinct donors and integer seed required": "Sélectionnez deux donneurs distincts.",
    "Incompatible donor rigs": "Les donneurs doivent partager la même morphologie.",
    "Moved loom": "Un parent a changé. Reprenez le tissage avec ses traits actuels.",
    "Invalid loom": "Vérifiez les deux parents et les fils de chaque trait.",
    "Three morphogenic gel units required": "Trois gels sont nécessaires pour tisser la lignée.",
    "Donors not ready": "Vérifiez les habitats, l’énergie et le stress des deux donneurs.",
    "Two morphogenic gel units required": "Deux unités de gel morphogène sont nécessaires.",
    "Stable habitat required": "Un habitat stable et alimenté est nécessaire.",
    "Specimen not ready": "Le spécimen doit récupérer avant de muter.",
    "Invalid or unchanged trait": "Ce trait est incompatible ou déjà présent.",
    "Morphogenic gel required": "Une unité de gel morphogène est nécessaire.",
    "No available byproduct": "Aucun produit à récolter pour le moment.",
    "Unknown habitat": "Habitat inconnu.",
    "Invalid habitat or power state": "Habitat ou alimentation invalide.",
    "Invalid rose": "Examinez les six pierres, les godets et les liaisons.",
    "Off rose": "Le tracé doit rester sur le disque et les pierres dans la couronne.",
    "Rose seed": "Choisissez une graine entière sur 64 bits.",
    "Rose overlap": "Laissez de la place entre les pierres.",
    "Rose order": "Touchez les quatre pierres intérieures une fois, puis le Sceau et l’Origine.",
    "Crossed stone": "Un trait passe par une troisième pierre. Contournez-la.",
    "Long rose": "Le détour est trop long. Rapprochez le trait de sa corde.",
    "Rose target": "La cible doit correspondre au secteur de la pierre de Forme.",
    "Open rose": "Fermez le circuit en revenant à l’Origine.",
    "Empty rose": "Ajoutez une mesure à l’un des godets.",
    "Empty plane": "Aucun résident de ce secteur. Reprenez vos mesures et changez de secteur.",
    "Moved rose": "Ce battement a déjà été joué ou le cercle a changé.",
    "Occupied rose": "Terminez ou libérez le cercle en attente.",
    "Hidden rose": "Un thème est suspendu. Réactivez-le ou récupérez vos ingrédients.",
    "Known rose": "Suivez les deux battements de la recette.",
    "Invalid graph or seed": "Vérifiez les trois glyphes et la graine.",
    "Invalid ingredient mixture": "Choisissez des ingrédients valides en quantité positive.",
    "Unavailable archetype": "Archétype inconnu ou pack désactivé.",
    "Insufficient stock": "Ingrédients insuffisants dans la réserve.",
    "Habitat unpowered": "Rétablissez l’alimentation avant le transfert.",
    "Incompatible habitat": "Cet habitat ne convient pas à cette morphologie.",
    "Habitat occupied": "Cet habitat abrite déjà un spécimen.",
    "Transfer required": "Transférez le spécimen dans un habitat avant de le soigner.",
}


def perform(world, action, args):
    # Only expose explicit operations. Payment and catalog flags are always
    # set here, never supplied by a caller.
    if action == "load":
        return None
    if action == "available_archetypes":
        return world.available_archetypes()
    if action == "collect":
        return world.collect(args["index"])
    if action == "return":
        return world.return_home()
    if action == "claim":
        return world.claim(args["id"])
    if action == "tick":
        count = args.get("count", 1)
        if type(count) is not int or not 1 <= count <= 100:
            raise ActionError("Avancez de 1 à 100 cycles.")
        for _ in range(count):
            world.tick()
        return count
    if world.expedition is not None and action not in ("ability", "power_profile", "crossing"):
        raise ActionError("Revenez à la demeure pour effectuer cette action.")
    if action == "unseal":
        return chapters.claim(world, args["index"])
    if action == "replenish":
        return chapters.replenish(world)
    if action == "imprint":
        return chapters.imprint(world, args)
    if action == "pearl_begin":
        return nacre.start(world, args["revision"], args["kind"], args["members"],
                           args["choice"], args["course"])
    if action == "pearl_step":
        return nacre.act(world, args["revision"], args["move"], args.get("value"))
    if action == "fit_machine":
        return armature.operate(world, args["revision"], args["move"], args["value"])
    if action == "ignite_machine":
        return armature.ignite(world, args["revision"])
    if action == "observe_sky":
        return observatory.advance(world, args["revision"], args["move"], args.get("value"))
    if action == "parallax":
        return observatory.cross(world, args["revision"], args["family"])
    if action == "exchange":
        return telephone.turn(world, args["revision"], args["move"], args.get("value"), args.get("family"))
    if action == "invite":
        return telephone.invite(world, args["revision"], args["family"])
    if action == "chime_begin":
        return recital.open_score(world, args.get("uid"), args.get("family"), args.get("study"),
                                  args["stage"], args["live"])
    if action == "chime_step":
        return recital.act(world, args["key"], args["turn"], args["move"])
    if action == "rose_arm":
        return rose.arm(world, args.get("plan"), args.get("source"))
    if action == "rose_step":
        return rose.step(world, args["token"], args["position"], args["move"])
    if action == "depart":
        return world.depart(args["theme"], forks=args.get("forks", False))
    if action == "crossing":
        return crossroads.touch(world, args["move"], args["key"], args["turns"])
    if action == "mirror_open":
        return world.mirror_open(args["uid"], args["room"])
    if action == "mirror_probe":
        return world.mirror_probe(args["probe"])
    if action == "mirror_choose":
        return world.mirror_choose(args["side"])
    if action == "mirror_flight":
        return world.mirror_flight()
    if action == "mirror_advance":
        return world.mirror_advance(args.get("expected"))
    if action == "mirror_cancel":
        return world.mirror_cancel()
    if action == "basket_begin":
        return fireflies.begin(world, args["uid"], args["serial"])
    if action == "basket_search":
        return fireflies.search(world, args["serial"], args["step"], args["site"])
    if action == "basket_finish":
        return fireflies.finish(world, args["serial"], args["step"], args["job"])
    if action == "basket_cancel":
        return fireflies.cancel(world, args["serial"], args["step"])
    if action == "meet":
        return companions.meet(world, args["members"], args["gestures"], args["cycle"])
    if action == "duplex_begin":
        return duplex.begin(world, args["uid"], args["step"], args["charm"])
    if action == "duplex_cancel":
        return duplex.cancel(world, args["ticket"])
    if action == "duplex_answer":
        return duplex.answer(world, args["ticket"], args["need"])
    if action == "offer":
        return world.offer(args["uid"], args["charm"], args["step"])
    if action == "recall":
        return world.recall(args["uid"])
    if action == "wing_move":
        return world.wing_move(args["room"], args["slot"])
    if action == "wing_remove_lab":
        return world.wing_remove_lab()
    if action == "wing_walk":
        return world.wing_walk(args["room"])
    if action == "wing_power":
        return world.wing_power()
    if action == "wing_patrol":
        return world.wing_patrol(args["enabled"])
    if action == "wing_duet":
        return world.wing_duet(args["room"], args["deadline"])
    if action == "wing_orders":
        return world.wing_orders(args["priority"], args["support"])
    if action == "wing_seed":
        return world.wing_seed()
    if action == "wing_plant":
        return world.wing_plant()
    if action == "wing_harvest":
        return world.wing_harvest()
    if action == "start_breach":
        return world.start_breach(args["habitat"])
    if action == "answer_voice":
        return witnesses.answer(world, args["aisle"], args["symbol"])
    if action == "isolate_breach":
        return world.isolate_breach(args["habitat"])
    if action == "press_symbol":
        return world.press_symbol(args["habitat"], args["symbol"])
    if action == "attune":
        return world.attune(args["uid"])
    if action == "engrave":
        return reliquary.archive(world, args["uid"])
    if action == "farewell":
        return reliquary.release(world, args["uid"])
    if action == "imprint":
        return reliquary.select(world, args["uid"], args["version"])
    if action == "turn_ring":
        return world.turn_ring(args["ring"], args["step"])
    if action == "release_seal":
        return world.release_seal()
    if action == "restore_echo":
        return world.restore_echo()
    if action == "craft_relic":
        return world.craft_relic(args["id"])
    if action == "equip_relic":
        return world.equip_relic(args["id"])
    if action == "sow":
        return world.sow(args["index"], args["kind"])
    if action == "reap":
        return world.reap(args["index"])
    if action == "install":
        return world.install(args["habitat"], args["device"])
    if action == "set_device":
        return world.set_device(args["habitat"], args["device"], args["enabled"])
    if action == "set_threshold":
        return world.set_threshold(args["habitat"], args["device"], args["threshold"])
    if action == "rename":
        return world.rename(args["uid"], args["name"])
    if action == "annotate":
        return world.annotate(args["uid"], args["note"])
    if action in ("feed", "play", "rest"):
        return world.interact(args["uid"], action)
    if action == "unlock_market":
        return world.unlock_market()
    if action == "hatch":
        return world.hatch()
    if action == "dream_turn":
        return world.dream_turn(args["prism"])
    if action == "dream_hatch":
        return world.dream_hatch(args["index"])
    if action in ("summon", "hybridize", "weave", "incubate", "distill", "tide_cast", "dream_weave"):
        seed = args.get("seed")
        if isinstance(seed, str) and re.fullmatch(r"-?[0-9]{1,20}", seed):
            seed = int(seed)
        if type(seed) is not int or not -(2**63) <= seed < 2**64:
            raise ActionError("La graine doit être un nombre entier sur 64 bits.")
        if action == "weave":
            return world.weave(args["first"], args["second"], seed, args["root"], args["choices"], args["cuts"])
        if action == "hybridize":
            return world.hybridize(args["first"], args["second"], seed)
        if action == "incubate":
            return world.incubate(args["archetype"], seed)
        if action == "dream_weave":
            return world.dream_weave(args["index"], args["kind"], seed)
        if action == "tide_cast":
            return world.tide_cast(args["ichor"], args["turns"], args["path"], seed)
        if action == "distill":
            return world.distill(args["liquid"], args["dose"], args["path"], seed)
        ingredients = args["ingredients"]
        glyphs = args.get("glyphs", G)
        if not isinstance(ingredients, dict) or not isinstance(glyphs, list):
            raise ActionError("Vérifiez les ingrédients et les glyphes du cercle.")
        return world.summon(glyphs, ingredients, seed, experimental=True,
                            archetype=args.get("archetype"))
    if action == "retort":
        return retort.turn(world, args["recipe"], args["revision"], args["move"],
                           args.get("part"), args.get("amount"))
    if action == "mill":
        from mortar import turn
        return turn(world, args["move"], args["version"], args.get("amount"))
    if action == "handle_flask":
        from brewing import handle_flask
        return handle_flask(world, args["move"], args.get("liquid"), args.get("ml"))
    if action == "order_group":
        return world.order_group(args["items"])
    if action == "carry_orders":
        return world.carry_orders(args["ids"])
    if action == "place_orders":
        return gantry.place(world, args["ids"], args["pose"])
    if action == "turn_orders":
        return gantry.rotate(world, args["ids"], args["x"], args["z"], args["previous"])
    if action == "lift_orders":
        return gantry.lift(world, args["ids"], args["x"], args["z"])
    if action == "unload_orders":
        return world.unload_orders(args["unpack"])
    if action == "order":
        return world.order(args["ingredient"], args["quantity"])
    if action == "cancel_order":
        return world.cancel_order(args["id"])
    if action == "open_order":
        return world.open_order(args["id"])
    if action == "store_order":
        return world.store_order(args["id"])
    if action == "trade":
        return world.trade(args["ingredient"], args["quantity"],
                           args.get("buy", True), experimental=True)
    if action == "transform":
        return world.transform(args["recipe_id"], args.get("batches", 1), experimental=True)
    if action == "build_habitat":
        name = args["name"]
        if (not isinstance(name, str) or not re.fullmatch(r"[\w ’'()-]{1,48}", name)
                or name != name.strip() or name in {"__proto__", "constructor", "prototype"}):
            raise ActionError("Choisissez un nom d’habitat simple de 1 à 48 caractères.")
        return world.build_habitat(name, args["rig"], paid=True)
    if action == "tune_habitat":
        changes = args["changes"]
        if not isinstance(changes, dict) or not changes or changes.keys() - set(KEYS):
            raise ActionError("Réglages d’habitat invalides.")
        return world.tune_habitat(args["name"], **changes)
    if action == "mask_family":
        return world.mask_family(args["family"], args["hidden"])
    if action == "set_collection":
        return world.set_collection(args["key"])
    if action == "set_filter":
        return world.set_filter(args["name"], args["hidden"])
    if action == "set_pack":
        return world.set_pack(args["pack"], args["enabled"])
    if action == "set_power":
        return world.set_power(args["habitat"], args["enabled"])
    if action == "clean":
        return world.clean(args["habitat"])
    if action == "transfer":
        return world.transfer(args["uid"], args["habitat"])
    if action == "mutate":
        return world.mutate(args["uid"], args["trait"], args["value"])
    operations = {
        "care": world.care, "harvest": world.harvest, "ability": world.ability,
        "activate_ability": world.activate_ability, "power_profile": world.power_profile,
    }
    if action in operations:
        return operations[action](args["uid"])
    raise ActionError("Action inconnue.")


def start_game(request):
    scenario = request.get("args", {}).get("scenario", "classic")
    if scenario not in ("classic", "watch", "relief", "journey"):
        raise ActionError("Scénario de départ inconnu.")
    if scenario in ("watch", "relief") and request.get("save") is not None:
        raise ActionError("La première garde nécessite une nouvelle partie.")
    world = new_world()
    world.inventory = STARTER.copy()
    world.scenario = scenario
    if scenario == "journey":
        args = request["args"]
        if request.get("save") is not None or args.keys() - {"scenario", "mode", "collection", "custom"}:
            raise ActionError("Un testament nécessite une nouvelle partie.")
        try:
            chapters.begin(world, args.get("mode"), args.get("collection", "vanilla"), args.get("custom"))
        except ValueError as exc:
            raise ActionError(ERRORS.get(str(exc), "Vérifiez les clauses de départ.")) from exc
    if scenario in ("watch", "relief"):
        # Use the same paid construction, ritual and transfer as free play.
        enclosure = "Enclos des braises"
        world.build_habitat(enclosure, "quadruped", paid=True)
        for family, room in (("INF-3", "physical"), ("SPE-1", "spectral"), ("INF-4", enclosure)):
            uid = world.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype=family)
            world.transfer(uid, room)
        world.start_breach("spectral")
        if scenario == "relief":
            args = request["args"]
            count, outage, scarce = args.get("count", 2), args.get("outage", False), args.get("scarce", False)
            if type(count) is not int or count not in (2, 3) or type(outage) is not bool or type(scarce) is not bool:
                raise ActionError("Choisissez les règles proposées pour la relève.")
            pending = ["spectral", "physical", enclosure][:count]
            for room in pending[1:]:
                world.start_breach(room)
            if outage:
                world.set_power("spectral", False)
            if scarce:
                world.inventory["MIN-002"] = 1
            world.relief = {"count": count, "outage": outage, "scarce": scarce, "pending": pending}
    return world


def apply_action(key, request):
    if not isinstance(request, dict) or not isinstance(request.get("args", {}), dict):
        raise ActionError("Requête de jeu invalide.")
    action = request.get("action")
    if action == "new":
        return snapshot(key, start_game(request), None)
    world = restore(key, request.get("save"))
    try:
        result = perform(world, action, request.get("args", {}))
    except ValueError as exc:
        raise ActionError(ERRORS.get(str(exc), "Paramètres d’action invalides.")) from exc
    except (KeyError, TypeError, OverflowError) as exc:
        raise ActionError("Paramètre manquant, invalide ou spécimen introuvable.") from exc
    return snapshot(key, world, result)


def encode_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


class GameServer(ThreadingHTTPServer):
    def __init__(self, address, dist=WEB / "dist", key_file=WEB / ".runtime" / "save.key"):
        self.dist = dist.resolve()
        if __package__:
            from .duplex_relay import Relay
        else:
            from duplex_relay import Relay
        self.relay = Relay()
        self.catalog = encode_json(catalog())
        self.key = local_key(key_file)
        super().__init__(address, Handler)


# Keep ES module and font types independent of the Windows registry.
MEDIA_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".webp": "image/webp",
    ".hdr": "image/vnd.radiance",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
}


class Handler(BaseHTTPRequestHandler):
    timeout = 15

    def reply(self, body, mime="application/json; charset=utf-8", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def error(self, status, message):
        self.reply(encode_json({"error": message}), status=status)

    def do_GET(self):
        path = unquote(self.path.partition("?")[0])
        if path == "/api/catalog":
            return self.reply(self.server.catalog)
        root = self.server.dist
        try:
            file = (root / ("index.html" if path == "/" else path.lstrip("/"))).resolve()
            if file.is_relative_to(root) and file.is_file():
                mime = MEDIA_TYPES.get(file.suffix, "application/octet-stream")
                return self.reply(file.read_bytes(), mime)
        except (OSError, RuntimeError, ValueError):
            pass
        self.error(404, "Ressource introuvable.")

    do_HEAD = do_GET

    def do_POST(self):
        relay = self.path == "/api/duet"
        if not relay and self.path != "/api/action":
            return self.error(404, "Ressource introuvable.")
        if self.headers.get_content_type() != "application/json":
            return self.error(415, "Envoyez une requête JSON.")
        sizes = self.headers.get_all("Content-Length", [])
        if (len(sizes) != 1 or not re.fullmatch(r"[0-9]{1,9}", sizes[0])
                or "Transfer-Encoding" in self.headers):
            return self.error(400, "Longueur de requête invalide.")
        size = int(sizes[0])
        if size > (2048 if relay else MAX_BODY):
            return self.error(413, "Requête trop volumineuse.")
        try:
            request = json.loads(self.rfile.read(size).decode("utf-8"))
            if relay:
                if self.headers.get("Sec-Fetch-Site") == "cross-site":
                    return self.error(403, "Utilisez le serveur de votre partie.")
                result = self.server.relay.exchange(request)
            else:
                result = apply_action(self.server.key, request)
        except ActionError as exc:
            return self.error(400, str(exc))
        except (ValueError, RecursionError):
            return self.error(400, "Requête JSON invalide.")
        self.reply(encode_json(result))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serveur local d’Abyssarium")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--open", action="store_true", help="Ouvrir le jeu dans le navigateur local")
    options = parser.parse_args()
    with GameServer((options.host, options.port)) as server:
        url = f"http://{options.host}:{server.server_port}"
        print(f"Abyssarium - {url}", flush=True)
        if options.open and options.host == "127.0.0.1":
            import threading
            import webbrowser
            threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
