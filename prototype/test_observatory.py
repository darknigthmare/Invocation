"""Optics puzzle, collection, omissions, registration and save invariants."""

import json
from itertools import product
import unittest

import observatory as o
from cli import new_world
from world import World


def gallery():
    w = new_world()
    w.set_pack("DLC11", True)
    w.inventory = {"MIN-002": 14}
    return w


def act(w, mode, arg=None):
    return o.advance(w, o.view(w)["revision"], mode, arg)


def tune(w, k):
    if o.view(w)["focus"] != k:
        act(w, "seek", k)
    dx, dy, _ = o.view(w)["needle"]
    if dx or dy:
        act(w, "turn", [dx, dy, 0])
    dz = o.view(w)["needle"][2]
    if dz:
        act(w, "turn", [0, 0, dz])
    assert o.view(w)["strength"] == 100
    return act(w, "capture")


def call(w, family):
    return o.cross(w, o.view(w)["revision"], family)


class Observatory(unittest.TestCase):
    def test_all_8064_initial_triples_can_open_with_two_turns(self):
        for k in range(o.SIZE):
            opened = 0
            points = 0
            for x, y, z in product(range(12), range(-3, 4), range(8)):
                w = [x, y, z]
                d = o.offset(w, k)
                self.assertEqual(not any(d), o.reception(*d) == 100)
                opened += not any(d)
                points += 1
                self.assertTrue(0 < o.reception(*d) <= 100)
                after = o.move(w, k, [*d[:2], 0])
                z1 = o.offset(after, k)[2]
                solution = o.move(after, k, [0, 0, z1])
                self.assertEqual(o.offset(solution, k), (0, 0, 0))
                undo = o.move(o.move(solution, k, [0, 0, -z1]), k, [-d[0], -d[1], 0])
                self.assertEqual(undo, w)
            self.assertEqual((opened, points), (1, 672))

    def test_all_seeds_profiles_and_signals_are_distinct(self):
        self.assertEqual(len(o.WINDOWS), 14)
        self.assertEqual(len({o.visitor(f).seed for f in o.WINDOWS}), 14)
        self.assertEqual({row[0] for row in o.WINDOWS.values()}, set(range(8)))
        self.assertEqual(len({row[1] for row in o.WINDOWS.values()}), 14)
        self.assertEqual({i for row in o.WINDOWS.values() for i in row[1]}, set(range(12)))
        self.assertEqual(len({r[3] for r in o.SIGNALS}), 12)
        self.assertNotIn("La neige", json.dumps(o.rules(), ensure_ascii=False))

    def test_registry_restarts_exactly_and_charges_the_crystal_once(self):
        w = gallery()
        for k in range(o.SIZE):
            self.assertEqual(tune(w, k), k)
            with self.assertRaises(ValueError):
                act(w, "capture")
            w = World.load(w.dump())
            self.assertEqual(o.view(w)["diaries"][k], o.SIGNALS[k][2])
        for i, (family, (rank, recipe, _, _)) in enumerate(o.WINDOWS.items()):
            for k in recipe:
                act(w, "stamp", k)
                w = World.load(w.dump())
            if rank:
                act(w, "rank", rank - 1)
                with self.assertRaises(ValueError):
                    call(w, family)
                act(w, "rank", 7)
            uid = call(w, family)
            self.assertEqual(w.inventory["MIN-002"], 13 - i)
            w = World.load(w.dump())
            self.assertEqual(w.entities[uid].genome, o.visitor(family))
            self.assertEqual(w.entities[uid].trust, 58)
            self.assertEqual(o.view(w)["crossings"][family], uid)
            with self.assertRaises(ValueError):
                call(w, family)
            self.assertFalse(o.view(w)["slate"])
        self.assertEqual(w.inventory["MIN-002"], 0)
        self.assertEqual(len(w.entities), 14)

    def test_masking_and_correcting_do_not_invalidate_the_collected_set(self):
        w = gallery()
        for k in [1, 4]:
            tune(w, k)
        act(w, "stamp", 4)
        act(w, "stamp", 1)
        with self.assertRaises(ValueError):
            call(w, "DLC11-A1")
        self.assertEqual(w.inventory["MIN-002"], 14)
        act(w, "undo")
        act(w, "undo")
        act(w, "stamp", 1)
        act(w, "stamp", 4)
        w.set_filter("cameos", True)
        self.assertIsNone(o.view(w))
        with self.assertRaises(ValueError):
            o.advance(w, w.observatory["revision"], "undo")
        w = World.load(w.dump())
        w.set_filter("cameos", False)
        w.mask_family("DLC11-A1", True)
        with self.assertRaises(ValueError):
            call(w, "DLC11-A1")
        w.mask_family("DLC11-A1", False)
        w.inventory.clear()
        before = w.dump()
        with self.assertRaises(ValueError):
            call(w, "DLC11-A1")
        self.assertEqual(w.dump(), before)
        w.inventory["MIN-002"] = 1
        uid = call(w, "DLC11-A1")
        w.mask_family("DLC11-A1", True)
        self.assertNotIn(uid, json.dumps(o.view(w)))
        w.set_pack("DLC11", False)
        self.assertIsNone(o.view(w))
        w = World.load(w.dump())
        w.set_pack("DLC11", True)
        w.mask_family("DLC11-A1", False)
        self.assertEqual(o.view(w)["crossings"], {"DLC11-A1": uid})

    def test_invalid_moves_do_not_install_or_mutate_a_board(self):
        w = gallery()
        self.assertNotIn("observatory", json.loads(w.dump()))
        initial = w.dump()
        for move, value in [
            ("rank", False),
            ("rank", -1),
            ("seek", True),
            ("seek", 12),
            ("seek", 0),
            ("turn", [True, 0, 0]),
            ("turn", [1]),
            ("turn", [0, 4, 0]),
            ("turn", [0, 0, 5]),
            ("turn", [1.0, 1.0, 0]),
            ("turn", [-7, 0, 0]),
            ("turn", [0, 0, 0]),
            ("undo", None),
            ("stamp", 1),
            ("capture", None),
            ("not-a-mode", []),
        ]:
            with self.assertRaises(ValueError):
                act(w, move, value)
            self.assertEqual(initial, w.dump())
        act(w, "turn", [2, 1, 1])
        with self.assertRaises(ValueError):
            o.advance(w, 0, "capture")
        with self.assertRaises(ValueError):
            o.advance(w, True, "capture")
        self.assertEqual(act(w, "capture"), 0)
        self.assertEqual(w.observatory["revision"], 2)

    def test_reject_inconsistent_receipts_in_saves(self):
        w = gallery()
        tune(w, 0)
        act(w, "stamp", 0)
        uid = call(w, "CAM-1")
        for key, value in [
            ("focus", False),
            ("rank", 8),
            ("focus", 12),
            ("wheels", [1, 0, 8]),
            ("wheels", [0, 0, False]),
            ("wheels", [12, 0, 0]),
            ("revision", 2),
            ("relics", []),
            ("relics", [0, 0]),
            ("relics", [False]),
            ("slate", [1]),
            ("slate", [0, 0]),
            ("slate", None),
            ("crossings", {"CAM-1": "absent"}),
            ("crossings", {"DLC11-B2": uid}),
            ("future", 1),
        ]:
            raw = json.loads(w.dump())
            raw["observatory"][key] = value
            with self.assertRaises(ValueError, msg=key):
                World.load(json.dumps(raw))
        raw = json.loads(w.dump())
        raw["observatory"]["relics"] = [0, 1]
        raw["observatory"]["crossings"] = {"DLC11-B2": uid}
        raw["observatory"]["revision"] = 6
        with self.assertRaises(ValueError):
            World.load(json.dumps(raw))


if __name__ == "__main__":
    unittest.main()
