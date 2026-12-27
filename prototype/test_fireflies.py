"""One real household task per desk game, independent of signed/portable transport."""

import json
from itertools import permutations
import unittest

import fireflies as desk
from cli import G, new_world
from estate import enchant
from portable import import_world
from test_portable import CATALOG


def outing(card="CHI-1", seed=42):
    w = new_world()
    w.inventory = {"MIN-001": 4}
    w.set_pack("DLC08", True)
    uid = w.summon(G, {"MIN-001": 1}, seed, experimental=True, archetype=card)
    e = w.entities[uid]
    room = "physical"
    if e.genome.rig not in w.habitats[room]:
        w.build_habitat("Panier", e.genome.rig)
        room = "Panier"
    w.transfer(uid, room)
    assert '"basket"' not in w.dump()
    desk.begin(w, uid, 0)
    return w, uid, desk.pattern(e.genome.seed, 0)


def caught(w, goals):
    for step, site in enumerate(goals):
        assert desk.search(w, 1, step, site) == 0


class FireflyTests(unittest.TestCase):
    def test_exactly_120_paths_with_distances_and_no_impossible_dead_end(self):
        paths = {tuple(desk.pattern(2**64 - 1, n)) for n in range(120)}
        self.assertEqual(paths, set(permutations(range(6), 3)))
        for goals in paths:
            self.assertEqual(desk.trace(goals, list(goals))["caught"], list(goals))
            path = []
            for i, correct in enumerate(goals):
                for site in range(6):
                    if site in goals[: i + 1]:
                        continue
                    path.append(site)
                    result = desk.trace(goals, path)
                    self.assertEqual(result["caught"], list(goals[:i]))
                    self.assertEqual(
                        result["echoes"][site], min((correct - site) % 6, (site - correct) % 6)
                    )
                path.append(correct)
                self.assertEqual(desk.trace(goals, path)["echoes"], {})
            self.assertEqual(len(path), 15)
            self.assertEqual(desk.trace(goals, path)["caught"], list(goals))
            with self.assertRaises(ValueError):
                desk.trace(goals, path + [0])

    def test_15_helpers_real_genome_and_restored_game_at_each_step(self):
        self.assertEqual(len(desk.mascots()), 15)
        for card in sorted(desk.mascots()):
            w, uid, goals = outing(card, 2**64 - 1)
            for i, site in enumerate(goals):
                self.assertEqual(desk.panel(w)["helpers"], {uid: None})
                self.assertEqual(desk.search(w, 1, i, site), 0)
                w = import_world(w.dump(), CATALOG)
                self.assertEqual(desk.panel(w)["caught"], goals[: i + 1])
                with self.assertRaisesRegex(ValueError, "Stale trail"):
                    desk.search(w, 1, i, site)
            event = desk.finish(w, 1, 3, "gather")
            self.assertEqual(event["entity"], uid)
            self.assertEqual(w.inventory["MIN-002"], 1)
            self.assertEqual(w.basket["best"], 3)
            self.assertEqual(w.entities[uid].energy, 100 - desk.ENERGY)
            self.assertEqual(w.entities[uid].trust, 52)
            self.assertIsNone(w.basket["outing"])
            w = import_world(w.dump(), CATALOG)
            saved = w.dump()
            with self.assertRaisesRegex(ValueError, "Stale trail"):
                desk.finish(w, 1, 3, "gather")
            self.assertEqual(w.dump(), saved)
            for n in range(desk.REST, 0, -1):
                self.assertEqual(desk.panel(w)["rest"], n)
                with self.assertRaisesRegex(ValueError, "Basket resting"):
                    desk.begin(w, uid, 1)
                w.tick()
            self.assertEqual(desk.begin(w, uid, 1), 2)
            desk.validate(w)

    def test_torn_or_tired_trail_can_be_paused_or_abandoned_at_no_cost(self):
        w, uid, goals = outing()
        e = w.entities[uid]
        near = (goals[0] + 1) % 6
        self.assertEqual(desk.search(w, 1, 0, near), 1)
        for bad in (-1, 6, True, 2.5, None, "1", near):
            with self.assertRaises(ValueError):
                desk.search(w, 1, 1, bad)
        w.set_filter("chibi", True)
        self.assertIsNone(desk.panel(w))
        for call in (lambda: desk.cancel(w, 1, 1), lambda: desk.search(w, 1, 1, goals[0])):
            with self.assertRaisesRegex(ValueError, "Unavailable archetype"):
                call()
        w.set_filter("chibi", False)
        e.energy = 9
        self.assertEqual(desk.panel(w)["blocked"], "Tired mascot")
        e.energy = 100
        w.set_power(e.habitat, False)
        self.assertEqual(desk.panel(w)["blocked"], "Closed basket")
        self.assertEqual(desk.panel(w)["echoes"], {near: 1})
        with self.assertRaisesRegex(ValueError, "Closed basket"):
            desk.search(w, 1, 1, goals[0])
        desk.cancel(w, 1, 1)
        self.assertEqual(e.energy, 100)
        w.set_power(e.habitat, True)
        self.assertEqual(desk.begin(w, uid, 1), 2)
        with self.assertRaises(ValueError):
            desk.cancel(w, 1, 1)
        self.assertEqual(desk.search(w, 2, 0, goals[0]), 0)
        self.assertEqual(desk.panel(w)["caught"], goals[:1])

    def test_sow_first_empty_plot_and_respect_hourglass(self):
        w, uid, goals = outing()
        w.plots = [enchant("star", 0) for _ in w.plots]
        caught(w, goals)
        before = w.dump()
        with self.assertRaisesRegex(ValueError, "Full garden"):
            desk.finish(w, 1, 3, "sow")
        self.assertEqual(before, w.dump())
        w.plots[1] = None
        w.equipped = "hourglass"
        self.assertEqual(desk.finish(w, 1, 3, "sow")["index"], 1)
        self.assertEqual(w.plots[1], enchant("star", 0, boosted=True))
        self.assertEqual(w.plots[0], enchant("star", 0))

    def test_sweep_skips_unpowered_rooms_and_only_cleans_dirtiest_two(self):
        w, uid, goals = outing()
        with self.assertRaisesRegex(ValueError, "Incomplete trail"):
            desk.finish(w, 1, 0, "wash")
        caught(w, goals)
        with self.assertRaisesRegex(ValueError, "Clean house"):
            desk.finish(w, 1, 3, "wash")
        w.entities[uid].contamination = 5
        for room, n in (("Tilleul", 88), ("Chêne", 75), ("If", 19)):
            w.build_habitat(room, "biped")
            other = w.summon(G, {"MIN-001": 1}, n, experimental=True, archetype="INF-3")
            w.transfer(other, room)
            w.entities[other].contamination = n
        w.set_power("Tilleul", False)
        self.assertEqual(desk.panel(w)["clean"], ["Chêne", "If"])
        self.assertEqual(desk.finish(w, 1, 3, "wash")["rooms"], ["Chêne", "If"])
        self.assertEqual(
            {e.habitat: e.contamination for e in w.entities.values()},
            {"physical": 5, "Tilleul": 88, "Chêne": 35, "If": 0},
        )
        self.assertEqual(import_world(w.dump(), CATALOG).basket["jobs"]["wash"], 1)

    def test_tampered_book_cannot_fabricate_catches_or_rewards(self):
        w, uid, goals = outing()
        for bad in (
            {"serial": True},
            {"serial": 2**53},
            {"best": 1},
            {"last": 0},
            {"x": 1},
            {"jobs": {"sow": 1, "wash": 1, "gather": 0}},
            {"outing": {}},
            *(
                {"outing": dict(w.basket["outing"], **changes)}
                for changes in (
                    {"path": [True]},
                    {"path": [1, 1]},
                    {"path": goals + [0]},
                    {"uid": "bad"},
                    {"path": [6]},
                    {"opened": 1},
                    {"caught": goals},
                )
            ),
        ):
            payload = json.loads(w.dump())
            payload["basket"].update(bad)
            with self.assertRaises(ValueError, msg=str(bad)):
                import_world(json.dumps(payload), CATALOG)
