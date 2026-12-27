"""Directed greetings must survive storage, pair reversal and changes of resident."""
from copy import deepcopy
import unittest

import companions
from cli import G, new_world
from portable import import_world
from test_portable import CATALOG


def roster():
    w = new_world()
    w.inventory = {"MIN-001": 4}
    w.build_habitat("Cèdres", "quadruped")
    w.build_habitat("Nef", "biped")
    ids = []
    for family, seed, room in [("INF-3", 1, "physical"), ("INF-4", 6, "Cèdres"),
                               ("INF-3", 0, "Nef"), ("SPE-1", 1, "spectral")]:
        uid = w.summon(G, {"MIN-001": 1}, seed, experimental=True, archetype=family)
        w.transfer(uid, room)
        ids.append(uid)
    return w, ids


class Companions(unittest.TestCase):
    def test_confidence_follows_the_pair_and_not_the_order(self):
        w, ids = roster()
        self.assertNotIn("companions", w.dump())
        a, b, c, _ = ids
        w.entities[a].personality = "territorial"
        w.entities[b].personality = "curious"
        stock = w.inventory.copy()
        for i in range(2):
            pair = [a, b] if i == 0 else [b, a]
            salute = ["space", "space"]
            reply = companions.meet(w, pair, salute, w.cycles)
            self.assertEqual(reply, [p == a for p in pair])
            w = import_world(w.dump(), CATALOG)
            self.assertEqual(companions.paths(w)[a]["rest"], 4)
            last = w.dump()
            for other in (b, c):
                with self.assertRaisesRegex(ValueError, "Resting companions"):
                    companions.meet(w, [other, a], salute, w.cycles)
                self.assertEqual(last, w.dump())
            for _ in range(4):
                w.tick()
        self.assertEqual(len(w.companions), 1)
        self.assertEqual(w.inventory, stock)
        self.assertEqual(companions.paths(w)[a]["first"], "space")
        self.assertEqual(companions.meet(w, [a, b], ["bow", "bow"], w.cycles), [True, True])
        w = import_world(w.dump(), CATALOG)
        self.assertEqual(w.entities[a].trust, 53)
        self.assertEqual(w.entities[b].trust, 51)
        self.assertEqual(w.incidents[-1]["type"], "confluence")
        for _ in range(4):
            w.tick()
        self.assertEqual(companions.meet(w, [a, c], ["space", "space"], w.cycles)[0], True)
        self.assertEqual(import_world(w.dump(), CATALOG).companions, w.companions)

    def test_closed_paths_and_outdated_inputs_never_move_the_resident(self):
        w, (a, b, _, shade) = roster()
        self.assertEqual([w.entities[uid].anatomy["scale_percent"] for uid in (a, b)], [150, 75])
        ok = ["bow", "space"]
        for pair, signs, when in (([a, a], ok, 0), ([a, b], ok, False), ([a, shade], ok, 0),
                                  ([a, b], ok, -1), ([a, b], ["bow", ""], 0), ([a, b], [False], 0)):
            with self.assertRaises(ValueError):
                companions.meet(w, pair, signs, when)
        for trigger in (lambda x: x.set_power("physical", False), lambda x: x.start_breach("physical"),
                        lambda x: x.mirror_open(a, "physical")):
            branch = deepcopy(w)
            trigger(branch)
            self.assertNotIn(a, companions.paths(branch))
            before = branch.dump()
            with self.assertRaisesRegex(ValueError, "Closed path"):
                companions.meet(branch, [a, b], ok, 0)
            self.assertEqual(branch.dump(), before)

    def test_tired_or_stressed_residents_can_ask_for_space(self):
        w, (a, b, *_) = roster()
        first, second = w.entities[a], w.entities[b]
        first.personality = second.personality = "docile"
        first.stress, second.energy = 40, 15
        self.assertEqual(companions.meet(w, [a, b], ["space", "space"], 0), [True, True])
        key, = w.companions
        for field, value in [("visits", 3), ("welcomed", [True, True]), ("members", [a, a]),
                             ("last", -1), ("answers", [0, 0]), ("welcomed", [1, 0])]:
            branch = deepcopy(w)
            branch.companions[key][field] = value
            with self.assertRaises(ValueError):
                import_world(branch.dump(), CATALOG)
