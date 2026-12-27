"""Reproducible activation, interruption, contact and six-stone geometry."""

from copy import deepcopy
from itertools import permutations, product
import json
from math import cos, sin, tau
import unittest

from anatomy import MODULES
from knotwork import RIGS, geometry, hits, bearing
from packs import manifest
from rose import arm, read_plan, step, suspended, roster, supplies, PLANES
from world import World
from power_profiles import STUDIES, profile


def trace(sector=0, target=None, order=(1, 2, 3, 4)):
    # The origin sits one sixth of a turn before Form.
    nodes = []
    for i in range(6):
        a = tau * ((i - 1) / 6 + sector / 8)
        nodes.append([round(500 + 325 * sin(a)), round(500 - 325 * cos(a)), 0])
    path = [*order, 5, 0]
    for a, b in zip([0, *path], path):
        nodes[a][2] = bearing(nodes[a], nodes[b])
    return {
        "nodes": nodes,
        "edges": [[k, []] for k in path],
        "bowls": [["MIN-001", 1], None, ["POU-004", 1], None, None, None],
        "mode": "target" if target else "free",
        "target": target,
        "seed": "42",
    }


def game():
    return World({"MIN-001": 12, "MIN-002": 4, "POU-004": 6, "LIQ-002": 10, "LIQ-003": 9})


def finish(world, plan=None, answers=(0, 1), source=None):
    token = arm(world, plan, source)
    for i, b in enumerate(answers):
        step(world, token, i, "flare" if b else "cool")
    return step(world, token, 2, "finish")


