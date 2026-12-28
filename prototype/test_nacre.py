"""Verifiable branchings, permanent links and two independent flood paths."""

import json
from copy import deepcopy
from itertools import product
from pathlib import Path
import unittest

from anatomy import MODULES
from cli import new_world
import currents
import metamorphosis as forms
import nacre
from world import World

PROFILES = json.loads(
    (Path(__file__).resolve().parents[1] / "data/creatures/rig_profiles.json").read_text()
)
RIG = {e["id"]: e["rig"] for e in PROFILES}
SAMPLE = {
    k: next(e["id"] for e in PROFILES if e["rig"] == k and e["pack"] == "CORE") for k in MODULES
}
SAMPLE.update(biped="INF-3", quadruped="INF-4", floating="SPE-1")


def members(*families):
    w = new_world()
    w.inventory = {"MIN-001": 16, "LIQ-003": 17, "ORG-002": 8, "MIN-002": 5, "LIQ-002": 7}
    ids = []
    for i, family in enumerate(families):
        uid = w.summon(
            ["origin", "form", "stability"],
            {"MIN-001": 1},
            42 + i,
            experimental=True,
            archetype=family,
        )
        name = "Port " + str(i)
        w.build_habitat(name, RIG[family])
        w.transfer(uid, name)
        ids.append(uid)
    return w, ids


def move(w, op, value=None):
    return nacre.act(w, w.nacre["revision"], op, value)


def begin(w, kind, ids, choice, course=0):
    return nacre.start(w, (w.nacre or nacre.blank())["revision"], kind, ids, choice, course)


def solve(w):
    count = 0
    while not (p := nacre.view(w)["trial"])["ready"]:
        assert p["hint"] is not None
        move(w, "surge", p["hint"])
        count += 1
    return count


