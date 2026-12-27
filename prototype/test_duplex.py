"""One authoritative crystal payment survives restarts and repeated replies."""
import json
from itertools import product
import unittest

import bonds
from cli import G, new_world
import duplex
from portable import import_world
from test_portable import CATALOG
from world import World


def ready():
    w = new_world()
    w.inventory = {"MIN-001": 2, "MIN-002": 3}
    uid = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="INF-3")
    w.transfer(uid, "physical")
    return w, uid


class Duplex(unittest.TestCase):
    def refused(self, fn, w, *args):
        before = w.dump()
        with self.assertRaises(ValueError):
            fn(w, *args)
        self.assertEqual(before, w.dump())

    def test_all_pairs_survive_loss_and_replay(self):
        for first, other in product(bonds.CHARMS, repeat=2):
            w, uid = ready()
            start = w.entities[uid].trust
            wanted = w.bond_status(uid)["request"]
            ticket = duplex.begin(w, uid, 0, first)
            self.assertEqual(w.inventory["MIN-002"], 3)
            self.refused(duplex.begin, w, uid, 0, first)
            w = import_world(w.dump(), CATALOG)
            won = first == other == wanted
            expected = "correct" if won else ("wrong" if first == other else "retry")
            self.assertEqual(duplex.answer(w, ticket, other), expected)
            self.assertEqual(w.inventory["MIN-002"], 3-int(won))
            self.assertEqual(w.entities[uid].trust, start+5*int(won))
            self.assertEqual(w.bond_status(uid)["progress"], int(won))
            self.assertEqual(w.duplex["stock"], 3-int(won))
            w = import_world(w.dump(), CATALOG)
            saved = w.dump()
            for _ in range(10):
                self.assertEqual(duplex.answer(w, ticket, other), "duplicate")
            self.assertEqual(saved, w.dump())
            self.refused(duplex.cancel, w, ticket)
            self.refused(duplex.answer, w, ticket, next(c for c in bonds.CHARMS if c != other))

    def test_stale_ticket_or_day_outage_and_missing_crystal(self):
        w, uid = ready()
        need = w.bond_status(uid)["request"]
        ticket = duplex.begin(w, uid, 0, need)
        w.inventory["MIN-002"] = 0
        self.refused(duplex.answer, w, ticket, need)
        w.inventory["MIN-002"] = 1
        w.power["physical"] = False
        self.refused(duplex.answer, w, ticket, need)
        w.power["physical"] = True
        w.tick()
        self.refused(duplex.answer, w, ticket, need)
        duplex.cancel(w, ticket)
        self.assertNotIn("duplex", json.loads(w.dump()))
        need = w.bond_status(uid)["request"]
        fresh = duplex.begin(w, uid, 0, need)
        self.refused(duplex.answer, w, ticket, need)
        w.offer(uid, need, 0)
        self.refused(duplex.answer, w, fresh, need)
        self.assertEqual(w.inventory["MIN-002"], 1)
        self.assertEqual(w, World.load(w.dump()))

    def test_full_series_and_last_crystal(self):
        w, uid = ready()
        for step in range(3):
            need = w.bond_status(uid)["request"]
            ticket = duplex.begin(w, uid, step, need)
            w = World.load(w.dump())
            self.assertEqual(duplex.answer(w, ticket, need), "bonded" if step == 2 else "correct")
            w = import_world(w.dump(), CATALOG)
        self.assertTrue(w.bond_status(uid)["ready"])
        self.assertEqual(w.inventory["MIN-002"], 0)
        self.assertEqual(sum(row["type"] == "duplex" for row in w.incidents), 3)
        self.refused(duplex.begin, w, uid, 3, "sun")

    def test_invalid_receipts_rejected_on_import(self):
        w, uid = ready()
        self.refused(duplex.begin, w, uid, False, "sun")
        self.refused(duplex.begin, w, uid, 0, "bogus")
        need = w.bond_status(uid)["request"]
        ticket = duplex.begin(w, uid, 0, need)
        self.refused(duplex.answer, w, ticket, "unknown")
        for edits in [dict(stock=-1), dict(extra=1), dict(step=True), dict(step=3), dict(uid="gone"),
                      dict(cycle=1), dict(charm=[]), dict(answer=need), dict(id="not a ticket"),
                      dict(wanted=False), dict(outcome="duplicate"), dict(outcome="correct", answer=need)]:
            data = json.loads(w.dump())
            data["duplex"].update(edits)
            with self.assertRaises(ValueError):
                World.load(json.dumps(data))
