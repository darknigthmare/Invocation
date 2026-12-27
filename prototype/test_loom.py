"""Heritable appearance, historical choices and the intentional 3-gel variant."""

from copy import deepcopy
import itertools
import json
from pathlib import Path
import unittest

from anatomy import MODULES
from world import World

PROFILES = json.loads(
    (Path(__file__).resolve().parents[1] / "data/creatures/rig_profiles.json").read_text()
)


def couple(rig="biped"):
    w = World({"MIN-001": 18, "LIQ-002": 4, "LIQ-003": 15})
    ids = []
    for i, entry in enumerate([e for e in PROFILES if e["rig"] == rig and e["pack"] == "CORE"][:2]):
        uid = w.summon(
            ["origin", "form", "stability"],
            {"MIN-001": 1},
            781 + i,
            experimental=True,
            archetype=entry["id"],
        )
        w.build_habitat("pièce " + str(i), rig)
        w.transfer(uid, "pièce " + str(i))
        ids.append(uid)
    return w, ids


def patterns(w, ids):
    a, b = ids
    p, q = [w.entities[k].anatomy for k in ids]
    options = [k for k in p if k in q and p[k] != q[k]]
    for root in ids:
        for combination in itertools.product(ids, repeat=len(options)):
            yield dict(
                first=a,
                second=b,
                seed=-1,
                root=root,
                choices=dict(zip(options, combination)),
                cuts={k: len(w.entities[k].mutations) for k in ids},
            )


def change(w, uid):
    e = w.entities[uid]
    value = next(v for v in MODULES[e.genome.rig]["eyes"] if v != e.anatomy["eyes"])
    w.mutate(uid, "eyes", value)


class LoomTests(unittest.TestCase):
    def test_all_choices_for_eight_body_types(self):
        for rig in MODULES:
            source, ids = couple(rig)
            for args in patterns(source, ids):
                w = deepcopy(source)
                key = w.weave(**args)
                child = w.entities[key]
                root = w.entities[args["root"]]
                self.assertEqual(root.genome.family, child.genome.family)
                self.assertEqual(root.personality, child.personality)
                self.assertEqual(child.genome.version, 9)
                self.assertEqual(child.genome.seed, 2**64 - 1)
                self.assertEqual(child.parents, sorted(ids))
                record = w.transmissions[key]
                for k, v in child.anatomy.items():
                    donor = args["choices"].get(k, ids[0])
                    self.assertEqual(v, w.entities[donor].anatomy[k])
                    self.assertEqual(
                        record["traits"][k],
                        child.parents.index(donor) + 1 if k in args["choices"] else 3,
                    )
                for donor in child.parents:
                    self.assertEqual((w.entities[donor].energy, w.entities[donor].stress), (80, 10))
                self.assertEqual(w.inventory["LIQ-003"], 12)
                self.assertEqual(World.load(w.dump()).entities[key], child)

    def test_no_payment_for_incomplete_or_stale_threads(self):
        w, ids = couple("flying")
        a, b = ids
        request = next(patterns(w, ids))
        self.assertTrue(request["choices"])

        def refused(**overrides):
            before = w.dump()
            with self.assertRaises(ValueError):
                w.weave(**{**request, **overrides})
            self.assertEqual(before, w.dump())

        refused(root="missing")
        refused(root=[])
        refused(first=b)
        refused(first=None)
        refused(choices={})
        refused(choices=[])
        refused(choices={**request["choices"], "legs": a})
        refused(choices=dict.fromkeys(request["choices"], "missing"))
        refused(seed=2**64)
        refused(seed=-(2**63) - 1)
        refused(seed=True)
        for v in (1, False, -1, 1.0, {}):
            refused(cuts={a: v, b: 0})
        w.set_power(w.entities[a].habitat, False)
        refused()
        w.set_power(w.entities[a].habitat, True)
        w.inventory["LIQ-003"] = 2
        refused()
        w.inventory["LIQ-003"] = 5
        change(w, a)
        refused()

    def test_both_parents_and_the_child_change_at_the_same_age_then_echo(self):
        w, ids = couple()
        for uid in ids:
            change(w, uid)
        key = w.weave(**next(patterns(w, ids)))
        note = deepcopy(w.transmissions[key])
        self.assertEqual(note["loom"]["cuts"], [1, 1])
        w.transfer(key, "physical")
        for uid in [*ids, key]:
            change(w, uid)
        self.assertEqual(w.cycles, 0)
        w.attune(key)
        for ring, n in enumerate(w.crypt["target"]):
            for _ in range(n):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        change(w, key)
        resumed = World.load(w.dump())
        self.assertEqual(resumed.transmissions[key], note)
        self.assertEqual(resumed.entities[echo].echo_of, key)
        self.assertNotEqual(resumed.entities[echo].anatomy, resumed.entities[key].anatomy)
        self.assertEqual(resumed.entities[echo].genome, resumed.entities[key].genome)
        self.assertEqual(resumed.dump(), w.dump())

    def test_missing_traits_from_older_donors_are_attributed_to_the_one_source(self):
        w, ids = couple()
        original = w.hybridize(*ids, 141)
        w.transfer(original, "physical")
        key = w.weave(**next(patterns(w, [ids[1], original])))
        expected = w.entities[key].parents.index(ids[1]) + 1
        for k in ["surface", "palette", "scale_percent"]:
            self.assertNotIn(k, w.entities[original].anatomy)
            self.assertEqual(w.transmissions[key]["traits"][k], expected)
        self.assertEqual(World.load(w.dump()).dump(), w.dump())

    def test_mutated_records_cannot_change_parentage_or_introduce_a_third_value(self):
        w, ids = couple("flying")
        key = w.weave(**next(patterns(w, ids)))
        tree = json.loads(w.dump())

        def invalid(change):
            saved = deepcopy(tree)
            change(saved["transmissions"][key], saved["entities"][key])
            with self.assertRaises(ValueError):
                World.load(json.dumps(saved))

        for field, value in (
            ("seed", "-01"),
            ("seed", 1),
            ("seed", "0"),
            ("cuts", [False, 0]),
            ("cuts", [1, 0]),
            ("root", True),
            ("root", 2),
        ):
            invalid(lambda n, e: n["loom"].update({field: value}))
        for field, value in (("legs", False), ("legs", 1), ("wings", 7), ("feathers", 2)):
            invalid(lambda n, e: n["traits"].update({field: value}))
        invalid(lambda n, e: e["anatomy"].update(wings=8))
        invalid(lambda n, e: e["genome"].update(family="INF-3"))
        invalid(lambda n, e: e["parents"].reverse())
        invalid(lambda n, e: n.pop("loom"))
        del tree["transmissions"]
        with self.assertRaises(ValueError):
            World.load(json.dumps(tree))


if __name__ == "__main__":
    unittest.main()
