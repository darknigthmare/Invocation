"""Both doors latch between movements. Recovery at every stop in both directions."""
from copy import deepcopy
import unittest

from cli import G, new_world
import mirror
from portable import import_world
from test_portable import CATALOG


def cleared(family="REP-110", seed=12):
    w = new_world()
    w.inventory = {"MIN-001": 2}
    uid = w.summon(G, {"MIN-001": 1}, seed, experimental=True, archetype=family)
    rig = w.entities[uid].genome.rig
    w.build_habitat("Belvédère", rig)
    w.mirror_open(uid, "Belvédère")
    w.mirror_probe("prism")
    w.mirror_probe("pulse")
    w.mirror_choose(mirror.evidence(w.entities[uid].genome.seed)[0])
    return w, uid


class Airlock(unittest.TestCase):
    def test_return_through_both_doors_at_full_wingspan(self):
        w, uid = cleared()
        anatomy = w.entities[uid].anatomy.copy()
        self.assertEqual((anatomy["wings"], anatomy["scale_percent"]), (4, 150))
        w.mirror_flight()
        for step in range(16):
            p = deepcopy(w.mirror)
            w = import_world(w.dump(), CATALOG)
            self.assertEqual(p, w.mirror)
            self.assertEqual(p["airlock"], mirror.flight(step))
            self.assertIsNone(w.entities[uid].habitat)
            self.assertNotIn(uid, w.reports)
            w.set_power("Belvédère", False)
            w = import_world(w.dump(), CATALOG)
            with self.assertRaises(ValueError):
                w.mirror_advance(step)
            with self.assertRaises(ValueError):
                w.transfer(uid, "Belvédère")
            self.assertEqual(w.mirror, p)
            w.set_power("Belvédère", True)
            for stale in (None, False, step+1, step-1):
                with self.assertRaises(ValueError):
                    w.mirror_advance(stale)
                self.assertEqual(w.mirror, p)
            self.assertEqual(w.mirror_advance(step), step+1)
        w = import_world(w.dump(), CATALOG)
        self.assertIsNone(w.mirror)
        self.assertEqual(w.entities[uid].habitat, "Belvédère")
        self.assertEqual(w.entities[uid].anatomy, anatomy)
        self.assertEqual(len(w.reports), 1)
        self.assertEqual(w.claim("mirror"), 75)
        with self.assertRaises(ValueError):
            w.claim("mirror")

    def test_seal_cannot_be_forged_and_cancel_stays_free(self):
        w, uid = cleared()
        before = w.inventory.copy()
        w.mirror_flight()
        with self.assertRaises(ValueError):
            w.mirror_flight()
        for step in range(16):
            for k, v in [("z", 10), ("gate", "AB"), ("returning", 0), ("folded", 1)]:
                bad = deepcopy(w)
                bad.mirror["airlock"][k] = v
                with self.assertRaises(ValueError):
                    import_world(bad.dump(), CATALOG)
            branch = deepcopy(w)
            branch.mirror_cancel()
            self.assertIsNone(branch.mirror)
            self.assertIsNone(branch.entities[uid].habitat)
            self.assertEqual(branch.inventory, before)
            self.assertFalse(branch.reports)
            w.mirror_advance(step)
        w, _ = cleared("INF-3")
        with self.assertRaises(ValueError):
            w.mirror_flight()
        self.assertEqual([w.mirror_advance() for _ in range(4)], [1, 2, 3, 4])