class Currents(unittest.TestCase):
    def test_all_32_plates_start_at_the_designed_distance_and_save_each_surge(self):
        for i, table in enumerate(currents.TABLES):
            self.assertEqual(len(currents.PLATES[i]), 7)
            self.assertTrue(all(len(row) == 7 for row in currents.PLATES[i]))
            w = World()
            k = i % 8
            begin(w, forms.KINDS[i // 8], [], "practice", k)
            p = nacre.view(w)["trial"]
            self.assertEqual((p["index"], p["min"], p["left"]), (i, k + 3, k + 3))
            for j in range(k + 3):
                path = deepcopy(w.nacre["trial"]["path"])
                move(w, "surge", p["hint"])
                saved = w.dump()
                w = World.load(saved)
                move(w, "undo")
                self.assertEqual(w.nacre["trial"]["path"], path)
                move(w, "surge", p["hint"])
                p = nacre.view(w)["trial"]
                self.assertEqual(
                    p["pos"], currents.replay(table, path + [w.nacre["trial"]["path"][-1]])
                )
                self.assertEqual(p["left"], k + 2 - j)
            self.assertTrue(p["ready"])
            self.assertEqual(move(w, "finish"), [])
            self.assertFalse(w.entities or w.inventory or w.nacre["history"])
            self.assertEqual(nacre.view(World.load(w.dump()))["best"][i], k + 3)
            w.nacre["practice"][str(i)].pop()
            with self.assertRaises(ValueError):
                World.load(w.dump())

    def test_wall_stops_shared_source_block_and_shared_sink(self):
        board = dict(start=[24, 24], goal=[27, 27], rocks=[10, 31])
        self.assertIsNone(currents.push(board, [24, 24], 2))
        self.assertEqual(currents.push(board, [24, 24], 0), [17, 24])
        self.assertEqual(currents.push(board, [17, 24], 4), None)
        self.assertEqual(currents.push(board, [24, 26], 1), [25, 26])
        self.assertEqual(currents.push(board, [24, 27], 1), [27, 27])
        self.assertIsNone(currents.push(board, [27, 27], 7))

    def test_exhausted_moves_dead_end_and_rewind(self):
        w = World()
        begin(w, "fuse", [], "practice")
        for _ in range(currents.LIMIT):
            trial = nacre.view(w)["trial"]
            possible = (
                n
                for n in range(8)
                if (p := currents.push(currents.TABLES[0], trial["pos"], n)) and p != trial["goal"]
            )
            move(w, "surge", next(possible))
        w = World.load(w.dump())
        self.assertTrue(nacre.view(w)["trial"]["full"])
        self.assertIsNone(nacre.view(w)["trial"]["hint"])
        before = w.dump()
        with self.assertRaises(ValueError):
            move(w, "surge", 1)
        self.assertEqual(w.dump(), before)
        move(w, "reset")
        self.assertEqual(solve(w), 3)


class Nacre(unittest.TestCase):
    def test_cross_rig_fusions_pay_exactly_once_and_reproduce_the_projection(self):
        families = set()
        for i, (entry, option) in enumerate(product(forms.PAIRS, ("core", "wild"))):
            rigs = entry["rigs"]
            w, ids = members(*(SAMPLE[k] for k in rigs))
            if option == "wild":
                w.set_pack("DLC03", True)
            family = entry[option]
            self.assertEqual(RIG[family], "amorphous")
            families.add(family)
            begin(w, "fuse", ids, family, i % 8)
            shown = nacre.view(w)["trial"]["preview"][0]
            self.assertEqual(solve(w), i % 8 + 3)
            w = World.load(w.dump())
            revision = w.nacre["revision"]
            (uid,) = move(w, "finish")
            child = w.entities[uid]
            self.assertEqual(child.anatomy, shown["anatomy"])
            self.assertEqual(str(child.genome.seed), shown["genome"]["seed"])
            self.assertEqual(child.parents, ids)
            self.assertEqual(child.personality, w.entities[ids[0]].personality)
            self.assertEqual(child.anatomy["palette"], w.entities[ids[0]].anatomy["palette"])
            self.assertEqual(child.anatomy["surface"], w.entities[ids[1]].anatomy["surface"])
            self.assertEqual([w.inventory[k] for k in ("LIQ-003", "MIN-002")], [15, 4])
            raw = w.dump()
            with self.assertRaises(ValueError):
                nacre.act(w, revision, "finish")
            self.assertEqual(w.dump(), raw)
            self.assertEqual(World.load(raw).dump(), raw)
        self.assertEqual(len(families), 28)

    def test_division_has_one_unchanged_parent_and_two_distinct_descendants(self):
        for trait in forms.FIELDS:
            w, ids = members("MUT-2")
            src = w.entities[ids[0]]
            origin = src.anatomy.copy()
            begin(w, "split", ids, trait)
            solve(w)
            a, b = move(w, "finish")
            kids = [w.entities[k] for k in [a, b]]
            self.assertEqual(src.anatomy, origin)
            self.assertEqual([e.parents for e in kids], [ids, ids])
            self.assertNotEqual(kids[0].genome.seed, kids[1].genome.seed)
            self.assertNotEqual(kids[0].anatomy[trait], kids[1].anatomy[trait])
            self.assertEqual([e.anatomy["scale_percent"] for e in kids], [75, 125])
            for uid in (a, b, ids[0]):
                e = w.entities[uid]
                if not e.habitat:
                    room = "Bassin " + str(len(w.habitats))
                    w.build_habitat(room, e.genome.rig)
                    w.transfer(uid, room)
                w.mutate(
                    uid,
                    trait,
                    next(n for n in MODULES[e.genome.rig][trait] if n != e.anatomy[trait]),
                )
            raw = w.dump()
            self.assertEqual(World.load(raw).dump(), raw)
            begin(w, "split", [a], "arms", 2)
            solve(w)
            younger = move(w, "finish")
            self.assertEqual(World.load(w.dump()).entities[younger[1]].parents, [a])

    def test_borrowing_copies_a_real_character_and_preserves_its_evidence(self):
        w, ids = members("MUT-2", "MUT-3")
        a, b = [w.entities[k] for k in ids]
        if a.anatomy["eyes"] == b.anatomy["eyes"]:
            w.mutate(ids[1], "eyes", next(i for i in [2, 6, 0] if i != a.anatomy["eyes"]))
        initial = a.anatomy["eyes"]
        end = b.anatomy["eyes"]
        gel = w.inventory["LIQ-003"]
        begin(w, "borrow", ids, "eyes")
        solve(w)
        self.assertEqual(move(w, "finish"), [])
        self.assertEqual(a.anatomy["eyes"], end)
        self.assertEqual(a.mutations[-1], dict(before=initial, after=end, age=0, trait="eyes"))
        self.assertEqual(gel - w.inventory["LIQ-003"], 1)
        w.mutate(ids[1], "eyes", initial)
        w.mutate(ids[0], "eyes", initial)
        raw = w.dump()
        self.assertEqual(World.load(raw).dump(), raw)

    def test_current_conserves_charge_stops_in_a_power_cut_and_respects_filters(self):
        w, ids = members("INF-3", "SPE-1", "INF-4")
        begin(w, "link", ids[:2], "current")
        solve(w)
        move(w, "finish")
        with self.assertRaises(ValueError):
            begin(w, "link", ids[1:], "current")
        a, b, c = [w.entities[k] for k in ids]
        a.energy = 60
        for _ in range(3):
            w.tick()
        w.set_power(a.habitat, False)
        w.tick()
        self.assertEqual(w.nacre["history"][0]["tie"]["hours"], 3)
        w.set_power(a.habitat, True)
        w.mask_family("SPE-1", True)
        w.tick()
        self.assertFalse(nacre.view(w)["history"])
        w.mask_family("SPE-1", False)
        before = a.energy + b.energy
        w.tick()
        self.assertEqual(a.energy + b.energy, before - 2)
        self.assertEqual((a.energy, b.energy), (60, 88))
        w = World.load(w.dump())
        link = nacre.view(w)["history"][0]
        self.assertEqual(link["tie"]["flow"], 6)
        self.assertEqual(link["tie"]["last"], dict(cycle=6, delta=6))
        move(w, "untie", 0)
        self.assertEqual(nacre.view(w)["paired"], [])
        begin(w, "link", ids[1:], "current")
        solve(w)
        move(w, "finish")
        w = World.load(w.dump())
        self.assertEqual(nacre.view(w)["paired"], ids[1:])

    def test_locked_or_modified_plan_cannot_swallow_the_fee(self):
        w, ids = members("INF-3", "INF-4")
        begin(w, "fuse", ids, "MUT-1")
        solve(w)
        w.mask_family("MUT-1", True)
        self.assertEqual(nacre.view(w)["trial"], dict(blocked="hidden"))
        before = w.dump()
        with self.assertRaises(ValueError):
            move(w, "finish")
        self.assertEqual(w.dump(), before)
        w.mask_family("MUT-1", False)
        w.inventory["MIN-002"] = 0
        with self.assertRaises(ValueError):
            move(w, "finish")
        self.assertEqual(w.inventory["LIQ-003"], 17)
        w.inventory["MIN-002"] = 1
        e = w.entities[ids[0]]
        w.mutate(ids[0], "arms", 6 - e.anatomy["arms"])
        self.assertEqual(nacre.view(w)["trial"]["blocked"], "changed")
        before = w.dump()
        with self.assertRaises(ValueError):
            move(w, "finish")
        self.assertEqual(w.dump(), before)
        w = World.load(before)
        move(w, "cancel")
        self.assertFalse(w.nacre["trial"])

    def test_invalid_movements_and_corrupt_history_are_rejected(self):
        w, ids = members("INF-3", "INF-4")
        for kind, bad, choice, level in (
            ("bad", ids, "MUT-1", 1),
            ("fuse", ids, "MUT-2", 0),
            ("link", ids, "current", True),
            ("split", ids[:1], "arms", 1),
            ("fuse", ids[:1] * 2, "MUT-1", 0),
        ):
            with self.assertRaises(ValueError):
                begin(w, kind, bad, choice, level)
        begin(w, "fuse", ids, "MUT-1")
        for n in [False, -1, 8, 1.5, {}, None, "1"]:
            with self.assertRaises(ValueError):
                move(w, "surge", n)
        with self.assertRaises(ValueError):
            move(w, "finish")
        solve(w)
        (child,) = move(w, "finish")
        raw = json.loads(w.dump())
        for corrupt in [
            lambda d: d.pop("nacre"),
            lambda d: d["nacre"]["history"][0]["path"].clear(),
            lambda d: d["nacre"]["history"][0]["children"].clear(),
            lambda d: d["nacre"]["history"][0]["plan"].update(edits=[1, 0]),
            lambda d: d["nacre"].update(revision=1),
            lambda d: d["entities"][child].update(parents=[ids[0]]),
            lambda d: d["entities"][child]["genome"].update(seed=6),
            lambda d: d["entities"][child]["anatomy"].update(eyes=1),
        ]:
            broken = deepcopy(raw)
            corrupt(broken)
            with self.assertRaises(ValueError):
                World.load(json.dumps(broken))
