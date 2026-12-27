"""Pack selections and content filters are distinct, reversible choices."""

from itertools import combinations
import json
import unittest

from cli import G
from packs import FILTERS, active_families, available, effective_packs, manifest
from world import World


def subsets(keys):
    for n in range(len(keys) + 1):
        for chosen in combinations(keys, n):
            yield sorted(chosen)


class ThemeFilters(unittest.TestCase):
    def setUp(self):
        self.w = World({"MIN-001": 8, "LIQ-002": 3, "LIQ-003": 6, "POU-004": 2})
        self.w.set_pack("DLC01", True)

    def invoke(self, family="DLC01-A1"):
        return self.w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype=family)

    def reject(self, action, *args):
        before = self.w.dump()
        with self.assertRaises(ValueError):
            action(*args)
        self.assertEqual(self.w.dump(), before)

    def test_every_enabled_and_hidden_combination(self):
        packs = manifest()
        rules = {p: set() for p in packs}
        for name, f in FILTERS.items():
            for pid in f["packs"]:
                self.assertFalse(packs[pid]["required"])
                rules[pid].add(name)
        tried = 0
        for group in subsets(set(packs) - {"CORE"}):
            active = ["CORE", *group]
            for hidden in subsets(FILTERS):
                expected = [p for p in active if rules[p].isdisjoint(hidden)]
                self.assertEqual(effective_packs(active, hidden), expected)
                tried += 1
        self.assertEqual(tried, 131072)

    def test_all_subsets_and_chibi_keep_separate_access(self):
        packs = manifest()
        mascots = {r["id"] for r in available(["DLC08"])}
        self.assertEqual(len(mascots), 15)
        self.assertEqual(mascots, {r["id"] for r in available(packs) if r["family"] == "Chibi"})
        self.assertEqual(set(packs["DLC08"]["tags"]), {"chibi", "nonsexual"})
        for tag, key in (
            ("chibi", "chibi"),
            ("adult_only", "adult"),
            ("graphic_violence", "violence"),
        ):
            self.assertEqual(
                {p for p, data in packs.items() if tag in data["tags"]}, set(FILTERS[key]["packs"])
            )
        self.assertEqual(
            {p for p, t in packs.items() if "chibi" in t["tags"] and "adult_only" in t["tags"]},
            set(),
        )
        # Resolve all 2,048 catalogs, including the 1,024 containing mascots.
        for group in subsets(set(packs) - {"CORE"}):
            enabled = ["CORE", *group]
            families = active_families(tuple(enabled))
            self.assertEqual(mascots & families, mascots if "DLC08" in group else set())
            self.assertEqual(
                {r["id"] for r in available(effective_packs(enabled, ["chibi"]))},
                families - mascots,
            )

    def test_seal_survives_filters_and_retains_stock(self):
        uid = self.invoke()
        self.w.transfer(uid, "physical")
        self.w.attune(uid)
        for index, count in enumerate(self.w.crypt["target"]):
            for _ in range(count):
                self.w.turn_ring(index, 1)
        self.w.set_filter("violence", True)
        self.w = World.load(self.w.dump())
        self.reject(self.invoke)
        self.reject(self.w.restore_echo)
        self.reject(self.w.offer, uid, "MIN-002", 0)
        self.assertTrue(self.w.seal_ready)
        self.assertEqual(self.w.enabled_packs, ["CORE", "DLC01"])
        self.assertNotIn("DLC01", self.w.active_packs)
        self.w.set_filter("violence", False)
        echo = self.w.restore_echo()
        self.assertEqual(self.w.entities[echo].echo_of, uid)

    def test_a_masked_donor_never_enters_a_new_lineage(self):
        uid = self.invoke()
        other = self.invoke("INF-3")
        self.assertEqual(self.w.entities[uid].genome.rig, self.w.entities[other].genome.rig)
        self.w.set_filter("violence", True)
        for a, b in [(uid, other), (other, uid)]:
            with self.assertRaisesRegex(ValueError, "Unavailable archetype"):
                self.w.hybridize(a, b, 11)
        with self.assertRaisesRegex(ValueError, "Unavailable archetype"):
            self.w.mutate(uid, "tail", "none")
        self.assertEqual(self.w.inventory["LIQ-003"], 6)

    def test_resume_reserved_chamber_and_dont_reenable_a_disabled_pack(self):
        uid = self.invoke()
        self.w.mirror_open(uid, "physical")
        self.w.mirror_probe("pulse")
        self.w.set_filter("violence", True)
        self.w = World.load(self.w.dump())
        self.reject(self.w.mirror_probe, "prism")
        self.w.set_pack("DLC01", False)
        self.w.set_filter("violence", False)
        self.reject(self.w.mirror_probe, "prism")
        self.w.set_pack("DLC01", True)
        self.w.mirror_probe("prism")

    def test_canonical_migration_and_malformed_filters(self):
        raw = self.w.dump()
        self.assertNotIn("content_filters", json.loads(raw))
        self.w.set_filter("adult", True)
        self.w.set_filter("adult", True)
        self.w.set_filter("adult", False)
        self.assertEqual(self.w.dump(), raw)
        self.reject(self.w.set_filter, "unknown", True)
        self.reject(self.w.set_filter, "horror", 1)
        self.reject(self.w.set_filter, {}, False)
        for bad in (None, "adult", ["core"], ["adult", "adult"], ["violence", "adult"], [{}], 42):
            with self.assertRaises(ValueError):
                World.load(json.dumps(dict(json.loads(raw), content_filters=bad)))

    def test_all_mascots_keep_only_sleep_play_and_care_with_every_pack_active(self):
        import bonds
        import companions

        self.assertEqual(set(companions.SIGNS), {"bow", "space"})
        expected = {"moon": ("slept", "sleeping"), "feather": ("played", "playing"),
                    "sun": ("care_received", "friendly")}
        self.assertEqual(set(bonds.CHARMS), set(expected))
        for card in available(["DLC08"]):
            with self.subTest(family=card["id"]):
                self.w = World({"MIN-001": 2}, enabled_packs=sorted(manifest()))
                uid = self.invoke(card["id"])
                entity = self.w.entities[uid]
                self.w.build_habitat("Panier", entity.genome.rig)
                self.w.transfer(uid, "Panier")
                wishes = set()
                for step in range(3):
                    wanted = self.w.bond_status(uid)["request"]
                    wishes.add(wanted)
                    for wrong in expected.keys() - {wanted}:
                        before = entity.memory.copy()
                        self.assertEqual(self.w.offer(uid, wrong, step), "wrong")
                        self.assertEqual(self.w.bond_status(uid)["reaction"], bonds.DECLINED[wrong])
                        self.assertEqual(before, entity.memory)
                    self.w.offer(uid, wanted, step)
                    self.assertEqual((entity.memory[-1], entity.behavior), expected[wanted])
                    self.assertTrue(self.w.bond_status(uid)["reaction"].startswith(bonds.ACCEPTED[wanted]))
                self.assertEqual(wishes, expected.keys())
                self.w.set_filter("chibi", True)
                self.assertFalse(self.w.bond_status(uid)["reaction"])
                self.assertNotIn(uid, companions.paths(self.w))
                self.w.set_filter("chibi", False)
                self.assertTrue(World.load(self.w.dump()).bond_status(uid)["ready"])