class RoseTests(unittest.TestCase):
    def test_all_358_paid_targets_and_all_tint_ingredients(self):
        packs = sorted(manifest())
        self.assertEqual(len(roster()), 358)
        self.assertEqual(len(supplies()), 384)
        planes = sum(PLANES, ())
        for key, (rig, _, family) in roster().items():
            self.assertIn(family, planes)
            w = game()
            w.enabled_packs = packs
            uid = finish(w, trace(RIGS.index(rig), key))
            child = w.entities[uid]
            self.assertEqual(child.genome.family, key)
            self.assertEqual(child.genome.rig, rig)
            self.assertEqual(child.genome.version, 10)
            self.assertEqual(w.inventory["MIN-001"], 11)
            self.assertEqual(w.inventory["POU-004"], 5)
            self.assertEqual(World.load(w.dump()).entities[uid], child)
        for k in supplies():
            w = World({k: 2})
            plan = trace()
            plan["bowls"] = [None, None, [k, 2], None, None, None]
            finish(w, plan)
            self.assertEqual(w.inventory[k], 0)

    def test_crystal_sets_all_four_profiles_for_358_births_and_old_figures_stay_exact(self):
        for key, (rig, _, _) in roster().items():
            w = game()
            w.enabled_packs = sorted(manifest())
            seen = set()
            for angle in range(4):
                p = trace(RIGS.index(rig), key)
                p["nodes"][5][2] = angle + 4
                p["bowls"][5] = ["MIN-002", 1]
                uid = finish(w, p)
                self.assertEqual(w.figures[uid]["facet"], angle)
                self.assertEqual(w.power_profile(uid), profile(key, STUDIES[angle]))
                seen.add(tuple(w.power_profile(uid)))
            self.assertEqual(len(seen), 4)
            self.assertEqual(w.inventory["MIN-002"], 0)
            self.assertEqual(World.load(w.dump()).entities, w.entities)
        w = game()
        p = trace(0, "INF-3")
        p["bowls"][5] = ["MIN-002", 1]
        token = arm(w, p)
        row = w.rose["record"]
        angle = row["facet"]
        row["facet"] = (angle + 1) % 4
        with self.assertRaises(ValueError):
            World.load(w.dump())
        del row["facet"]
        w = World.load(w.dump())
        step(w, token, 0, "cool")
        step(w, token, 1, "flare")
        uid = step(w, token, 2, "finish")
        twin = finish(w, source=uid)
        self.assertNotIn("facet", w.figures[twin])
        self.assertEqual(w.entities[uid], w.entities[twin])

    def test_orders_sector_angles_and_geometry_are_measured(self):
        for sector, order in product(range(8), permutations(range(1, 5))):
            plan = trace(sector, order=order)
            g, amounts = read_plan(plan)
            self.assertEqual(g["sector"], sector)
            self.assertEqual(g["order"], [0, *order, 5, 0])
            self.assertGreaterEqual(g["accuracy"], 99)
            self.assertEqual(amounts, {"MIN-001": 1, "POU-004": 1})
            for node in plan["nodes"]:
                node[2] = (node[2] + 2) % 8
            bad, _ = read_plan(plan)
            self.assertEqual(bad["focus"], 0)
            self.assertEqual(bad["accuracy"], g["accuracy"] - 50)

    def test_discovery_geometry_wild_and_identical_pointer_reading(self):
        found = set()
        for sector in range(8):
            w = game()
            p = trace(sector)
            uid = finish(w, p)
            self.assertEqual(w.entities[uid].genome.rig, RIGS[sector])
            a, b = p["nodes"][0:2]
            p["edges"][0][1].append([(a[0] + b[0]) // 2, (a[1] + b[1]) // 2])
            self.assertEqual(w.entities[finish(w, p)], w.entities[uid])
            p["mode"] = "wild"
            found.add(w.entities[finish(w, p)].genome.rig)
        self.assertGreater(len(found), 1)

    def test_activation_can_wait_cancel_replay_or_finish_only_once(self):
        for count in (0, 1, 2):
            w = game()
            original = w.inventory.copy()
            plan = trace()
            plan["bowls"][1] = ["MIN-001", 3]
            token = arm(w, plan)
            plan["bows"] = []
            self.assertNotIn("bows", w.rose["record"]["plan"])
            self.assertEqual(w.inventory["MIN-001"], 8)
            with self.assertRaises(ValueError):
                arm(w, trace())
            for i in range(count):
                w = World.load(w.dump())
                step(w, token, i, "cool")
                before = w.dump()
                with self.assertRaises(ValueError):
                    step(w, token, i, "cool")
                self.assertEqual(w.dump(), before)
            w = World.load(w.dump())
            if count != 2:
                with self.assertRaises(ValueError):
                    step(w, token, count, "finish")
            with self.assertRaises(ValueError):
                step(w, "old", count, "cancel")
            step(w, token, count, "cancel")
            self.assertEqual(w.inventory, original)
            self.assertNotIn("rose", json.loads(w.dump()))
            with self.assertRaises(ValueError):
                step(w, token, count, "cancel")
            token = arm(w, trace())
            for i in range(2):
                step(w, token, i, "flare")
            uid = step(w, token, 2, "finish")
            with self.assertRaises(ValueError):
                step(w, token, 2, "finish")
            self.assertEqual(list(w.entities), [uid])
            self.assertEqual(original["MIN-001"] - w.inventory["MIN-001"], 1)

    def test_replay_under_different_sky_and_mutation_before_echo(self):
        w = game()
        plan = trace(0, "INF-3")
        plan["seed"] = "-9223372036854775808"
        uid = finish(w, plan)
        original = deepcopy(w.entities[uid])
        w.transfer(uid, "physical")
        before = w.entities[uid].anatomy["eyes"]
        change = next(k for k in MODULES["biped"]["eyes"] if k != before)
        w.mutate(uid, "eyes", change)
        w.attune(uid)
        for ring, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        self.assertEqual(w.entities[echo].anatomy["eyes"], change)
        w.cycles += 13
        token = arm(w, source=uid)
        with self.assertRaisesRegex(ValueError, "Known rose"):
            step(w, token, 0, "flare")
        step(w, token, 0, "cool")
        w = World.load(w.dump())
        step(w, token, 1, "flare")
        child = step(w, token, 2, "finish")
        self.assertEqual(w.entities[child], original)
        self.assertEqual(w.figures[uid], w.figures[child])
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_cooling_controls_size_and_stability(self):
        children = []
        for answers in product((0, 1), repeat=2):
            w = game()
            c = w.entities[finish(w, trace(0, "INF-3"), answers)]
            children.append(c)
            self.assertEqual(c.anatomy["surface"], "scaled")
        self.assertGreater(children[0].genome.stability, children[-1].genome.stability)
        self.assertLess(children[0].anatomy["scale_percent"], children[-1].anatomy["scale_percent"])
        self.assertEqual(len({c.personality for c in children}), 4)
        self.assertEqual(len({c.genome.seed for c in children}), 4)

    def test_hidden_target_is_suspended_with_refund_available(self):
        key = next(k for k, (_, pack, _) in roster().items() if pack == "DLC08")
        plan = trace(RIGS.index(roster()[key][0]), key)
        w = game()
        with self.assertRaises(ValueError):
            arm(w, plan)
        w.set_pack("DLC08", True)
        token = arm(w, plan)
        step(w, token, 0, "flare")
        w.set_filter("chibi", True)
        w = World.load(w.dump())
        self.assertTrue(suspended(w))
        with self.assertRaisesRegex(ValueError, "Hidden rose"):
            step(w, token, 1, "cool")
        step(w, token, 1, "cancel")
        self.assertEqual(w.inventory, game().inventory)
        w.set_filter("chibi", False)
        uid = finish(w, plan)
        w.set_pack("DLC08", False)
        w = World.load(w.dump())
        self.assertEqual(w.entities[uid].genome.family, key)
        with self.assertRaises(ValueError):
            arm(w, source=uid)

    def test_bad_geometry_and_partial_receipt_refuse_without_payment(self):
        self.assertTrue(hits([100, 300], [900, 300], [500, 360]))
        self.assertFalse(hits([100, 300], [900, 300], [500, 361]))
        w = game()
        for spoil in [
            lambda p: p["nodes"][3].__setitem__(1, 7000),
            lambda p: p["nodes"].__setitem__(3, p["nodes"][2]),
            lambda p: p["nodes"][2].__setitem__(2, True),
            lambda p: p["edges"].pop(),
            lambda p: p["edges"][0].__setitem__(0, 2),
            lambda p: p["edges"][0][1].append(p["nodes"][4][:2]),
            lambda p: p["edges"][2][1].extend([[500, 400]] * 33),
            lambda p: p["edges"][1][1].extend([[200, 500], [800, 500]] * 3),
            lambda p: p.__setitem__("seed", "18446744073709551616"),
            lambda p: p.__setitem__("target", "REP-110"),
            lambda p: p.__setitem__("bowls", [None] * 6),
            lambda p: p["bowls"].__setitem__(3, ["LIQ-002", True]),
            lambda p: p["bowls"].__setitem__(3, ["MIN-001", 4]),
            lambda p: p["bowls"].__setitem__(3, ["VEG-017", 1]),
            lambda p: p.__setitem__("derived", {}),
        ]:
            plan = trace(0, "INF-3")
            spoil(plan)
            before = w.dump()
            with self.assertRaises(ValueError):
                arm(w, plan)
            self.assertEqual(before, w.dump())
        uid = finish(w, trace(0, "INF-3"))
        for spoil in [
            lambda d: d["figures"].pop(uid),
            lambda d: d["figures"][uid]["beats"].pop(),
            lambda d: d["figures"][uid]["plan"]["edges"][1].__setitem__(0, 1),
            lambda d: d["figures"][uid]["plan"]["nodes"][0].__setitem__(0, 207),
            lambda d: d["entities"][uid]["genome"].__setitem__("seed", 54),
            lambda d: d["entities"][uid]["anatomy"].__setitem__("scale_percent", 113),
        ]:
            raw = json.loads(w.dump())
            spoil(raw)
            with self.assertRaises(ValueError):
                World.load(json.dumps(raw))
