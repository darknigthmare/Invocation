"""Card masks survive profile changes, an interrupted puzzle, and game transfer."""

import json
import unittest

from cli import G
from packs import collections, families, manifest
from portable import import_world
from test_portable import CATALOG
from test_fireflies import outing
from test_rose import game, trace
import fireflies
import rose
from world import World


class Collections(unittest.TestCase):
    def reject(self, w, action, *args):
        data = w.dump()
        with self.assertRaises(ValueError):
            action(*args)
        self.assertEqual(data, w.dump())

    def test_sets_do_not_touch_personal_filters(self):
        presets = collections()
        self.assertEqual(len(presets), 12)
        self.assertEqual(len({tuple(row["packs"]) for row in presets.values()}), 12)
        w = World()
        w.set_filter("adult", True)
        w.mask_family("INF-3", True)
        for key, row in presets.items():
            w.set_collection(key)
            self.assertIn("CORE", w.enabled_packs)
            self.assertEqual(w.enabled_packs, sorted(set(row["packs"])))
            self.assertLessEqual(set(w.enabled_packs), set(manifest()))
            self.assertTrue({"DLC02", "DLC07"}.isdisjoint(w.active_packs))
            self.assertNotIn("INF-3", w.visible_families)
        self.assertEqual(w.content_filters, ["adult"])
        self.assertEqual(w.masked_families, ["INF-3"])
        w.set_filter("adult", False)
        self.assertEqual(len(w.available_archetypes()), 357)

    def test_each_of_the_358_cards_is_independently_reversible(self):
        w = World({"MIN-001": 1})
        w.set_collection("chaos")
        before = w.dump()
        self.assertNotIn("masked_families", json.loads(before))
        for family in families():
            w.mask_family(family, True)
            w.mask_family(family, True)
            self.assertEqual(w.visible_families, families() - {family})
            with self.assertRaisesRegex(ValueError, "Unavailable archetype"):
                w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype=family)
            w.mask_family(family, False)
            self.assertEqual(before, w.dump())

    def test_mask_everything_then_return(self):
        w = game()
        w.set_collection("chaos")
        for family in families():
            w.mask_family(family, True)
        self.assertFalse(w.available_archetypes())
        self.reject(w, w.summon, G, {"MIN-001": 1}, 42)
        self.reject(w, w.incubate, "INF-3", 42)
        self.reject(w, w.dream_weave, 0, 0, 42)
        self.reject(w, w.distill, "LIQ-001", 60, [], 42)
        self.reject(w, w.tide_cast, 30, 4, [], 42)
        w.mask_family("INF-3", False)
        self.assertEqual(w.visible_families, {"INF-3"})

    def test_paused_desk_restores_the_original_mascot(self):
        w, uid, path = outing()
        fireflies.search(w, 1, 0, path[0])
        opening = w.dump()
        w.mask_family("CHI-1", True)
        self.assertIsNone(fireflies.panel(w))
        self.reject(w, fireflies.search, w, 1, 1, path[1])
        w = import_world(w.dump(), CATALOG)
        w.mask_family("CHI-1", False)
        self.assertEqual(w.dump(), opening)
        self.assertEqual(w.basket["outing"]["uid"], uid)
        self.assertEqual(fireflies.search(w, 1, 1, path[1]), 0)

    def test_filter_pauses_paid_rose_without_moving_the_target(self):
        w = game()
        plan = trace(rose.RIGS.index("biped"), "INF-3")
        w.mask_family("INF-3", True)
        self.reject(w, rose.arm, w, plan)
        w.mask_family("INF-3", False)
        token = rose.arm(w, plan)
        rose.step(w, token, 0, "cool")
        original = w.dump()
        w.mask_family("INF-3", True)
        self.assertTrue(rose.suspended(w))
        self.reject(w, rose.step, w, token, 1, "flare")
        w = World.load(w.dump())
        w.mask_family("INF-3", False)
        self.assertEqual(w.dump(), original)
        rose.step(w, token, 1, "flare")
        uid = rose.step(w, token, 2, "finish")
        self.assertEqual(w.entities[uid].genome.family, "INF-3")

    def test_reject_foreign_cards_and_bad_profiles(self):
        w = World()
        for bad in [None, "", ["CORE"], True, 4, {}, "none"]:
            self.reject(w, w.set_collection, bad)
            self.reject(w, w.mask_family, bad, True)
        self.reject(w, w.mask_family, "INF-3", 1)
        for bad in [None, True, {}, 1, [1], [""], ["INF-3", "INF-3"], ["INF-4", "INF-3"]]:
            with self.assertRaises(ValueError):
                World.load(json.dumps(dict(json.loads(w.dump()), masked_families=bad)))
