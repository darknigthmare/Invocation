from collections import Counter
import csv
import json
import random
import unittest

from anatomy import resolve_extended
import carillon as bells
from packs import ROOT, manifest
from power_profiles import spellbook
import recital
from simulation import Genome
from world import World, Entity


LINES = (
    (6, 2, 4, 1, 2, 0),
    (5, 6, 4, 1, 0, 0),
    (4, 8, 6, 3, 3, 0),
)


def stage():
    g = Genome("INF-3", "biped", 0, 0.9)
    return World(
        entities={"x": Entity(g, habitat="physical", anatomy=resolve_extended(g), stress=23)}
    )


def start(w, n=0, live=True):
    return recital.open_score(w, "x", None, None, n, live)


class Carillon(unittest.TestCase):
    def test_csv_identity_and_four_studies_for_every_family(self):
        with (ROOT / "abilities/catalog.csv").open(encoding="utf-8") as src:
            rows = {r["id"]: r for r in csv.DictReader(src)}
        self.assertEqual(len(rows), 105)
        rules = recital.rules()
        self.assertEqual(len(rules["schoolsById"]), 358)
        self.assertEqual(rows.keys(), rules["effects"].keys())
        self.assertEqual(len(set(rules["effects"].values())), 105)
        self.assertEqual(len(rules["schools"]), 21)
        w = World(enabled_packs=sorted(manifest()))
        book = spellbook()
        seen = set()
        for key, group in rules["schoolsById"].items():
            combinations = set()
            for index in range(4):
                token = recital.open_score(w, None, key, index, 0, False)
                view = recital.view(w)
                p = view["powers"]
                expectations = tuple(f"ABL-{group}-{i}" for i in rules["studies"][index])
                self.assertEqual(p, expectations)
                genome = view["model"]["genome"]
                seed = int(genome["seed"])
                rng = random.Random(seed ^ 0xB017)
                roster = book[rows[p[0]]["family"]]
                self.assertEqual(
                    tuple(rng.choice(roster[k]) for k in ("active", "passive", "resistance")), p
                )
                combinations.add(p)
                seen.update(p)
                recital.act(w, token, 0, "close")
            self.assertEqual(len(combinations), 4)
        self.assertEqual(rows.keys(), seen)
        self.assertFalse(w.laurels)
        self.assertFalse(w.entities)

    def test_forecast_squalls_only_and_all_effects_reachable(self):
        rng = random.Random(62)
        effective = Counter()
        for prefix in bells.SCHOOLS:
            for stage_id in range(3):
                for a in (1, 2):
                    for b in (3, 5):
                        powers = tuple(f"ABL-{prefix}-{n}" for n in (a, b, 4))
                        for route in range(6):
                            p, waves = bells.score(stage_id, route)
                            for turn in range(6):
                                m = rng.randrange(9 if p.air >= 2 else 6)
                                check = bells.forecast(p, waves, powers, m)
                                p = bells.beat(p, waves, powers, m)
                                self.assertEqual(
                                    {k: check[k] for k in ("lights", "wards", "air")}, p.readings()
                                )
                                self.assertTrue(all(0 <= f <= 6 for f in p.lights))
                                self.assertTrue(all(0 <= s <= 3 for s in p.wards))
                                self.assertIn(p.air, range(4))
                                codes = [cue["code"] for cue in check["cues"]]
                                self.assertEqual(powers[0] in codes, m >= 6)
                                self.assertEqual(powers[2] in codes, turn in (1, 4))
                                for cue in check["cues"]:
                                    if any(cue["fire"]) or any(cue["ward"]) or cue["breath"]:
                                        effective[cue["code"]] += 1
        self.assertEqual(effective.keys(), bells.GIFTS.keys())

    def test_three_distinct_laurels_reload_and_replay(self):
        w = stage()
        self.assertNotIn("recital", json.loads(w.dump()))
        for s, moves in enumerate(LINES):
            key = start(w, s)
            before = w.entities["x"]
            energy, trust, stress = before.energy, before.trust, before.stress
            for turn, move in enumerate(moves):
                forecast = recital.view(w)["options"][move]
                self.assertEqual(recital.act(w, key, turn, move), turn == 5)
                w = World.load(w.dump())
                self.assertEqual(recital.view(w)["result"], forecast)
                exact = w.dump()
                with self.assertRaises(ValueError):
                    recital.act(w, key, turn, move)
                self.assertEqual(exact, w.dump())
            e = w.entities["x"]
            self.assertTrue(recital.view(w)["won"])
            self.assertEqual(e.energy, energy - 15)
            self.assertEqual(e.trust, trust + 1)
            self.assertEqual(e.stress, max(0, stress - 6))
            self.assertEqual(recital.medals(w, "x"), list(range(s + 1)))
            with self.assertRaises(ValueError):
                recital.act(w, key, 6, 0)
            recital.act(w, key, 6, "close")
            with self.assertRaisesRegex(ValueError, "Laurel earned"):
                start(w, s)
            if s < 2:
                with self.assertRaisesRegex(ValueError, "Tired ringer"):
                    start(w, s + 1)
                for _ in range(5):
                    w.tick()
                w = World.load(w.dump())
        self.assertEqual(len(w.laurels["x"]), 3)
        w.entities["x"].stimulation = 1
        duplicate = w.dump()
        key = start(w, 2, False)
        for i, move in enumerate(LINES[2]):
            recital.act(w, key, i, move)
        recital.act(w, key, 6, "close")
        self.assertEqual(w.dump(), duplicate)

    def test_premature_repeat_cheats_and_wrong_stages(self):
        w = stage()
        initial = w.dump()
        for uid, family, study, s, live in (
            ("x", "INF-3", 0, 1, True),
            ("x", None, 2, 0, False),
            (None, "INF-3", 0, 1, True),
            (None, "CHI-1", 1, 0, False),
            (None, "INF-3", 3.0, 1, False),
            ("x", None, None, False, True),
            ("x", None, None, 3, True),
            ("x", None, None, 0, 1),
            ([], None, None, 1, False),
        ):
            with self.assertRaises(ValueError):
                recital.open_score(w, uid, family, study, s, live)
            self.assertEqual(w.dump(), initial)
        key = start(w)
        with self.assertRaises(ValueError):
            start(w)
        for args in (
            (key, 0, True),
            ("wrong", 0, 1),
            (key, False, 0),
            (key, 0, 9),
            (key, 1, "close"),
        ):
            with self.assertRaises(ValueError):
                recital.act(w, *args)
        recital.act(w, key, 0, 8)
        with self.assertRaises(ValueError):
            recital.act(w, key, 1, 6)
        w.power["physical"] = False
        self.assertEqual(recital.view(w)["blocked"], "Closed carillon")
        with self.assertRaisesRegex(ValueError, "Closed carillon"):
            recital.act(w, key, 1, 0)
        recital.act(w, key, 1, "close")
        w.power["physical"] = True
        self.assertEqual(initial, w.dump())
        key = start(w)
        for i in range(6):
            recital.act(w, key, i, 0)
        self.assertFalse(recital.view(w)["won"])
        recital.act(w, key, 6, "close")
        self.assertEqual(w.dump(), initial)

    def test_filtered_mascot_restores_unaltered_practice(self):
        w = World(enabled_packs=["CORE", "DLC08"])
        key = recital.open_score(w, None, "CHI-1", 0, 0, False)
        recital.act(w, key, 0, 1)
        panel = recital.view(w)
        w.set_filter("chibi", True)
        w = World.load(w.dump())
        self.assertEqual(recital.view(w), {"hidden": True, "key": key, "moves": [1]})
        with self.assertRaises(ValueError):
            recital.act(w, key, 1, 2)
        w.set_filter("chibi", False)
        self.assertEqual(recital.view(w), panel)
        w.set_filter("chibi", True)
        recital.act(w, key, 1, "close")
        self.assertIsNone(w.recital)

    def test_tampered_laurel_stale_and_impossible_saves(self):
        w = stage()
        key = start(w)
        for i, move in enumerate(LINES[0]):
            recital.act(w, key, i, move)
        valid = w.dump()
        for malicious in [
            lambda d: d["laurels"]["x"][0]["moves"].__setitem__(2, True),
            lambda d: d["recital"].update(moves=[6, 0, 4, 1, 2, False]),
            lambda d: d["laurels"].clear(),
            lambda d: d["laurels"]["x"][0].update(stage=0.0),
            lambda d: d["laurels"]["x"][0].update(moves=[8, 8, 8, 8, 8, 8]),
            lambda d: d["recital"].update(live=1),
            lambda d: d["recital"].update(won=True),
            lambda d: d["entities"]["x"].update(cooldown=0),
            lambda d: d["recital"].update(key="stale"),
            lambda d: d["laurels"]["x"].append(d["laurels"]["x"][0]),
        ]:
            tree = json.loads(valid)
            malicious(tree)
            with self.assertRaises(ValueError):
                World.load(json.dumps(tree))
