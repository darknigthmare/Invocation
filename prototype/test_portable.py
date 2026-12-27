"""Portable save validation is independent of the server signing path."""
import json
import unittest
from pathlib import Path

from astral import ASTRAL
from cli import G, new_world
from estate import EGGS
from economy import market_catalog
from portable import import_world
from tide_trace import sample

DATA = Path(__file__).resolve().parents[1] / "data"
CATALOG = {
    "ingredients": [{"id": key} for key in market_catalog()],
    "rigs": json.loads((DATA / "creatures/rig_profiles.json").read_text("utf-8")),
}


class PortableTests(unittest.TestCase):
    def setUp(self):
        self.world = new_world()
        self.world.inventory = {"MIN-001": 9, "LIQ-002": 4, "LIQ-003": 3}
        self.key = self.world.summon(G, {"MIN-001": 1}, 2**64 - 1, experimental=True, archetype="INF-3")

    def round_trip(self):
        data = self.world.dump()
        result = import_world(data, CATALOG)
        self.assertEqual(result.dump(), data)
        return result

    def reject(self):
        with self.assertRaises((ValueError, KeyError, TypeError)):
            self.round_trip()

    def test_device_settings_accept_legacy_saves_and_reject_invalid_overrides(self):
        w = self.world
        for key in ("feeder", "cleaner", "backup"):
            w.install("physical", key)
        self.round_trip()
        for key, value in (("feeder", 25), ("cleaner", 20), ("backup", 1)):
            w.set_threshold("physical", key, value)
        self.round_trip()
        for key, bad in (("backup", True), ("backup", 3), ("feeder", 20), ("cleaner", "35")):
            unit = w.devices["physical"][key]
            saved = unit["threshold"]
            unit["threshold"] = bad
            self.reject()
            unit["threshold"] = saved

    def test_pre_dream_world_preserves_egg_ray_and_reserved_airlock(self):
        w = self.world
        w.inventory.update(EGGS["SPE-1"]["ingredients"])
        w.incubate("SPE-1", 42)
        w.inventory.update({"ORG-002": 3, "LIQ-001": 1, "LIQ-002": 1})
        ray = w.tide_cast(40, 4, sample("ring"), 42)
        w.mirror_open(self.key, "physical")
        w.mirror_probe("pulse")
        previous = json.loads(w.dump())
        del previous["dream"]
        for row in previous["entities"].values():
            del row["dream"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)
        del previous["egg"]["specimen"]["dream"]
        revived = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(revived.dump(), w.dump())
        for i, kind in enumerate(("moon", "sun", "star")):
            revived.dream_weave(i, kind, 2**64 - 1)
        for prism in (0, 0, 2, 1):
            revived.dream_turn(prism)
            revived.tick()
            revived = import_world(revived.dump(), CATALOG)
        revived.dream_hatch(1)
        revived = import_world(revived.dump(), CATALOG)
        self.assertEqual((revived.mirror, revived.egg), (w.mirror, w.egg))
        self.assertEqual(revived.entities[ray].tide, w.entities[ray].tide)
        self.assertEqual(revived.vials, w.vials)
        self.assertEqual(revived.dream["nests"][2]["hours"], [1, 2, 4])

    def test_invalid_dream_state_and_impossible_prism_histories_are_refused(self):
        w = self.world
        w.claimed.append("dream")
        self.reject()
        w.claimed.clear()
        w.inventory.update({"ORG-002": 3})
        for i in range(3):
            w.dream_weave(i, "moon", 42)
        w.tick()
        state = w.dream
        self.round_trip()
        for bad in (None, {}, [], {"prism": 0}, {**state, "nests": [None] * 4},
                    {**state, "prism": True}, {**state, "prism": 3}, {**state, "extra": False}):
            w.dream = bad
            self.reject()
        w.dream = state
        nests = w.dream["nests"]
        first = nests[0]
        for field, value in (("seed", 42), ("seed", "042"), ("seed", "-0"), ("seed", str(2**64)),
                             ("started", 1), ("started", False), ("step", True), ("step", 3),
                             ("hours", []), ("hours", [True]), ("hours", [2]), ("kind", "other"),
                             ("hatched", 1)):
            nests[0] = {**first, field: value}
            self.reject()
        # At time 1, each moon needs a different position. Zero or two
        # advances cannot be produced by any one setting of the prism.
        nests[0] = nests[1].copy()
        self.reject()
        nests[0] = first
        nests[1] = first.copy()
        self.reject()
        # A sun in slot II needs the same first setting as the moon in I.
        nests[1]["kind"] = "sun"
        self.round_trip()
        nests[1].update(step=0, hours=[])
        self.reject()

    def test_dream_birth_replay_and_reuse_of_a_single_nest(self):
        w = self.world
        w.inventory.update({"ORG-002": 2})
        w.dream_weave(0, "moon", -(2**63))
        for p in (0, 2, 1):
            w.dream_turn(p)
            w.tick()
        uid = w.dream_hatch(0)
        e = w.entities[uid]
        w.claim("dream")
        w.dream_weave(0, "moon", 42)
        self.round_trip()
        w.dream["nests"][0]["started"] = 2
        self.reject()
        w.dream["nests"][0]["started"] = 3
        recipe = e.dream
        for key in recipe:
            e.dream = recipe.copy()
            del e.dream[key]
            self.reject()
        for field, value in (("index", True), ("seed", "42"), ("kind", "sun"),
                             ("hatched", 2), ("started", -1), ("hours", [1, 2, 2]),
                             ("hours", [1, 3, 2]), ("hours", [1, 2, 4]), ("step", 3)):
            e.dream = {**recipe, field: value}
            self.reject()
        e.dream = None
        self.reject()
        e.dream = recipe
        e.anatomy["palette"] = "ember"
        self.reject()
        e.anatomy["palette"] = "verdigris"
        w.build_habitat("Volière", "flying")
        w.transfer(uid, "Volière")
        w.mutate(uid, "wings", 2)
        self.round_trip()
        e.mutations.clear()
        self.reject()

    def test_punctuation_and_interrupted_seal(self):
        w = self.world
        name = "L’antre d’Ombre (étage-2)"
        w.build_habitat(name, "biped")
        w.transfer(self.key, name)
        w.rename(self.key, "L'Éclat-d’or")
        w.annotate(self.key, 'Force < 100 %, humeur "joyeuse".\nAtelier & crypte.')
        w.interact(self.key, "feed")
        w.attune(self.key)
        w.turn_ring(1, -1)
        w.set_power(name, False)
        restored = self.round_trip()
        self.assertEqual(restored.crypt["rings"], [0, 5, 0])
        restored.turn_ring(1, 1)
        restored.tick()
        w.crypt["rings"] = [0, 6, 0]
        self.reject()

    def test_empty_inventory_and_expedition(self):
        self.world.inventory = {}
        self.world.depart("frost")
        self.round_trip()
        self.world.collect(1)
        self.round_trip().return_home()
        self.world.expedition["collected"].append(1)
        self.reject()

    def test_echo_and_egg(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.attune(self.key)
        for i, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(i, 1)
        w.restore_echo()
        w.inventory = EGGS["SPE-1"]["ingredients"].copy()
        w.incubate("SPE-1", -(2**63))
        self.round_trip()
        w.egg.schedule["light"] = []
        self.reject()

    def test_order_and_price(self):
        w = self.world
        order = w.order("MIN-001", 2)
        self.round_trip()
        for _ in range(12):
            w.tick()
        w.open_order(order)
        self.round_trip().store_order(order)
        w.orders[0]["total"] = -1
        self.reject()

    def test_breach_transfer_checks_timing_room_pattern_and_progress(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.start_breach("physical")
        w.tick()
        self.round_trip()
        breach = w.breaches["physical"]
        target = breach["target"]
        for field, value in (
            ("started", -1), ("started", True), ("deadline", 4), ("deadline", 3.0),
            ("isolated", -1), ("isolated", False), ("isolated", 2),
            ("progress", True), ("progress", 1), ("progress", -1),
            ("target", target[::-1]), ("target", list(map(float, target))),
        ):
            with self.subTest(field=field, value=value):
                w.breaches["physical"] = {**breach, field: value}
                self.reject()
        w.breaches = {"missing": breach}
        self.reject()
        w.breaches = {"physical": breach}
        w.isolate_breach("physical")
        w.press_symbol("physical", target[0])
        for _ in range(5):
            w.tick()
        restored = self.round_trip()
        self.assertEqual(restored.press_symbol("physical", target[1]), "correct")
        self.assertEqual(restored.press_symbol("physical", target[2]), "sealed")
        self.assertEqual(restored.claim("warden"), 40)
        self.assertEqual(import_world(restored.dump(), CATALOG).sealed, 1)
        breach["progress"] = 3
        self.reject()
        breach["progress"] = 1
        w.sealed = False
        self.reject()
        w.sealed = 0
        w.claimed.append("warden")
        self.reject()

    def test_pre_mirror_layout_and_incomplete_blocks(self):
        previous = json.loads(self.world.dump())
        for missing in ("mirror", "reports"):
            partial = previous.copy()
            del partial[missing]
            with self.assertRaises(ValueError):
                import_world(json.dumps(partial, sort_keys=True), CATALOG)
        del previous["mirror"], previous["reports"]
        self.assertEqual(import_world(json.dumps(previous, sort_keys=True), CATALOG).dump(), self.world.dump())

    def test_mirror_rejects_spoofed_readings_stages_and_occupied_destination(self):
        w = self.world
        other = w.summon(G, {"MIN-001": 1}, 42, experimental=True, archetype="INF-3")
        w.build_habitat("Atelier", "biped")
        w.transfer(other, "Atelier")
        w.mirror_open(self.key, "physical")
        w.mirror_probe("prism")
        self.round_trip()
        scan = w.mirror
        for changes in ({"uid": "unknown"}, {"uid": False}, {"room": "spectral"}, {"room": "Atelier"},
                        {"room": "missing"}, {"mistakes": True}, {"mistakes": -1}, {"step": False}, {"step": 1},
                        {"prism": 1}, {"pulse": 0}, {"stage": "clear"}, {"stage": "crossing", "step": 2},
                        {"stage": "done"}, {"readings": []}, {"target": {}}, {"side": 0}):
            with self.subTest(changes=changes):
                w.mirror = {**scan, **changes}
                self.reject()
        w.mirror = scan
        w.mirror_probe("pulse")
        w.mirror_choose(w.entities[self.key].genome.seed % 2)
        self.round_trip()
        w.mirror_advance()
        w.set_power("physical", False)
        self.round_trip()
        crossing = w.mirror
        for changes in ({"stage": "clear"}, {"pulse": False}, {"step": 0}, {"step": 4}, {"step": 2.0}):
            w.mirror = {**crossing, **changes}
            self.reject()
        w.mirror = crossing
        w.set_power("physical", True)
        for _ in range(3):
            w.mirror_advance()
        w.claim("mirror")
        self.round_trip()
        report = w.reports[self.key]
        for changes in ({"cycle": 1}, {"cycle": False}, {"room": "spectral"}, {"room": "unknown"},
                        {"mistakes": 0.0}, {"mistakes": -1}, {"side": True}, {"side": 1 - report["side"]},
                        {"reward": 75}):
            with self.subTest(changes=changes):
                w.reports = {self.key: {**report, **changes}}
                self.reject()
        for invalid in ({"absent": report}, [], {}, None):
            w.reports = invalid
            self.reject()

    def test_legacy_06_exports_require_the_complete_original_layout(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.order("MIN-001", 2)
        w.tick()
        previous = json.loads(w.dump())
        del previous["wing"], previous["breaches"], previous["bonds"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)
        del previous["sealed"], previous["scenario"]
        imported = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(imported.dump(), w.dump())
        self.assertEqual(imported.scenario, "classic")
        imported.start_breach("physical")
        self.assertIn("physical", imported.breaches)
        del previous["orders"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)

    def test_legacy_07_exports_keep_a_partial_seal_and_gain_a_fresh_wing(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.start_breach("physical")
        w.isolate_breach("physical")
        w.press_symbol("physical", w.breaches["physical"]["target"][0])
        previous = json.loads(w.dump())
        del previous["wing"], previous["bonds"]
        restored = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(restored.dump(), w.dump())
        restored.wing_move("dome", 8)
        self.assertEqual(restored.breaches["physical"]["progress"], 1)
        self.assertEqual(w.wing["rooms"]["dome"], 3)
        previous["claimed"].append("architect")
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)

    def test_old_scout_and_incomplete_conversation_survive_transfer(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.wing_patrol(True)
        w.tick()
        previous = json.loads(w.dump())
        del previous["bonds"]
        imported = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(imported.dump(), w.dump())
        first = w.bond_status(self.key)["request"]
        w.offer(self.key, first, 0)
        w.offer(self.key, first, 1)
        restored = self.round_trip()
        self.assertFalse(restored.bond_status(self.key)["accepted"])
        for step in (1, 2):
            restored.offer(self.key, restored.bond_status(self.key)["request"], step)
        restored.set_power("physical", False)
        for _ in range(3):
            restored.tick()
        restored.recall(self.key)
        self.assertEqual(restored.claim("bond"), 55)
        self.assertEqual(import_world(restored.dump(), CATALOG).bond_status(self.key)["recalls"], 1)

    def test_reject_inconsistent_bond_records_and_unearned_claims(self):
        w = self.world
        w.transfer(self.key, "physical")
        status = w.bond_status(self.key)
        w.offer(self.key, status["request"], 0)
        record = w.bonds[self.key]
        w.bonds = {"unknown": record}
        self.reject()
        for field, value in (("played", ["moon", "moon"]), ("played", ["other"]), ("played", "moon"),
                             ("recalls", True), ("recalls", 1), ("recalls", -1), ("ready", True),
                             ("miss", {"wanted": "sun", "offered": "sun"}),
                             ("miss", {"wanted": status["request"], "offered": "moon"}),
                             ("miss", {"wanted": "sun", "offered": None}), ("miss", [])):
            w.bonds = {self.key: {**record, field: value}}
            self.reject()
        for key in record:
            w.bonds = {self.key: record.copy()}
            del w.bonds[self.key][key]
            self.reject()
        w.bonds = {self.key: record}
        w.claimed.append("bond")
        self.reject()

    def test_legacy_09_recipe_migration_handles_eggs_bonds_and_partial_new_fields(self):
        w = self.world
        w.transfer(self.key, "physical")
        w.offer(self.key, w.bond_status(self.key)["request"], 0)
        w.inventory.update(EGGS["SPE-1"]["ingredients"])
        w.incubate("SPE-1", -(2**63))
        previous = json.loads(w.dump())
        del previous["vials"], previous["entities"][self.key]["astral"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)
        del previous["egg"]["specimen"]["astral"]
        revived = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(revived.dump(), w.dump())
        revived.inventory.update({"MIN-002": 1, "LIQ-001": 1})
        revived.distill("LIQ-001", 60, ASTRAL["points"], 42)
        self.assertEqual(import_world(revived.dump(), CATALOG).vials["LIQ-001"], 40)

    def test_pre_tide_world_preserves_egg_dragon_and_reserved_airlock(self):
        w = self.world
        w.inventory.update(EGGS["SPE-1"]["ingredients"])
        w.incubate("SPE-1", 42)
        w.inventory.update({"MIN-002": 1, "LIQ-001": 1, "LIQ-002": 1})
        dragon = w.distill("LIQ-001", 60, ASTRAL["points"], 42)
        w.mirror_open(self.key, "physical")
        w.mirror_probe("pulse")
        previous = json.loads(w.dump())
        for row in previous["entities"].values():
            del row["tide"]
        with self.assertRaises(ValueError):
            import_world(json.dumps(previous, sort_keys=True), CATALOG)
        del previous["egg"]["specimen"]["tide"]
        revived = import_world(json.dumps(previous, sort_keys=True), CATALOG)
        self.assertEqual(revived.dump(), w.dump())
        revived.tide_cast(40, 4, sample("ring"), 42)
        restored = import_world(revived.dump(), CATALOG)
        self.assertEqual(restored.vials, {"LIQ-001": 0, "LIQ-002": 40})
        self.assertEqual(restored.entities[dragon], w.entities[dragon])
        self.assertEqual((restored.mirror, restored.egg), (w.mirror, w.egg))

    def test_tide_transfer_recomputes_genome_appearance_and_both_remnants(self):
        w = self.world
        w.claimed.append("tide")
        self.reject()
        w.claimed.clear()
        w.inventory["LIQ-001"] = 1
        uid = w.tide_cast(36, 1, sample("eight"), 2**64 - 1)
        w.claim("tide")
        e = w.entities[uid]
        recipe = e.tide
        self.round_trip()
        for key in recipe:
            e.tide = recipe.copy()
            del e.tide[key]
            self.reject()
        for field, value in (("seed", 42), ("seed", "42"), ("seed", "18446744073709551616"),
                             ("ichor", 80), ("ichor", 36.0), ("turns", True), ("turns", 7),
                             ("path", sample("ring")), ("path", sample("eight")[:5]),
                             ("motif", "ring"), ("pollution", 0), ("pollution", 30.0),
                             ("placed", True)):
            e.tide = {**recipe, field: value}
            self.reject()
        e.tide = None
        self.reject()
        e.tide = recipe
        w.entities[self.key].tide = recipe
        self.reject()
        w.entities[self.key].tide = None
        for key in w.vials:
            w.vials[key] += 1
            self.reject()
            w.vials[key] -= 1
        e.anatomy["eyes"] = 2
        self.reject()
        e.anatomy["eyes"] = 4
        w.build_habitat("Bassin", "serpentine")
        w.transfer(uid, "Bassin")
        w.mutate(uid, "eyes", 2)
        revived = self.round_trip()
        self.assertTrue(revived.tide_placed(uid))
        e.mutations[-1]["before"] = 2
        self.reject()

    def test_astral_transfer_validates_inputs_output_and_partial_vials(self):
        w = self.world
        w.claimed.append("dragon")
        self.reject()
        w.claimed.clear()
        w.inventory.update({"MIN-002": 2, "LIQ-001": 1})
        uid = w.distill("LIQ-001", 60, ASTRAL["points"], 2**64 - 1)
        w.claim("dragon")
        e = w.entities[uid]
        recipe = e.astral
        vials = w.vials
        for invalid in (None, {}, {"LIQ-001": 40}, {**vials, "extra": 0},
                        {**vials, "LIQ-001": 39}, {**vials, "LIQ-001": 40.0},
                        {**vials, "LIQ-002": 100}, {**vials, "LIQ-002": False}):
            w.vials = invalid
            self.reject()
        w.vials = vials
        for key in recipe:
            e.astral = recipe.copy()
            del e.astral[key]
            self.reject()
        for field, value in (("seed", 42), ("seed", "42"), ("seed", "18446744073709551616"),
                             ("liquid", "LIQ-002"), ("dose", 40), ("dose", 60.0),
                             ("grade", 2), ("grade", 3.0), ("score", 99), ("score", 100.0),
                             ("path", recipe["path"][::-1]), ("path", recipe["path"][:-1]),
                             ("direction", "reverse"), ("family", "REP-110")):
            e.astral = {**recipe, field: value}
            self.reject()
        e.astral = None
        self.reject()
        e.astral = recipe
        w.entities[self.key].astral = recipe
        self.reject()
        w.entities[self.key].astral = None
        e.anatomy["wings"] = 2
        self.reject()
        e.anatomy["wings"] = 4
        revived = self.round_trip()
        revived.distill("LIQ-001", 40, ASTRAL["points"], 0)
        self.assertEqual(revived.vials["LIQ-001"], 0)
        self.assertEqual(revived.inventory["LIQ-001"], 0)
        self.assertEqual(import_world(revived.dump(), CATALOG).dump(), revived.dump())

    def test_astral_echo_import_keeps_original_mutations_and_rejects_duplicate_recipes(self):
        w = self.world
        w.inventory.update({"MIN-002": 1, "LIQ-001": 1})
        uid = w.distill("LIQ-001", 60, ASTRAL["points"], 42)
        w.build_habitat("Tour", "flying")
        w.transfer(uid, "Tour")
        w.mutate(uid, "eyes", 2)
        w.attune(uid)
        for ring, count in enumerate(w.crypt["target"]):
            for _ in range(count):
                w.turn_ring(ring, 1)
        echo = w.restore_echo()
        w.mutate(uid, "wings", 2)
        self.round_trip()
        w.entities[echo].astral = w.entities[uid].astral
        self.reject()
        w.entities[echo].astral = None
        w.entities[echo].anatomy["tail"] = "feathered"
        self.reject()
        w.entities[echo].anatomy["tail"] = "spined"
        w.entities[uid].mutations[-1]["after"] = 4
        self.reject()

    def test_wing_partial_growth_and_power_resume_after_transfer(self):
        w = self.world
        w.wing_walk("store")
        w.wing_seed()
        w.wing_walk("dome")
        w.wing_plant()
        w.tick()
        w.wing_move("dome", 8)
        w.wing_walk("gate")
        w.wing_power()
        restored = self.round_trip()
        restored.tick()
        self.assertEqual(restored.wing["growth"], 1)
        restored.wing_power()
        restored.tick()
        restored.tick()
        restored.wing_walk("dome")
        self.assertEqual(restored.wing_harvest()["quantity"], 3)
        self.assertEqual(restored.claim("architect"), 45)
        self.assertEqual(import_world(restored.dump(), CATALOG).wing["harvests"], 1)

    def test_wing_import_rejects_malformed_or_impossible_states(self):
        w = self.world
        for _ in range(5):
            w.tick()
        wing = w.wing
        # A connected lab is a legal fourth room since 0.18. Other extensions
        # and a lab separated from all three rooms must still be rejected.
        w.wing = {**wing, "rooms": {"gate": 7, "store": 4, "dome": 1, "lab": 0}}
        self.assertEqual(self.round_trip().wing["rooms"], w.wing["rooms"])
        for rooms in (None, [], {"gate": 7}, {"gate": 7, "store": 4, "dome": 1, "attic": 0},
                      {"gate": 7, "store": 4, "dome": 3, "lab": 2},
                      {"gate": 6, "store": 4, "dome": 3}, {"gate": 7, "store": 4, "dome": 4},
                      {"gate": 7, "store": 4, "dome": True}, {"gate": 7, "store": 4, "dome": 3.0},
                      {"gate": 7, "store": 8, "dome": 9}, {"gate": 7, "store": 4, "dome": 0}):
            w.wing = {**wing, "rooms": rooms}
            self.reject()
        for field, value in (("seed", 1), ("power", 0), ("growth", False), ("growth", 1.0),
                             ("growth", -1), ("growth", 4), ("harvests", -1), ("harvests", True),
                             ("harvests", 2), ("at", "roof"), ("at", []), ("vein", 8)):
            w.wing = {**wing, field: value}
            self.reject()
        w.wing = {**wing, "harvests": 1, "growth": 3}
        self.reject()
        w.wing = {**wing, "seed": True, "growth": 0}
        self.reject()
        for key in wing.keys() - {"scout"}:
            w.wing = wing.copy()
            del w.wing[key]
            self.reject()
        w.wing = wing
        w.claimed.append("architect")
        self.reject()

    def test_scout_migration_and_resumption_while_unpowered(self):
        w = self.world
        w.wing_move("dome", 8)
        prior = json.loads(w.dump())
        del prior["wing"]["scout"]
        imported = import_world(json.dumps(prior, sort_keys=True), CATALOG)
        self.assertEqual(imported.wing, w.wing)
        w.transfer(self.key, "physical")
        w.wing_patrol(True)
        w.tick()
        w.start_breach("physical")
        w.tick()
        w.wing_power()
        restored = self.round_trip()
        restored.tick()
        self.assertEqual(restored.wing["scout"]["at"], "store")
        self.assertEqual(restored.wing["scout"]["rescues"], 1)
        restored.wing_power()
        restored.tick()
        self.assertEqual(restored.wing["scout"]["leg"], 1)
        self.assertEqual(restored.wing["scout"]["at"], "gate")

    def test_scout_validation_checks_room_phase_and_elapsed_time(self):
        w = self.world
        for _ in range(5):
            w.tick()
        scout = w.wing["scout"]
        for key in scout:
            w.wing["scout"] = scout.copy()
            del w.wing["scout"][key]
            self.reject()
        for field, value in (("enabled", 1), ("at", "unknown"), ("at", "store"), ("at", []),
                             ("rescues", -1), ("rescues", 6), ("rounds", True), ("rounds", 2),
                             ("leg", 3), ("leg", False), ("leg", -1), ("leg", 1.0), ("extra", True)):
            w.wing["scout"] = {**scout, field: value}
            self.reject()
        w.wing["scout"] = {**scout, "rescues": 3, "rounds": 1}
        self.reject()

    def test_scenario_rejects_unknown_variants(self):
        for variant in (None, True, 1, [], "other"):
            self.world.scenario = variant
            self.reject()

    def test_invalid_markups_and_module(self):
        e = self.world.entities[self.key]
        e.name = "<img onerror=alert()>"
        self.reject()
        e.name = ""
        e.anatomy["eyes"] = 9000
        self.reject()
        e.anatomy["eyes"] = 2
        self.world.inventory["__proto__"] = 1
        self.reject()

    def test_cycle_and_size(self):
        second = self.world.summon(G, {"MIN-001": 1}, 0, experimental=True, archetype="INF-3")
        self.world.entities[self.key].parents = [second, self.key]
        self.reject()
        with self.assertRaises(ValueError):
            import_world(" " * 2_000_000, CATALOG)


if __name__ == "__main__":
    unittest.main()
