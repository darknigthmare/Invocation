"""Preserve genealogy after a voluntary departure, without duplicating an individual."""
import json
import unittest
from copy import deepcopy

from cli import G, new_world
from portable import import_world
from test_portable import CATALOG
from world import World
import reliquary as amber


class Records(unittest.TestCase):
    def setUp(self):
        w = self.w = new_world()
        w.inventory = {"MIN-001": 8, "LIQ-002": 4, "LIQ-003": 3}
        uid = self.uid = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="INF-3")
        w.transfer(uid, "physical")
        w.rename(uid, "Fuligine")
        w.annotate(uid, "Répond à la flamme.")
        w.interact(uid, "feed")
        w.attune(uid)
        for i, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(i, 1)
        self.initial = w.entities[uid].anatomy.copy()

    def refused(self, fn, *args):
        before = self.w.dump()
        with self.assertRaises(ValueError):
            fn(*args)
        self.assertEqual(self.w.dump(), before)

    def test_select_day_or_departure_after_portable_transfer(self):
        w, source = self.w, self.uid
        amber.archive(w, source)
        w.mutate(source, "arms", 6 - self.initial["arms"])
        w.tick()
        amber.release(w, source)
        w.release_seal()
        frozen = deepcopy(w.entities[source])
        for _ in range(12):
            w.tick()
        self.assertEqual(frozen, w.entities[source])
        w = import_world(w.dump(), CATALOG)
        w.attune(source)
        for i, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(i, 1)
        for version, anatomy in (("first", self.initial), ("last", frozen.anatomy)):
            amber.select(w, source, version)
            v = import_world(w.dump(), CATALOG)
            key = v.restore_echo()
            self.assertNotEqual(key, source)
            self.assertEqual(v.entities[key].anatomy, anatomy)
            self.assertEqual(v.entities[key].echo_of, source)
            self.assertEqual(v.entities[source], frozen)
            for field in ("memory", "note", "name", "meals", "mutations", "products", "parents"):
                self.assertFalse(getattr(v.entities[key], field))
            self.assertEqual(v.inventory["LIQ-002"], 3)
            v.transfer(key, "physical")
            with self.assertRaisesRegex(ValueError, "already restored"):
                v.attune(source)
            self.assertEqual(import_world(v.dump(), CATALOG), v)

    def test_departure_locks_transfer_and_keeps_offering_mandatory(self):
        w, uid = self.w, self.uid
        self.refused(amber.release, w, uid)
        amber.archive(w, uid)
        self.refused(amber.archive, w, uid)
        self.refused(amber.select, w, uid, "invented")
        self.refused(amber.release, w, "wrong")
        w.mirror_open(uid, "physical")
        self.refused(amber.release, w, uid)
        w.mirror_cancel()
        amber.release(w, uid)
        self.refused(amber.release, w, uid)
        for action, args in [(w.transfer, ("physical",)), (w.mirror_open, ("physical",)),
                             (w.rename, ("Encore",)), (w.annotate, ("Autre",)),
                             (w.interact, ("play",)), (w.care, ()), (w.activate_ability, ())]:
            self.refused(action, uid, *args)
        w.inventory["LIQ-002"] = 0
        self.refused(w.restore_echo)

    def test_danger_blocks_departure(self):
        amber.archive(self.w, self.uid)
        self.w.start_breach("physical")
        self.refused(amber.release, self.w, self.uid)

    def test_invalid_archive_rejected(self):
        w, uid = self.w, self.uid
        amber.archive(w, uid)
        for field, value in [("recorded", 1), ("edits", -1), ("edits", False), ("edits", 1),
                             ("departed", 0), ("other", 0)]:
            data = json.loads(w.dump())
            data["plates"][uid][field] = value
            with self.assertRaises(ValueError):
                World.load(json.dumps(data))
        w.mutate(uid, "arms", 6 - self.initial["arms"])
        w.entities[uid].mutations[-1]["before"] = "alien"
        with self.assertRaises(ValueError):
            World.load(w.dump())
