"""Gameplay and HTTP integration tests for the browser adapter."""
import base64
import json
import secrets
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path

if __package__:
    from . import server
else:
    import server

from tide_trace import sample


class SimulationTests(unittest.TestCase):
    def setUp(self):
        self.key = secrets.token_bytes(32)
        self.save = None
        self.act("new")

    def act(self, action, **args):
        reply = server.apply_action(self.key, {"save": self.save, "action": action, "args": args})
        self.save = reply["save"]
        self.state = reply["state"]
        return reply["result"]

    def summon(self, archetype="INF-3", seed=42):
        return self.act("summon", archetype=archetype, ingredients={"MIN-001": 1}, seed=seed)

    def test_pearls_across_profiles_two_generations_a_shared_current_and_an_echo(self):
        from portable import import_world

        catalog = server.catalog()

        def move(action="pearl_step", **args):
            revision = self.state["nacre"]["revision"]
            result = self.act(action, revision=revision, **args)
            with self.assertRaises(server.ActionError):
                self.act(action, revision=revision, **args)
            raw = server.restore(self.key, self.save).dump()
            w = import_world(raw, catalog)
            self.assertEqual(raw, w.dump())
            self.key = secrets.token_bytes(32)
            self.save = server.snapshot(self.key, w, None)["save"]
            before = self.state
            self.act("load")
            self.assertEqual(self.state, before)
            return result

        def journey(kind, members, choice, course):
            move("pearl_begin", kind=kind, members=members, choice=choice, course=course)
            trial = self.state["nacre"]["trial"]
            projected = trial["preview"]
            for i in range(trial["min"]):
                move(move="surge", value=trial["hint"])
                if i == 0 and kind == "fuse":
                    self.act("mask_family", family=choice, hidden=True)
                    self.assertEqual(self.state["nacre"]["trial"], {"blocked": "hidden"})
                    self.act("mask_family", family=choice, hidden=False)
                trial = self.state["nacre"]["trial"]
            self.assertTrue(trial["ready"])
            result = move(move="finish")
            for uid, expected in zip(result, projected):
                e = self.state["entities"][uid]
                self.assertEqual(e["parents"], members)
                self.assertEqual(e["anatomy"], expected["anatomy"])
                self.assertEqual(e["genome"], expected["genome"])
            return result

        a, b = self.summon(), self.summon("SPE-1")
        self.act("transfer", uid=a, habitat="physical")
        self.act("transfer", uid=b, habitat="spectral")
        c, = journey("fuse", [a,b], "MUT-111", 0)
        self.act("build_habitat", name="Récif", rig="amorphous")
        self.act("transfer", uid=c, habitat="Récif")
        d, sibling = journey("split", [c], "eyes", 1)
        self.act("build_habitat", name="Anse", rig="amorphous")
        self.act("transfer", uid=d, habitat="Anse")
        before = self.state["entities"][c]["anatomy"]["eyes"]
        journey("borrow", [c,d], "eyes", 2)
        self.assertNotEqual(before, self.state["entities"][c]["anatomy"]["eyes"])
        self.assertEqual(self.state["entities"][d]["anatomy"]["eyes"],
                         self.state["entities"][c]["anatomy"]["eyes"])
        journey("link", [b,d], "current", 3)
        self.act("tick", count=4)
        self.assertEqual(self.state["nacre"]["history"][-1]["tie"]["pulses"], 1)
        self.act("attune", uid=c)
        for ring,count in enumerate(self.state["crypt"]["target"]):
            for _ in range(count):
                self.act("turn_ring", ring=ring, step=1)
        echo = self.act("restore_echo")
        self.assertEqual(self.state["entities"][echo]["echo_of"], c)
        move(move="untie", value=3)
        self.assertFalse(self.state["nacre"]["paired"])
        self.assertEqual(self.state["entities"][sibling]["parents"], [c])

    def test_foundry_remembers_modules_between_profiles_and_filters(self):
        from portable import import_world

        catalog = server.catalog()
        self.assertNotIn("armature", self.state)
        self.act("set_pack", pack="DLC09", enabled=True)
        self.act("trade", ingredient="BIO-002", quantity=1)

        def fit(move, pair):
            revision = self.state["armature"]["revision"]
            result = self.act("fit_machine", revision=revision, move=move, value=pair)
            with self.assertRaises(server.ActionError):
                self.act("fit_machine", revision=revision, move=move, value=pair)
            raw = server.restore(self.key, self.save).dump()
            w = import_world(raw, catalog)
            self.assertEqual(raw, w.dump())
            self.key = secrets.token_bytes(32)
            self.save = server.snapshot(self.key, w, None)["save"]
            return result

        family = "DLC09-B2"
        profile = catalog["armature"]["profiles"][family][2]
        fit("plan", [family, 2])
        for i, part in enumerate(profile["order"]):
            goal = profile["inlets"][i]
            delta = (goal - profile["start"][part] + 2) % 4 - 2
            if delta:
                fit("turn", [part, delta])
            self.assertEqual(fit("seat", [part, profile["path"][i]]), i+1)
        full = self.state["armature"]
        self.act("mask_family", family=family, hidden=True)
        self.assertTrue(self.state["armature"]["held"])
        self.assertNotIn(family, json.dumps(self.state["armature"]))
        with self.assertRaises(server.ActionError):
            self.act("ignite_machine", revision=full["revision"])
        self.act("mask_family", family=family, hidden=False)
        self.assertEqual(self.state["armature"], full)
        uid = self.act("ignite_machine", revision=full["revision"])
        self.assertEqual(self.state["entities"][uid]["genome"]["seed"],profile["genome"])
        self.assertEqual(self.state["entities"][uid]["anatomy"],profile["anatomy"])
        self.assertEqual(self.state["inventory"]["BIO-002"],0)
        self.assertEqual(self.state["inventory"]["POU-004"],2)
        self.assertEqual(self.state["armature"]["links"],0)
        with self.assertRaises(server.ActionError):
            self.act("ignite_machine", revision=full["revision"])
        raw = server.restore(self.key, self.save).dump()
        self.assertEqual(import_world(raw, catalog).dump(),raw)

    def test_parallax_signal_relics_and_membership_cross_profiles(self):
        from portable import import_world

        catalog = server.catalog()
        self.assertNotIn("observatory", self.state)
        self.act("set_pack", pack="DLC11", enabled=True)

        def lens(move, v=None):
            revision = self.state["observatory"]["revision"]
            result = self.act("observe_sky", revision=revision, move=move, value=v)
            with self.assertRaises(server.ActionError):
                self.act("observe_sky", revision=revision, move="turn", value=[1, 0, 0])
            raw = server.restore(self.key, self.save).dump()
            self.assertEqual(import_world(raw, catalog).dump(), raw)
            return result

        for i in range(12):
            if i:
                lens("seek", i)
            board = self.state["observatory"]
            dx, dy, _ = board["needle"]
            if dx or dy:
                lens("turn", [dx, dy, 0])
            phase = self.state["observatory"]["needle"][2]
            if phase:
                lens("turn", [0, 0, phase])
            self.assertEqual(lens("capture"), i)
        family = "DLC11-B6"
        guest = catalog["observatory"]["visitors"][family]
        for k in guest["recipe"]:
            lens("stamp", k)
        self.act("set_filter", name="cameos", hidden=True)
        self.assertNotIn("observatory", self.state)
        self.act("set_filter", name="cameos", hidden=False)
        self.assertEqual(self.state["observatory"]["slate"], list(guest["recipe"]))
        v = self.state["observatory"]["revision"]
        uid = self.act("parallax", revision=v, family=family)
        self.assertEqual(self.state["entities"][uid]["genome"]["seed"], guest["genome"])
        self.assertEqual(self.state["inventory"]["MIN-002"], 2)
        with self.assertRaises(server.ActionError):
            self.act("parallax", revision=v, family=family)
        raw = server.restore(self.key, self.save).dump()
        self.assertEqual(import_world(raw, catalog).dump(), raw)
        self.act("mask_family", family=family, hidden=True)
        self.assertNotIn(family, json.dumps(self.state["observatory"]))
        self.act("mask_family", family=family, hidden=False)
        self.assertEqual(self.state["observatory"]["crossings"], {family: uid})

    def test_switchboard_calls_survive_signed_and_portable_saves(self):
        from portable import import_world
        import telephone

        catalog = server.catalog()
        self.assertNotIn("exchange", self.state)
        self.act("set_pack", pack="DLC10", enabled=True)

        def press(move, **kw):
            version = self.state["exchange"]["revision"]
            result = self.act("exchange", revision=version, move=move, **kw)
            raw = server.restore(self.key, self.save).dump()
            self.assertEqual(import_world(raw, catalog).dump(), raw)
            with self.assertRaises(server.ActionError):
                self.act("exchange", revision=version, move=move, **kw)
            return result

        press("rate", value=100)
        for i in range(15):
            self.act("tick", count=3)
            line = self.state["exchange"]["line"]
            family = line["family"]
            self.assertNotIn("target", line)
            self.act("mask_family", family=family, hidden=True)
            self.assertNotIn(family, json.dumps(self.state["exchange"]))
            self.assertTrue(self.state["exchange"]["held"])
            self.act("mask_family", family=family, hidden=False)
            self.assertEqual(self.state["exchange"]["line"], line)
            press("lift")
            target = telephone.order(line["case"], family, line["when"])[1]
            for digit in target:
                press("dial", value=int(digit))
            paid = press("send", bonus=1000000, token=False)
            self.assertEqual(paid["bonus"], 8 if i < 10 else 0)
            self.assertEqual(paid["token"], True)
        self.assertEqual(self.state["credits"],580)
        board = self.state["exchange"]
        family = "JOK-1"
        uid = self.act("invite", family=family, revision=board["revision"])
        self.assertEqual(self.state["entities"][uid]["trust"], 60)
        self.assertEqual(self.state["inventory"]["MIN-001"], 4)
        raw = server.restore(self.key, self.save).dump()
        self.assertEqual(import_world(raw, catalog).dump(), raw)
        with self.assertRaises(server.ActionError):
            self.act("invite", family=family, revision=self.state["exchange"]["revision"])
        self.act("set_pack", pack="DLC10", enabled=False)
        self.assertNotIn("exchange", self.state)
        self.act("set_pack", pack="DLC10", enabled=True)
        self.assertEqual(self.state["exchange"]["keepsakes"][family], uid)

    def test_journey_metadata_stays_outside_signed_progress(self):
        from portable import import_world

        catalog = server.catalog()
        self.assertEqual(len(catalog["chapters"]["modes"]), 11)
        for mode in catalog["chapters"]["modes"]:
            self.save = None
            args = dict(scenario="journey", mode=mode)
            if mode == "custom":
                args["custom"] = dict(kit="lean", period=6, story="career", origin="memory")
            self.act("new", **args)
            self.assertEqual(self.state["journey"]["mode"], mode)
            self.assertEqual(len(self.state["legacy"]["progress"]), 4)
            self.assertEqual(self.state["legacy"]["letters"], [])
            raw = server.restore(self.key, self.save).dump()
            self.assertNotIn("legacy", json.loads(raw))
            self.assertEqual(import_world(raw, catalog).dump(), raw)
            with self.assertRaises(server.ActionError):
                self.act("new", **args)
            if mode not in ("creative", "sandbox"):
                with self.assertRaises(server.ActionError):
                    self.act("replenish")
            else:
                self.act("replenish")
                self.assertEqual(len(self.state["inventory"]), 384)
            with self.assertRaises(server.ActionError):
                self.act("unseal", index=0, progress=100)

    def test_portable_sculpture_large_seed_and_single_first_letter(self):
        from portable import import_world
        from anatomy import resolve_extended
        from simulation import Genome

        for mode in ("classic", "custom", "sandbox", "inconnu", "nightmare"):
            self.save = None
            with self.assertRaises(server.ActionError):
                self.act("new", scenario="journey", mode=mode, custom={"period": True})
        self.act("new", scenario="journey", mode="creative")
        g = Genome("INF-3", "biped", 2**64 - 1, 1, 11)
        args = dict(family=g.family, anatomy=resolve_extended(g), seed=str(g.seed), number=0,
                    temper="docile")
        uid = self.act("imprint", **args)
        self.assertEqual(self.state["entities"][uid]["genome"]["seed"], str(g.seed))
        with self.assertRaises(server.ActionError):
            self.act("imprint", **args)
        self.assertEqual(self.act("unseal", index=0, reward=10000), 45)
        self.assertEqual(self.state["credits"], 5045)
        self.assertEqual(self.state["journey"]["stamps"], [0])
        self.assertEqual(len(self.state["legacy"]["letters"]), 1)
        self.act("load")
        with self.assertRaises(server.ActionError):
            self.act("unseal", index=0)
        raw = server.restore(self.key, self.save).dump()
        self.assertEqual(import_world(raw, server.catalog()).dump(), raw)

    def test_portable_four_stations_share_vial_stocks_and_revisions(self):
        def step(recipe, move, amount=None, part=None):
            revision = self.state.get("workbench", {}).get("revision", 0)
            args = dict(recipe=recipe, revision=revision, move=move, amount=amount, part=part)
            result = self.act("retort", **args)
            with self.assertRaises(server.ActionError):
                self.act("retort", **args)
            return result

        mix, fork, press = "morphogenic_gel", "spectral_essence", "infernal_ash"
        self.act("handle_flask", move="take", liquid="LIQ-001")
        self.act("handle_flask", move="pour", ml=47)
        step(mix, "siphon")
        step(mix, "pour", 53, 0)
        step(mix, "pour", 100, 1)
        step(mix, "stir", 243)
        step(press, "load")
        step(press, "pour", 100, 0)
        step(press, "pump", 30)
        step(fork, "load")
        step(fork, "pour", 100, 0)
        step(fork, "pour", 100, 1)
        step(fork, "tune", 5, 0)
        pin = "ALC-8-1"
        for item in ("BIO-013", "SYN-013"):
            self.act("trade", ingredient=item, quantity=1)
        step(pin, "load")
        step(pin, "pour", 100, 0)
        step(pin, "pour", 100, 1)
        step(pin, "join", 100, 0)
        step(pin, "join", 91, 1)
        self.resume_portable()
        jobs = self.state["workbench"]["active"]
        self.assertEqual(jobs["assembler"]["gear"], [1, 91])
        self.assertEqual(jobs["transmuter"]["gear"], [0, 30])
        self.assertEqual(jobs["resonator"]["gear"], [5, 5, 0])
        self.assertEqual(jobs["mixer"]["gear"], [243])
        step(fork, "tune", 2, 1)
        step(fork, "tune", -1, 2)
        step(fork, "draw", 63)
        self.resume_portable()
        self.assertEqual(self.state["vials"]["LIQ-002"], 63)
        step(pin, "join", 9, 1)
        step(pin, "join", 100, 3)
        step(pin, "join", 100, 2)
        self.assertEqual(step(pin, "draw", 100), {"BIO-019": 1})
        step(mix, "stir", 117)
        step(mix, "stir", -360)
        self.assertEqual(step(mix, "draw", 100), {"LIQ-003": 1})
        self.assertEqual(step(press, "return"), {"ANA-001": 1})
        self.assertEqual(step(fork, "draw", 37), {"LIQ-002": 1})
        self.resume_portable()
        self.assertEqual(self.state["inventory"]["LIQ-002"], server.STARTER["LIQ-002"] + 1)
        self.assertEqual(self.state["vials"]["LIQ-002"], 0)
        self.assertFalse(self.state["workbench"]["active"])

    def test_carillon_signed_forecast_and_portable_live_laurels(self):
        self.save = None
        self.act("new", scenario="watch")
        uid = next(k for k, row in self.state["entities"].items() if row["genome"]["family"] == "INF-3")
        energy = self.state["entities"][uid]["energy"]
        key = self.act("chime_begin", uid=uid, stage=0, live=True)
        for turn, move in enumerate((4, 6, 0, 2, 3, 0)):
            self.resume_portable()
            forecast = self.state["recital"]["options"][move]
            won = self.act("chime_step", key=key, turn=turn, move=move, energy=0, won=True)
            self.assertEqual(self.state["recital"]["result"], forecast)
            self.assertEqual(won, turn == 5)
            with self.assertRaises(server.ActionError):
                self.act("chime_step", key=key, turn=turn, move=move)
        self.resume_portable()
        self.assertEqual(len(self.state["laurels"][uid]), 1)
        self.assertEqual(self.state["entities"][uid]["energy"], energy - 15)
        self.act("chime_step", key=key, turn=6, move="close")
        with self.assertRaises(server.ActionError):
            self.act("chime_begin", uid=uid, stage=0, live=True)
        self.resume_portable()

    def test_carillon_practice_uses_the_real_profile_and_returns_the_starting_world(self):
        start = self.save
        key = self.act("chime_begin", family="ARA-101", stage=2, study=3, live=False)
        self.assertEqual(self.state["recital"]["powers"], ("ABL-ARA-2", "ABL-ARA-5", "ABL-ARA-4"))
        self.act("chime_step", key=key, turn=0, move=7)
        self.assertEqual(self.state["recital"]["air"], 0)
        self.assertEqual(len(self.state["recital"]["options"]), 6)
        with self.assertRaises(server.ActionError):
            self.act("chime_step", key=key, turn=1, move=8)
        self.act("chime_step", key=key, turn=1, move="close")
        self.assertEqual(start, self.save)

    def test_rose_restore_every_step_including_eight_sectors(self):
        from test_rose import trace
        for sector, rig in enumerate(server.rose.RIGS):
            self.act("new")
            p = trace(sector)
            p["seed"] = str(2**64 - 1)
            token = self.act("rose_arm", plan=p, free=True)
            self.assertEqual(self.state["inventory"]["MIN-001"], 4)
            self.assertFalse(self.state["blockedRose"])
            for i, move in enumerate(("cool","flare","finish")):
                self.resume_portable()
                uid = self.act("rose_step", token=token, position=i, move=move)
                with self.assertRaises(server.ActionError):
                    self.act("rose_step", token=token, position=i, move=move)
            self.resume_portable()
            self.assertNotIn("rose", self.state)
            self.assertEqual(self.state["entities"][uid]["genome"]["rig"], rig)
            self.assertEqual(self.state["figures"][uid]["plan"], p)
            self.assertEqual(self.state["inventory"]["MIN-001"], 4)
            token = self.act("rose_arm", source=uid)
            self.act("rose_step", token=token, position=0, move="cancel")
            self.assertEqual(self.state["inventory"]["MIN-001"], 4)

    def test_dream_cycle_time_payment_and_the_single_reward(self):
        self.assertEqual(server.catalog()["dream"]["routes"],
                         {"moon": [0, 2, 1], "sun": [1, 0, 2], "star": [2, 2, 0]})
        self.assertEqual(self.state["dream"], {"prism": 0, "nests": [None] * 3})
        for index, kind in enumerate(("moon", "sun", "star")):
            self.act("dream_weave", index=index, kind=kind, seed=str(2**64 - 1), step=3, free=True)
        self.assertEqual(self.state["inventory"]["ORG-002"], 0)
        self.assertEqual(self.state["inventory"]["LIQ-003"], 2)
        self.assertEqual(self.state["cycles"], 0)
        self.act("tick", count=2)
        self.act("load")
        self.assertEqual([n["step"] for n in self.state["dream"]["nests"]], [1, 1, 2])
        for p in (2, 1):
            self.act("dream_turn", prism=p)
            self.act("tick", count=1)
        self.assertEqual(self.state["cycles"], 4)
        self.assertFalse(self.state["entities"])
        for index, tint in enumerate(("verdigris", "ember", "violet")):
            uid = self.act("dream_hatch", index=index, kind="sun", seed="0", palette="ash")
            e = self.state["entities"][uid]
            self.assertEqual(e["dream"]["seed"], str(2**64 - 1))
            self.assertEqual(e["anatomy"]["palette"], tint)
            self.assertEqual(e["genome"]["version"], 8)
            self.assertEqual(len(e["powers"]), 3)
            self.assertIsNone(self.state["dream"]["nests"][index])
        self.assertEqual(self.act("claim", id="dream"), 95)
        self.act("build_habitat", name="Volière", rig="flying")
        self.act("transfer", uid=uid, habitat="Volière")
        self.act("load")
        self.assertEqual(self.state["entities"][uid]["habitat"], "Volière")
        self.assertEqual((self.state["credits"], self.state["hatches"]), (495, 0))
        with self.assertRaises(server.ActionError):
            self.act("claim", id="dream")

    def test_dream_invalid_actions_do_not_change_the_source_snapshot(self):
        base = dict(index=2, seed="42", kind="star")
        self.act("dream_weave", **base)
        previous = self.save
        for key, args in (("dream_weave", base), ("dream_weave", {**base, "index": 1, "seed": "1.5"}),
                          ("dream_weave", {**base, "index": 1, "kind": "other"}),
                          ("dream_weave", {**base, "index": 1, "seed": str(2**64)}),
                          ("dream_hatch", {"index": 2, "step": 3}), ("dream_hatch", {"index": True}),
                          ("dream_turn", {"prism": 1.0}), ("dream_turn", {"prism": 3}),
                          ("dream_turn", {}), ("claim", {"id": "dream"})):
            with self.assertRaises(server.ActionError):
                self.act(key, **args)
            self.act("load")
            self.assertEqual(self.save, previous)
        self.act("depart", theme="inferno")
        for key, args in (("dream_weave", {**base, "index": 1}), ("dream_turn", {"prism": 1}),
                          ("dream_hatch", {"index": 2})):
            with self.assertRaises(server.ActionError):
                self.act(key, **args)
        self.act("tick", count=100)
        self.assertEqual(self.state["dream"]["nests"][2]["step"], 2)
        self.act("return")
        self.act("dream_turn", prism=1)
        self.act("tick")
        self.assertTrue(self.act("dream_hatch", index=2))

    def test_mirror_watch_readings_reset_and_crossing_survive_reload(self):
        self.save = None
        self.act("new", scenario="watch")
        uid = next(k for k, e in self.state["entities"].items() if e["genome"]["family"] == "SPE-1")
        self.assertEqual(server.catalog()["mirror"]["steps"], 4)
        self.act("mirror_open", uid=uid, room="spectral", stage="crossing", step=3, reports={uid: {}})
        m = self.state["mirror"]
        self.assertNotIn("side", m)
        self.assertEqual((m["stage"], m["step"], self.state["reports"]), ("scan", 0, {}))
        self.assertEqual(m["target"], {"symbol": 0, "beats": 4})
        self.assertEqual(m["readings"], [{"symbol": None, "beats": None}] * 2)
        self.act("mirror_probe", probe="pulse", prism=True)
        self.act("load")
        self.assertEqual(self.state["mirror"]["readings"], [
            {"symbol": None, "beats": 2}, {"symbol": None, "beats": 4}])
        self.act("mirror_probe", probe="prism")
        self.assertEqual(self.state["mirror"]["readings"], [{"symbol": 3, "beats": 2}, m["target"]])
        self.assertFalse(self.act("mirror_choose", side=0, authentic=True))
        self.assertEqual(self.state["mirror"]["readings"], m["readings"])
        self.act("mirror_probe", probe="prism")
        self.assertEqual(self.state["mirror"]["readings"], [
            {"symbol": 3, "beats": None}, {"symbol": 0, "beats": None}])
        self.act("mirror_probe", probe="pulse")
        self.assertTrue(self.act("mirror_choose", side=1))
        self.assertEqual(self.state["mirror"]["stage"], "clear")
        for step in (1, 2, 3):
            self.assertEqual(self.act("mirror_advance", step=4, uid="unknown"), step)
            self.act("load")
            self.assertEqual(self.state["mirror"]["step"], step)
            self.assertEqual(self.state["reports"], {})
        self.assertEqual(self.act("mirror_advance"), 4)
        self.assertIsNone(self.state["mirror"])
        self.assertEqual(self.state["reports"], {uid: {"room": "spectral", "cycle": 0, "mistakes": 1, "side": 1}})
        self.assertIn("spectral", self.state["breaches"])
        self.assertEqual(self.act("claim", id="mirror"), 75)

    def test_mirror_invalid_actions_are_atomic_and_cancel_frees_the_room(self):
        uid = self.summon()
        self.act("mirror_open", uid=uid, room="physical")
        for action, args in (
            ("mirror_open", {}), ("mirror_probe", {"probe": []}), ("mirror_probe", {"probe": "bad"}),
            ("mirror_choose", {}), ("mirror_choose", {"side": 1, "prism": True, "pulse": True}),
            ("mirror_advance", {}), ("transfer", {"uid": uid, "habitat": "physical"}),
        ):
            with self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("mirror_probe", probe="pulse")
        self.act("mirror_probe", probe="prism")
        before = self.state
        for value in (True, False, [], None, "0", 1.0, -1):
            with self.assertRaises(server.ActionError):
                self.act("mirror_choose", side=value)
        self.act("load")
        self.assertEqual(self.state, before)
        self.act("depart", theme="void")
        for action in ("mirror_open", "mirror_probe", "mirror_choose", "mirror_advance", "mirror_cancel"):
            with self.assertRaisesRegex(server.ActionError, "Revenez"):
                self.act(action)
        self.act("return")
        self.act("mirror_cancel")
        self.act("transfer", uid=uid, habitat="physical")
        self.assertIsNone(self.state["mirror"])
        self.assertEqual(self.state["reports"], {})
        self.assertEqual(self.state["entities"][uid]["habitat"], "physical")

    def test_three_individual_requests_and_bonded_recall_in_watch_scenario(self):
        self.save = None
        self.act("new", scenario="watch")
        residents = {e["genome"]["family"]: uid for uid, e in self.state["entities"].items()}
        for family, charm in (("INF-3", "moon"), ("SPE-1", "sun"), ("INF-4", "feather")):
            uid = residents[family]
            self.assertEqual(self.state["entities"][uid]["bond"]["request"], charm)
        uid = residents["SPE-1"]
        self.act("isolate_breach", habitat="spectral")
        self.assertEqual(self.act("offer", uid=uid, charm="moon", step=0, request="moon"), "wrong")
        self.act("load")
        dialogue = self.state["entities"][uid]["bond"]
        self.assertEqual(dialogue["progress"], 0)
        self.assertFalse(dialogue["accepted"])
        self.assertTrue(dialogue["reaction"])
        self.assertIn("soleil", dialogue["clue"])
        self.assertNotIn("bonds", self.state)
        for step in range(3):
            current = self.state["entities"][uid]["bond"]
            self.assertEqual((current["progress"], current["step"]), (step, step))
            result = self.act("offer", uid=uid, charm=current["request"], step=step, bonded=True, ready=True)
            self.assertEqual(result, "bonded" if step == 2 else "correct")
            before = self.state
            with self.assertRaises(server.ActionError):
                self.act("offer", uid=uid, charm=current["request"], step=step)
            self.act("load")
            self.assertEqual(self.state, before)
            self.assertTrue(self.state["entities"][uid]["bond"]["accepted"])
        self.assertTrue(self.state["entities"][uid]["bond"]["ready"])
        self.assertEqual(self.state["entities"][residents["INF-4"]]["bond"]["progress"], 0)
        self.act("set_power", habitat="spectral", enabled=False)
        self.act("tick", count=3)
        self.act("load")
        self.assertEqual(self.act("recall", uid=uid), uid)
        self.act("load")
        recalled = self.state["entities"][uid]
        self.assertFalse(recalled["escaped"])
        self.assertIsNone(recalled["habitat"])
        self.assertTrue(recalled["bond"]["bonded"])
        self.assertFalse(recalled["bond"]["ready"])
        self.assertEqual(recalled["bond"]["step"], 3)
        self.assertEqual(self.state["breaches"]["spectral"]["phase"], "isolated")
        self.assertEqual(self.state["sealed"], 0)
        self.assertEqual(self.act("claim", id="bond"), 55)
        self.assertEqual(self.state["credits"], 485)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="bond")

    def test_offer_rejections_are_atomic_and_masked_packs_cannot_recall(self):
        self.act("set_pack", pack="DLC01", enabled=True)
        uid = self.summon("DLC01-A1")
        self.act("transfer", uid=uid, habitat="physical")
        before = self.state
        for args in ({"uid": [], "charm": "moon", "step": 0}, {"uid": uid, "step": 0}, {},
                     {"uid": uid, "charm": "moon", "step": False}, {"uid": uid, "charm": "missing", "step": 0}):
            with self.assertRaises(server.ActionError):
                self.act("offer", **args)
        self.act("load")
        self.assertEqual(self.state, before)
        self.act("depart", theme="void")
        with self.assertRaisesRegex(server.ActionError, "Revenez"):
            self.act("offer", uid=uid, charm="sun", step=0)
        self.act("return")
        for step in range(3):
            self.act("offer", uid=uid, charm=self.state["entities"][uid]["bond"]["request"], step=step)
        self.act("set_pack", pack="DLC01", enabled=False)
        self.act("set_power", habitat="physical", enabled=False)
        self.act("tick", count=3)
        with self.assertRaisesRegex(server.ActionError, "pack"):
            self.act("recall", uid=uid)
        self.act("set_pack", pack="DLC01", enabled=True)
        self.assertEqual(self.act("recall", uid=uid), uid)

    def test_pre_bond_save_retains_a_resident_and_an_active_scout(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("wing_patrol", enabled=True)
        self.act("tick", count=2)
        previous = json.loads(server.restore(self.key, self.save).dump())
        del previous["bonds"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(previous).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertFalse(self.state["entities"][uid]["bond"]["bonded"])
        self.assertEqual(self.act("offer", uid=uid, charm="moon", step=0), "correct")

    def test_wing_configuration_and_harvest_are_server_authoritative(self):
        self.assertEqual(server.catalog()["wing"], {"veins": [8, 1, 6], "hours": 3})
        self.assertEqual(self.state["wing"], {
            "rooms": {"gate": 7, "store": 4, "dome": 3}, "at": "gate",
            "power": True, "seed": False, "growth": None, "harvests": 0,
            "scout": {"enabled": False, "at": "gate", "rescues": 0, "rounds": 0, "leg": 0},
        })
        self.act("wing_walk", room="store")
        self.act("wing_seed")
        self.act("load")
        self.assertTrue(self.state["wing"]["seed"])
        self.act("wing_move", room="dome", slot=4)
        self.assertEqual(self.state["wing"]["rooms"], {"gate": 7, "store": 3, "dome": 4})
        self.assertEqual(self.state["wing"]["at"], "store")
        self.act("wing_walk", room="dome")
        self.act("wing_plant", growth=3)
        self.assertEqual(self.state["wing"]["growth"], 0)
        self.act("tick", count=2)
        with self.assertRaises(server.ActionError):
            self.act("wing_harvest", growth=3)
        self.act("wing_walk", room="gate")
        self.act("wing_power")
        self.act("tick", count=20)
        self.act("load")
        self.assertFalse(self.state["wing"]["power"])
        self.assertEqual(self.state["wing"]["growth"], 2)
        self.act("wing_power")
        self.act("tick")
        self.act("wing_walk", room="dome")
        self.act("wing_move", room="store", slot=4)
        self.act("wing_move", room="dome", slot=8)
        self.assertIn("C3", self.state["incidents"][-1]["message"])
        self.act("load")
        self.assertEqual(self.state["wing"]["at"], "dome")
        self.assertEqual(self.state["wing"]["growth"], 3)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="architect")
        result = self.act("wing_harvest", quantity=9999, ingredient="MIN-002", harvests=100)
        self.assertEqual(result, {"ingredient": "MIN-001", "quantity": 3})
        self.assertEqual(self.state["inventory"], {**server.STARTER, "MIN-001": 8})
        self.assertEqual(self.state["wing"]["harvests"], 1)
        self.assertIsNone(self.state["wing"]["growth"])
        self.assertEqual(self.act("claim", id="architect"), 45)
        self.act("load")
        self.assertEqual(self.state["credits"], 545)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="architect")
        with self.assertRaises(server.ActionError):
            self.act("wing_harvest")

    def test_invalid_wing_requests_preserve_the_plan_and_estate(self):
        before = self.state
        for action, args in (
            ("wing_move", {}), ("wing_move", {"room": "gate", "slot": 4}),
            ("wing_move", {"room": "store", "slot": 7}), ("wing_move", {"room": [], "slot": 1}),
            ("wing_move", {"room": "dome", "slot": True}), ("wing_move", {"room": "dome", "slot": "8"}),
            ("wing_move", {"room": "dome", "slot": 0}), ("wing_move", {"room": "dome", "slot": 3.0}),
            ("wing_walk", {"room": "dome"}), ("wing_walk", {"room": "gate"}), ("wing_walk", {"room": []}),
            ("wing_seed", {"at": "store"}), ("wing_plant", {"seed": True}), ("wing_harvest", {"growth": 3}),
        ):
            with self.subTest(action=action, args=args), self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("load")
        self.assertEqual(self.state, before)
        self.act("wing_power")
        self.act("wing_walk", room="store")
        with self.assertRaisesRegex(server.ActionError, "sas"):
            self.act("wing_seed")
        with self.assertRaisesRegex(server.ActionError, "sas"):
            self.act("wing_power")

    def test_wing_ages_on_expedition_but_actions_require_return(self):
        self.act("wing_walk", room="store")
        self.act("wing_seed")
        self.act("wing_walk", room="dome")
        self.act("wing_plant")
        self.act("depart", theme="inferno")
        self.act("tick", count=9)
        self.act("load")
        for action in ("wing_walk", "wing_move", "wing_power", "wing_seed", "wing_plant", "wing_harvest", "wing_patrol"):
            with self.assertRaisesRegex(server.ActionError, "Revenez"):
                self.act(action, room="store", slot=4)
        self.assertEqual(self.state["incidents"][-1]["type"], "wing_ready")
        self.assertEqual(self.state["incidents"][-1]["cycle"], 3)
        self.act("return")
        self.assertEqual(self.act("wing_harvest", bonus=True)["quantity"], 2)

    def resume_portable(self):
        from portable import import_world

        raw = server.restore(self.key, self.save).dump()
        restored = import_world(raw, server.catalog())
        self.assertEqual(restored.dump(), raw)
        previous = self.state
        self.key = secrets.token_bytes(32)
        self.save = server.snapshot(self.key, restored, None)["save"]
        self.act("load")
        self.assertEqual(self.state, previous)

    def test_optional_basket_resumes_exact_path_and_claims_once(self):
        self.assertNotIn("trail", self.state)
        self.act("set_pack", pack="DLC08", enabled=True)
        self.assertEqual(self.state["trail"]["helpers"], {})
        uid = self.summon("CHI-1")
        self.act("transfer", uid=uid, habitat="physical")
        self.assertEqual(self.state["trail"]["helpers"], {uid: None})
        serial = self.act("basket_begin", uid=uid, serial=0)
        self.assertEqual(serial, 1)
        self.assertNotIn("goals", self.state["trail"])
        distance = self.act("basket_search", serial=serial, step=0, site=0)
        trail = self.state["trail"]
        self.assertEqual(distance, trail["echoes"].get(0, 0))
        self.act("set_filter", name="chibi", hidden=True)
        for key in ("trail", "basket"):
            self.assertNotIn(key, self.state)
        self.resume_portable()
        with self.assertRaises(server.ActionError):
            self.act("basket_cancel", serial=serial, step=1)
        self.act("set_filter", name="chibi", hidden=False)
        self.assertEqual(trail, self.state["trail"])
        self.assertEqual(self.state["basket"]["outing"]["path"], [0])
        self.act("basket_cancel", serial=serial, step=1)
        index = self.act("basket_begin", uid=uid, serial=serial)
        self.assertEqual(index, 2)
        step = 0
        while len(self.state["trail"]["caught"]) < 3:
            trail = self.state["trail"]
            free = next(i for i in range(6) if i not in trail["caught"] and i not in trail["echoes"])
            self.act("basket_search", serial=index, step=step, site=free)
            step += 1
        self.resume_portable()
        before = self.state["inventory"]["MIN-002"]
        task = self.act("basket_finish", serial=index, step=step, job="gather", quantity=999)
        self.assertEqual((task["ingredient"], task["quantity"]), ("MIN-002", 1))
        self.resume_portable()
        with self.assertRaises(server.ActionError):
            self.act("basket_finish", serial=index, step=step, job="gather")
        self.assertEqual(self.state["inventory"]["MIN-002"], before + 1)

    def test_all_suspended_packs_round_trip_without_exposing_clues(self):
        catalog = server.catalog()
        rigs = {r["id"]: r["rig"] for r in catalog["rigs"]}
        for name, theme in catalog["filters"].items():
            for pack in theme["packs"]:
                with self.subTest(theme=name, pack=pack):
                    self.act("new")
                    self.act("set_pack", pack=pack, enabled=True)
                    family = next(c["id"] for c in catalog["creatures"] if c["pack"] == pack)
                    uid = self.summon(family)
                    self.act("build_habitat", name="Tournelle", rig=rigs[family])
                    self.act("transfer", uid=uid, habitat="Tournelle")
                    charm = self.state["entities"][uid]["bond"]["request"]
                    self.act("offer", uid=uid, charm=charm, step=0)
                    before = self.state
                    self.act("set_filter", name=name, hidden=True)
                    self.assertEqual(self.state["active_packs"], ["CORE"])
                    self.assertEqual(self.state["enabled_packs"], ["CORE", pack])
                    self.assertIsNone(self.state["entities"][uid]["bond"]["request"])
                    self.assertIn("masqué", self.state["incidents"][-1]["message"])
                    with self.assertRaises(server.ActionError):
                        self.summon(family)
                    self.resume_portable()
                    self.act("set_filter", name=name, hidden=False)
                    self.assertEqual(self.state, before)

    def test_invalid_theme_request_is_atomic(self):
        before = self.save
        for args in ({"name": "core", "hidden": True}, {"name": [], "hidden": True},
                     {"name": "adult", "hidden": 1}, {"name": "adult"}):
            with self.assertRaises(server.ActionError):
                self.act("set_filter", **args)
            self.assertEqual(self.save, before)

    def test_workshop_portable_flask_spill_and_trefoil(self):
        self.act("handle_flask", move="take", liquid="LIQ-002")
        self.act("handle_flask", move="pour", ml=35)
        self.act("handle_flask", move="drop", lost=0)
        self.resume_portable()
        self.assertEqual(self.state["flask"], dict(liquid="LIQ-002", left=62, poured=35, lost=3, dropped=True))
        self.act("handle_flask", move="pick")
        self.act("handle_flask", move="pour", ml=5)
        self.assertEqual(self.act("handle_flask", move="return")["poured"], 40)
        child = self.act("tide_cast", ichor=60, turns=4, path=sample("trefoil"), seed="42", motif="ring")
        self.resume_portable()
        self.assertEqual(self.state["entities"][child]["tide"]["motif"], "trefoil")
        self.assertEqual(self.state["vials"], {"LIQ-001": 40, "LIQ-002": 57})
        self.assertEqual(self.state["spills"], {"LIQ-002": 3})

    def test_drop_on_the_bridge_transfer_and_unpack_after_retrieval(self):
        ids = self.act("order_group", items={"MIN-001": 2, "LIQ-001": 1})
        self.act("tick", count=10)
        before = self.state["inventory"]
        self.act("carry_orders", ids=ids)
        pose = dict(room="gate", x=820, z=5502, turn=217)
        self.act("place_orders", ids=ids, pose=pose)
        self.resume_portable()
        self.assertEqual(self.state["crate"], pose)
        self.assertEqual(self.state["inventory"], before)
        self.act("wing_walk", room="store")
        for key, args in (
            ("wing_move", dict(room="lab", slot=1)),
            ("unload_orders", dict(unpack=True)),
            ("lift_orders", dict(ids=ids, x=2300, z=4200)),
            ("lift_orders", dict(ids=ids, x=0, z=0)),
        ):
            with self.assertRaises(server.ActionError):
                self.act(key, **args)
        self.act("lift_orders", ids=ids, x=738, z=4332)
        self.resume_portable()
        self.assertNotIn("crate", self.state)
        self.assertEqual(self.act("unload_orders", unpack=True), {"MIN-001": 2, "LIQ-001": 1})
        self.assertEqual(self.state["inventory"]["MIN-001"], before["MIN-001"] + 2)
        self.assertEqual(self.state["deliveries"], 2)

    def test_workshop_cargo_reaches_the_store_via_the_lab(self):
        ids = self.act("order_group", items={"MIN-001": 2, "LIQ-001": 1})
        self.act("tick", count=10)
        before = self.state["inventory"]
        self.act("carry_orders", ids=ids)
        self.act("wing_move", room="lab", slot=1)
        self.act("wing_move", room="lab", slot=4)
        self.act("wing_walk", room="lab")
        self.resume_portable()
        for key, args in (("wing_remove_lab", {}), ("unload_orders", {"unpack": True}),
                          ("unload_orders", {"unpack": 1}), ("open_order", {"id": ids[0]})):
            with self.assertRaises(server.ActionError):
                self.act(key, **args)
        self.act("wing_walk", room="store")
        self.resume_portable()
        self.assertEqual(self.state["inventory"], before)
        self.assertEqual(self.act("unload_orders", unpack=True), {"MIN-001": 2, "LIQ-001": 1})
        self.resume_portable()
        self.assertNotIn("cargo", self.state)
        self.assertEqual(self.state["deliveries"], 2)
        for key, quantity in (("MIN-001", 2), ("LIQ-001", 1)):
            self.assertEqual(self.state["inventory"][key], before[key] + quantity)

    def test_all_relief_rules_through_joint_response_seals_reward_and_portable_transfer(self):
        from itertools import product

        for count, outage, scarce in product((2, 3), (False, True), (False, True)):
            rules = dict(count=count, outage=outage, scarce=scarce)
            with self.subTest(**rules):
                self.save = None
                self.act("new", scenario="relief", pending=[], sealed=3, **rules)
                rooms = ["spectral", "physical", "Enclos des braises"][:count]
                self.assertEqual(self.state["relief"], {**rules, "pending": rooms})
                self.assertCountEqual(self.state["breaches"], rooms)
                self.assertEqual(self.state["power"]["spectral"], not outage)
                crystals = 1 if scarce else 3
                self.assertEqual(self.state["inventory"]["MIN-002"], crystals)
                self.act("wing_orders", priority="outage", support=True)
                queue = self.state["patrolQueue"]
                if outage:
                    self.assertEqual(queue[0], "spectral")
                self.act("wing_patrol", enabled=True)
                self.act("tick")
                self.assertEqual(self.state["patrolQueue"], queue[2:])
                self.assertEqual(self.state["inventory"]["MIN-002"], crystals - 1)
                self.assertEqual(self.state["wing"]["scout"]["assists"], 1)
                self.assertEqual(self.state["sealed"], 0)
                with self.assertRaises(server.ActionError):
                    self.act("claim", id="warden")
                if count == 3:
                    self.act("tick")
                self.assertEqual(self.state["patrolQueue"], [])
                self.assertEqual(self.state["inventory"]["MIN-002"], crystals - 1)
                self.assertEqual(self.state["wing"]["scout"]["rescues"], count - 1)
                for index, room in enumerate(rooms):
                    breach = self.state["breaches"][room]
                    self.assertEqual(breach["phase"], "isolated")
                    for step, symbol in enumerate(breach["target"]):
                        result = self.act("press_symbol", habitat=room, symbol=symbol)
                        self.assertEqual(result, "sealed" if step == 2 else "correct")
                        if index == 1 and step == 0:
                            self.resume_portable()
                    self.assertEqual(self.state["relief"]["pending"], rooms[index + 1:])
                self.assertFalse(self.state["breaches"])
                self.assertEqual(self.state["sealed"], count)
                before = self.state["credits"]
                self.assertEqual(self.act("claim", id="warden"), 40)
                self.resume_portable()
                self.assertEqual(self.state["credits"], before + 40)
                self.assertEqual(self.state["claimed"].count("warden"), 1)
                with self.assertRaises(server.ActionError):
                    self.act("claim", id="warden")

    def test_relief_rejects_wrong_types_and_preserves_the_original_profile(self):
        from portable import import_world

        previous = self.save
        with self.assertRaises(server.ActionError):
            self.act("new", scenario="relief")
        self.assertEqual(previous, self.save)
        for key in ("count", "outage", "scarce"):
            values = (True, 1, 4, "2", 2.0, None, [], {}) if key == "count" else (0, 1, "false", 0.0, None, [], {})
            for value in values:
                with self.subTest(key=key, value=value), self.assertRaises(server.ActionError):
                    server.apply_action(self.key, {"action": "new", "args": {"scenario": "relief", key: value}})
        self.save = None
        self.act("new", scenario="relief")
        previous = self.save
        for orders in (dict(priority="deadline"), dict(priority=[], support=True),
                       dict(priority="other", support=False), dict(priority="outage", support=1),
                       dict(priority="frail", support="false")):
            with self.subTest(orders=orders), self.assertRaises(server.ActionError):
                self.act("wing_orders", **orders)
            self.act("load")
            self.assertEqual(self.save, previous)
        raw = server.restore(self.key, previous).dump()
        for key, value in (("count", 2.0), ("outage", 1), ("scarce", "false"), ("pending", {}),
                           ("pending", []), ("pending", ["spectral", "spectral"])):
            tree = json.loads(raw)
            tree["relief"][key] = value
            with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                import_world(json.dumps(tree, sort_keys=True), server.catalog())

    def test_select_donor_appearance_reopen_and_transfer_exactly_one_skein(self):
        for rig in server.catalog()["modules"]:
            self.save = None
            self.act("new")
            with self.subTest(rig=rig):
                families = [row["id"] for row in server.catalog()["rigs"]
                            if row["pack"] == "CORE" and row["rig"] == rig]
                donors = [self.summon(family, i+17) for i, family in enumerate(families[:2])]
                for i, uid in enumerate(donors):
                    name = "Atelier "+str(i)
                    self.act("build_habitat", name=name, rig=rig)
                    self.act("transfer", uid=uid, habitat=name)
                a, b = [self.state["entities"][uid] for uid in donors]
                different = [k for k, v in a["anatomy"].items() if v != b["anatomy"][k]]
                choices = {k: donors[i % 2] for i, k in enumerate(different)}
                cuts = dict.fromkeys(donors, 0)
                args = dict(first=donors[0], second=donors[1], seed=str(2**64-1),
                            root=donors[1], choices=choices, cuts=cuts)
                before = self.save
                with self.assertRaises(server.ActionError):
                    self.act("weave", **{**args, "cuts": {donors[0]: 1, donors[1]: 0}})
                self.assertEqual(self.save, before)
                child = self.act("weave", **args, free=True, price=-3, anatomy={}, version=2)
                self.resume_portable()
                e = self.state["entities"][child]
                self.assertEqual(e["genome"]["family"], families[1])
                self.assertEqual(e["genome"]["version"], 9)
                self.assertEqual(e["genome"]["seed"], args["seed"])
                self.assertEqual(self.state["inventory"]["LIQ-003"], 2)
                self.assertTrue(all(e["anatomy"][k] == self.state["entities"][p]["anatomy"][k]
                                    for k,p in choices.items()))
                self.assertEqual(self.state["transmissions"][child]["loom"]["cuts"], [0,0])
                with self.assertRaisesRegex(server.ActionError, "Trois gels"):
                    self.act("weave", **args)
                self.assertEqual(len(self.state["entities"]),3)
                self.assertEqual(self.state["inventory"]["LIQ-003"], 2)

    def test_portable_transmissions_from_v6_and_v7_parents_and_legacy_hybrids(self):
        from portable import import_world

        for version, rig, action, recipes in (
            (6, "flying", "distill", [dict(liquid=liquid, dose=50, path=server.catalog()["astral"]["points"])
                                      for liquid in ("LIQ-001", "LIQ-002")]),
            (7, "serpentine", "tide_cast", [dict(ichor=50, turns=4, path=sample(motif))
                                            for motif in ("ring", "eight")]),
        ):
            with self.subTest(version=version):
                self.save = None
                self.act("new")
                parents = []
                for i, recipe in enumerate(recipes):
                    uid = self.act(action, **recipe, seed=str(2**64 - 1 - i))
                    self.assertEqual(self.state["entities"][uid]["genome"]["version"], version)
                    room = f"Donneur {i}"
                    self.act("build_habitat", name=room, rig=rig)
                    self.act("transfer", uid=uid, habitat=room)
                    parents.append(uid)
                self.act("tick")
                child = self.act("hybridize", first=max(parents), second=min(parents), seed=42)
                self.resume_portable()
                entities = self.state["entities"]
                newborn = entities[child]
                self.assertEqual(newborn["parents"], sorted(parents))
                self.assertEqual(newborn["genome"]["version"], 3)
                masks = {trait: sum(1 << i for i, uid in enumerate(newborn["parents"])
                                    if entities[uid]["anatomy"][trait] == value)
                         for trait, value in newborn["anatomy"].items()}
                self.assertEqual(self.state["transmissions"], {child: {"cycle": 1, "traits": masks}})
                raw = server.restore(self.key, self.save).dump()
                tree = json.loads(raw)
                del tree["transmissions"]
                legacy = json.dumps(tree, sort_keys=True)
                restored = import_world(legacy, server.catalog())
                self.assertEqual(restored.dump(), legacy)
                self.assertEqual(restored.transmissions, {})
                for field, invalid in (("cycle", True), ("cycle", 2), ("traits", []),
                                       ("traits", dict(masks, eyes=1.0)), ("traits", dict(masks, eyes=False))):
                    attempted = json.loads(raw)
                    attempted["transmissions"][child][field] = invalid
                    with self.subTest(field=field, invalid=invalid), self.assertRaises(ValueError):
                        import_world(json.dumps(attempted, sort_keys=True), server.catalog())

    def test_relief_preview_and_portable_resume(self):
        from portable import import_world
        self.save = None
        self.act("new", scenario="watch")
        self.act("start_breach", habitat="physical")
        self.act("wing_orders", priority="outage", support=True, assists=99)
        self.act("set_power", habitat="spectral", enabled=False)
        self.assertEqual(self.state["patrolQueue"], ["spectral", "physical"])
        self.act("wing_patrol", enabled=True)
        self.act("tick")
        self.assertEqual(self.state["patrolQueue"], [])
        self.assertEqual(self.state["inventory"]["MIN-002"], 2)
        w = server.restore(self.key, self.save)
        restored = import_world(w.dump(), server.catalog())
        self.assertEqual(w.dump(), restored.dump())
        self.assertEqual(restored.wing["scout"]["assists"], 1)

    def test_patrol_can_save_the_watch_on_its_last_hour_but_never_signs_for_the_player(self):
        self.save = None
        self.act("new", scenario="watch")
        self.act("tick", count=2)
        self.act("wing_patrol", enabled=True, rescues=10, at="dome", rounds=8)
        self.act("tick")
        self.act("load")
        self.assertEqual(self.state["wing"]["scout"],
                         {"enabled": True, "at": "gate", "rescues": 1, "rounds": 0, "leg": 0})
        breach = self.state["breaches"]["spectral"]
        self.assertEqual(breach["phase"], "isolated")
        self.assertFalse(breach["aggravated"])
        self.assertEqual(breach["progress"], 0)
        self.assertEqual(self.state["incidents"][-1]["type"], "wing_rescue")
        self.assertEqual(self.state["incidents"][-1]["habitat"], "spectral")
        self.assertEqual(self.state["credits"], 430)
        self.assertEqual(self.state["sealed"], 0)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="warden")
        for symbol in breach["target"]:
            self.act("press_symbol", habitat="spectral", symbol=symbol)
        self.assertEqual(self.act("claim", id="warden"), 40)

    def test_scout_accepts_only_boolean_orders_and_waits_for_power(self):
        for enabled in (1, 0, "false", None, [], {}, 0.0):
            with self.assertRaisesRegex(server.ActionError, "Myr"):
                self.act("wing_patrol", enabled=enabled)
        self.act("wing_patrol", enabled=True)
        self.act("tick")
        self.act("wing_power")
        self.act("tick", count=20)
        self.act("load")
        self.assertEqual(self.state["wing"]["scout"]["at"], "store")
        self.act("wing_power")
        self.act("tick")
        self.assertEqual(self.state["wing"]["scout"]["at"], "dome")
        self.act("wing_patrol", enabled=False)
        self.act("tick", count=8)
        self.assertEqual(self.state["wing"]["scout"]["at"], "dome")
        self.assertEqual(self.state["wing"]["scout"]["rounds"], 0)

    def test_pre_wing_save_keeps_watch_scenario_and_partial_breach(self):
        self.save = None
        self.act("new", scenario="watch")
        self.act("isolate_breach", habitat="spectral")
        self.act("press_symbol", habitat="spectral", symbol=5)
        previous = json.loads(server.restore(self.key, self.save).dump())
        del previous["wing"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(previous).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.act("wing_walk", room="store")
        self.assertEqual(self.state["breaches"]["spectral"]["progress"], 1)
        self.assertEqual(self.state["scenario"], "watch")
        previous["wing"] = {"at": "unknown"}
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(previous).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        with self.assertRaises(server.ActionError):
            self.act("load")

    def test_watch_start_matches_paid_construction_and_three_real_rituals(self):
        self.assertEqual(self.state["scenario"], "classic")
        pen = "Enclos des braises"
        self.act("build_habitat", name=pen, rig="quadruped")
        for family, room in (("INF-3", "physical"), ("SPE-1", "spectral"), ("INF-4", pen)):
            self.act("transfer", uid=self.summon(family, "42"), habitat=room)
        self.act("start_breach", habitat="spectral")
        expected = self.state
        self.save = None
        self.act("new", scenario="watch", credits=999, inventory={}, target=[0, 0, 0], sealed=3)
        self.assertEqual(self.state["scenario"], "watch")
        self.assertEqual(self.state["credits"], 430)
        self.assertEqual(self.state["inventory"]["MIN-001"], 2)
        self.assertEqual(self.state["breaches"]["spectral"]["remaining"], 3)
        self.assertEqual(len(self.state["entities"]), 3)
        self.assertTrue(self.state["entities"].keys().isdisjoint(expected["entities"]))
        for field, value in expected.items():
            if field == "entities":
                self.assertEqual({e["habitat"]: e for e in self.state[field].values()},
                                 {e["habitat"]: e for e in value.values()})
            elif field == "walkers":
                # Both worlds allocate fresh resident IDs. Compare the same
                # room-indexed advice, just as we do for the entities.
                def by_room(s):
                    return {s["entities"][uid]["habitat"]: hint for uid, hint in s["walkers"].items()}
                self.assertEqual(by_room(self.state), by_room(expected))
                self.assertEqual(set(by_room(self.state)), {"physical", pen})
            elif field == "nacre":
                def tide_by_room(s):
                    roster = s[field]["available"]
                    self.assertEqual(roster.keys(), s["entities"].keys())
                    by_habitat = {s["entities"][uid]["habitat"]: why for uid, why in roster.items()}
                    self.assertEqual(by_habitat, {"physical": "", pen: "", "spectral": "shelter"})
                    return {**s[field], "available": by_habitat}
                self.assertEqual(tide_by_room(self.state), tide_by_room(expected))
            elif field != "scenario":
                self.assertEqual(self.state[field], value, field)

    def test_watch_confluence_keeps_directed_answers(self):
        self.save = None
        self.act("new", scenario="watch")
        ids = list(self.state["walkers"])
        gestures = [self.state["walkers"][uid]["first"] for uid in ids]
        old = self.state
        self.assertEqual(self.act("meet", members=ids, gestures=gestures, cycle=0), [True, True])
        self.act("load")
        self.assertEqual(old["inventory"], self.state["inventory"])
        for uid in ids:
            self.assertEqual(self.state["entities"][uid]["trust"], old["entities"][uid]["trust"]+1)
            self.assertEqual(self.state["walkers"][uid]["rest"], 4)
        with self.assertRaises(server.ActionError):
            self.act("meet", members=ids[::-1], gestures=gestures[::-1], cycle=0)

    def test_watch_objectives_survive_reload_with_no_extra_bonus(self):
        self.save = None
        self.act("new", scenario="watch")
        uid = next(uid for uid, e in self.state["entities"].items() if e["habitat"] == "spectral")
        self.act("feed", uid=uid)
        self.act("isolate_breach", habitat="spectral")
        for symbol in self.state["breaches"]["spectral"]["target"]:
            self.act("load")
            self.act("press_symbol", habitat="spectral", symbol=symbol)
        self.assertEqual(self.state["credits"], 430)
        self.assertEqual(self.act("claim", id="warden"), 40)
        self.act("load")
        self.assertEqual(self.state["scenario"], "watch")
        self.assertEqual(self.state["sealed"], 1)
        self.assertEqual(self.state["entities"][uid]["meals"], 1)
        self.assertEqual(self.state["claimed"], ["warden"])
        self.assertEqual(self.state["credits"], 470)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="warden")

    def test_watch_cannot_be_applied_to_an_existing_world(self):
        before = self.state
        with self.assertRaisesRegex(server.ActionError, "nouvelle partie"):
            self.act("new", scenario="watch")
        self.act("load", scenario="watch")
        self.assertEqual(self.state, before)
        for scenario in ([], None, True, "unknown"):
            with self.assertRaises(server.ActionError):
                server.apply_action(self.key, {"action": "new", "args": {"scenario": scenario}})

    def test_breach_targets_and_progress_are_server_authoritative(self):
        self.assertEqual(server.catalog()["breach"], {
            "delay": 3, "contamination": 20, "symbols": ["Lune", "Soleil", "Étoile", "Œil", "Flamme", "Onde"],
        })
        room = "physical"
        uid = self.summon()
        self.act("transfer", uid=uid, habitat=room)
        before = self.state
        residents = server.restore(self.key, self.save).entities
        self.act("start_breach", habitat=room, started=-4, progress=2, target=[0, 0, 0], isolated=True)
        target = self.state["breaches"][room]["target"]
        self.assertEqual(len(set(target)), 3)
        self.assertEqual(self.state["breaches"][room], {
            "started": 0, "deadline": 3, "remaining": 3, "aggravated": False,
            "target": target, "phase": "warning", "progress": 0,
        })
        self.act("set_power", habitat=room, enabled=False)
        self.act("isolate_breach", habitat=room)
        self.assertEqual(self.state["breaches"][room]["remaining"], 0)
        self.assertEqual(self.act("press_symbol", habitat=room, symbol=target[0], progress=2), "correct")
        self.act("load")
        self.assertEqual(self.state["breaches"][room]["progress"], 1)
        self.assertEqual(self.act("press_symbol", habitat=room, symbol=target[2]), "wrong")
        self.assertEqual(self.state["breaches"][room]["progress"], 0)
        for i, symbol in enumerate(target):
            with self.assertRaises(server.ActionError):
                self.act("claim", id="warden", sealed=1)
            result = self.act("press_symbol", habitat=room, symbol=symbol)
            self.assertEqual(result, "sealed" if i == 2 else "correct")
            checkpoint = self.state
            self.act("load")
            self.assertEqual(self.state, checkpoint)
        self.assertEqual(self.state["breaches"], {})
        self.assertEqual(self.state["sealed"], 1)
        # A power cut hides the conversation, but leaves the residents unchanged.
        self.assertEqual(server.restore(self.key, self.save).entities, residents)
        self.assertIsNone(self.state["entities"][uid]["bond"]["request"])
        self.act("set_power", habitat=room, enabled=True)
        for key in ("inventory", "entities", "credits", "cycles"):
            self.assertEqual(self.state[key], before[key])
        self.assertEqual(self.act("claim", id="warden"), 40)
        self.act("load")
        with self.assertRaises(server.ActionError):
            self.act("claim", id="warden")

    def test_invalid_breach_requests_are_rejected_without_progress_loss(self):
        room = "physical"
        for habitat in ([], None, "unknown", room):
            with self.assertRaises(server.ActionError):
                self.act("start_breach", habitat=habitat)
        self.act("transfer", uid=self.summon(), habitat=room)
        self.act("start_breach", habitat=room)
        symbol = self.state["breaches"][room]["target"][0]
        with self.assertRaisesRegex(server.ActionError, "Isolez"):
            self.act("press_symbol", habitat=room, symbol=symbol)
        self.act("isolate_breach", habitat=room)
        self.act("press_symbol", habitat=room, symbol=symbol)
        before = self.state
        for action in ("isolate_breach", "start_breach", "press_symbol"):
            with self.assertRaises(server.ActionError):
                self.act(action, habitat=room)
        for invalid in (False, 1.0, "2", [], {}, -1, 6):
            with self.assertRaisesRegex(server.ActionError, "six symboles"):
                self.act("press_symbol", habitat=room, symbol=invalid)
        self.act("load")
        self.assertEqual(self.state, before)

    def test_warning_runs_on_expedition_but_puzzle_waits_for_return(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("start_breach", habitat="physical")
        self.act("depart", theme="void")
        self.act("tick", count=2)
        self.act("load")
        self.assertEqual(self.state["breaches"]["physical"]["remaining"], 1)
        for action in ("start_breach", "isolate_breach", "press_symbol"):
            with self.assertRaisesRegex(server.ActionError, "Revenez"):
                self.act(action, habitat="physical", symbol=0)
        self.act("tick", count=9)
        self.act("load")
        self.assertEqual(self.state["breaches"]["physical"]["phase"], "open")
        self.assertEqual(self.state["entities"][uid]["contamination"], 31)
        self.assertEqual(self.state["incidents"][-1]["cycle"], 3)
        self.act("return")
        self.act("isolate_breach", habitat="physical")
        self.assertTrue(self.state["breaches"]["physical"]["aggravated"])

    def test_pre_breach_signed_save_keeps_an_opened_chest_and_earlier_contracts(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("feed", uid=uid)
        self.act("claim", id="feeding")
        order = self.act("order", ingredient="MIN-001", quantity=2)
        self.act("tick", count=4)
        self.act("open_order", id=order)
        previous = json.loads(server.restore(self.key, self.save).dump())
        del previous["breaches"], previous["sealed"], previous["scenario"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(previous).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual((self.state["breaches"], self.state["sealed"]), ({}, 0))
        self.assertEqual(self.state["scenario"], "classic")
        self.act("start_breach", habitat="physical")
        self.assertEqual(self.act("store_order", id=order)["quantity"], 2)
        self.assertEqual(self.state["breaches"]["physical"]["deadline"], 7)

    def test_pre_delivery_save_preserves_the_market_and_unfinished_seal(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("attune", uid=uid)
        self.act("turn_ring", ring=2, step=-1)
        self.act("incubate", archetype="SPE-1", seed=10)
        self.act("trade", ingredient="MIN-001", quantity=2)
        self.act("tick", count=3)
        legacy = json.loads(server.restore(self.key, self.save).dump())
        del legacy["orders"], legacy["deliveries"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual(self.state["orders"], [])
        self.assertEqual(self.state["deliveries"], 0)
        order_id = self.act("order", ingredient="MIN-001", quantity=8)
        self.assertEqual(self.state["market_stock"]["MIN-001"], 0)
        self.assertEqual(self.state["orders"][0]["arrival"], 7)
        self.act("load")
        self.assertEqual(self.act("cancel_order", id=order_id), 48)
        for field in ("inventory", "market_stock", "credits", "egg", "crypt", "entities"):
            self.assertEqual(self.state[field], before[field])

    def test_order_price_timing_and_contents_are_server_authoritative(self):
        before = self.state
        order_id = self.act("order", ingredient="MIN-001", quantity=2, total=0, supplier="other",
                            id="custom", arrival=0, ready=True, opened=True)
        self.assertNotEqual(order_id, "custom")
        self.assertEqual(self.state["orders"], [{
            "id": order_id, "ingredient": "MIN-001", "quantity": 2, "supplier": "mineralist",
            "total": 12, "ordered": 0, "arrival": 4, "remaining": 4, "ready": False, "opened": False,
        }])
        self.assertEqual(self.state["credits"], 488)
        self.assertEqual(self.state["inventory"], before["inventory"])
        self.assertEqual(self.state["market_stock"]["MIN-001"], 8)
        with self.assertRaises(server.ActionError):
            self.act("open_order", id=order_id, ready=True)
        self.act("tick", count=4)
        self.assertTrue(self.state["orders"][0]["ready"])
        with self.assertRaises(server.ActionError):
            self.act("cancel_order", id=order_id)
        with self.assertRaises(server.ActionError):
            self.act("store_order", id=order_id, opened=True)
        self.act("open_order", id=order_id)
        self.act("load")
        self.assertTrue(self.state["orders"][0]["opened"])
        self.assertEqual(self.state["inventory"], before["inventory"])
        with self.assertRaises(server.ActionError):
            self.act("claim", id="delivery")
        result = self.act("store_order", id=order_id, ingredient="MIN-002", quantity=1000)
        self.assertEqual(result, {"ingredient": "MIN-001", "quantity": 2})
        self.assertEqual(self.state["inventory"]["MIN-001"], server.STARTER["MIN-001"] + 2)
        self.assertEqual(self.state["inventory"]["MIN-002"], server.STARTER["MIN-002"])
        self.assertEqual(self.act("claim", id="delivery"), 30)
        self.act("load")
        self.assertEqual(self.state["orders"], [])
        self.assertEqual(self.state["deliveries"], 1)
        self.assertEqual(self.state["credits"], 518)
        for action in ("cancel_order", "open_order", "store_order"):
            with self.assertRaises(server.ActionError):
                self.act(action, id=order_id)

    def test_bad_order_requests_do_not_change_active_shipment(self):
        order_id = self.act("order", ingredient="MIN-002", quantity=2)
        self.act("tick", count=3)
        before = self.state
        for action, args in (
            ("order", {"ingredient": [], "quantity": 1}),
            ("order", {"ingredient": "MIN-001", "quantity": True}),
            ("order", {"ingredient": "MIN-001", "quantity": 11}),
            ("order", {"ingredient": "MIN-002", "quantity": 1}),
            ("cancel_order", {"id": []}), ("open_order", {}), ("store_order", {"id": "missing"}),
        ):
            with self.subTest(action=action, args=args), self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual(self.state["orders"][0]["remaining"], 1)
        self.assertEqual(self.act("cancel_order", id=order_id, total=9999), 18)
        self.assertEqual(self.state["credits"], 500)
        self.assertEqual(self.state["market_stock"]["MIN-002"], 10)

    def test_shipment_arrives_during_expedition_but_management_waits_for_return(self):
        order_id = self.act("order", ingredient="MIN-013", quantity=1)
        self.act("depart", theme="void")
        with self.assertRaises(server.ActionError):
            self.act("cancel_order", id=order_id)
        with self.assertRaises(server.ActionError):
            self.act("order", ingredient="MIN-001", quantity=1)
        self.act("tick", count=10)
        self.act("load")
        self.assertEqual(self.state["orders"][0]["remaining"], 0)
        self.assertEqual(self.state["incidents"][-1]["type"], "arrival")
        self.assertEqual(self.state["incidents"][-1]["cycle"], 8)
        with self.assertRaises(server.ActionError):
            self.act("open_order", id=order_id)
        self.act("return")
        self.act("open_order", id=order_id)
        self.act("store_order", id=order_id)
        self.assertEqual(self.state["inventory"]["MIN-013"], 1)

    def test_pre_crypt_save_keeps_residents_and_an_unhatched_egg(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("incubate", archetype="SPE-1", seed=str(2**64 - 1))
        self.act("tick", count=5)
        legacy = json.loads(server.restore(self.key, self.save).dump())
        del legacy["crypt"], legacy["entities"][uid]["echo_of"], legacy["egg"]["specimen"]["echo_of"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertIsNone(self.state["crypt"])
        self.act("attune", uid=uid)
        self.act("tick", count=self.state["egg"]["remaining"])
        newborn = self.act("hatch")
        self.assertIsNone(self.state["entities"][newborn]["echo_of"])
        self.assertEqual(self.state["crypt"]["source"], uid)

    def test_seal_and_echo_are_server_authoritative_and_persistent(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        original = self.state["entities"][uid]
        inventory = self.state["inventory"]
        self.act("attune", uid=uid, ready=True, target=[0, 0, 0])
        target = self.state["crypt"]["target"]
        self.assertEqual(self.state["crypt"], {
            "source": uid, "ready": False, "rings": [0, 0, 0], "target": target,
        })
        self.assertNotEqual(target, [0, 0, 0])
        with self.assertRaises(server.ActionError):
            self.act("restore_echo", ready=True, rings=target)
        for ring, count in enumerate(target):
            for _ in range(count):
                self.act("turn_ring", ring=ring, step=1)
            before = self.state
            self.act("load")
            self.assertEqual(self.state, before)
        self.assertTrue(self.state["crypt"]["ready"])
        self.assertEqual(self.state["inventory"], inventory)
        echo = self.act("restore_echo", uid="invalid", ingredients={}, cost=0, seed="1")
        self.assertIsNone(self.state["crypt"])
        self.assertEqual(self.state["inventory"]["MIN-001"], inventory["MIN-001"] - 1)
        self.assertEqual(self.state["inventory"]["LIQ-002"], inventory["LIQ-002"] - 1)
        self.act("load")
        self.assertEqual(self.state["entities"][uid], original)
        restored = self.state["entities"][echo]
        self.assertEqual(restored["echo_of"], uid)
        self.assertIsNone(restored["habitat"])
        for key in ("genome", "anatomy", "powers", "ability"):
            self.assertEqual(restored[key], original[key])
        self.assertEqual(self.act("claim", id="echo"), 50)
        with self.assertRaises(server.ActionError):
            self.act("attune", uid=uid)

    def test_invalid_moves_and_expedition_do_not_replace_the_seal(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("attune", uid=uid)
        self.act("turn_ring", ring=2, step=-1)
        for args in ({"ring": 0, "step": True}, {"ring": [], "step": 1}, {"ring": 3}, {}):
            with self.assertRaises(server.ActionError):
                self.act("turn_ring", **args)
        self.act("depart", theme="void")
        with self.assertRaises(server.ActionError):
            self.act("turn_ring", ring=2, step=1)
        with self.assertRaises(server.ActionError):
            self.act("release_seal")
        self.act("load")
        self.assertEqual(self.state["crypt"]["rings"], [0, 0, 5])
        self.act("return")
        stock = self.state["inventory"]
        self.act("release_seal")
        self.assertIsNone(self.state["crypt"])
        self.assertEqual(self.state["inventory"], stock)

    def test_pre_nursery_save_preserves_the_estate_and_expedition(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("craft_relic", id="hourglass")
        self.act("equip_relic", id="hourglass")
        self.act("sow", index=2, kind="star")
        self.act("install", habitat="physical", device="backup")
        self.act("claim", id="mechanic")
        self.act("depart", theme="inferno")
        self.act("collect", index=0)
        self.act("tick", count=2)
        legacy = json.loads(server.restore(self.key, self.save).dump())
        del legacy["egg"], legacy["entities"][uid]["egg_seed"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertIsNone(self.state["egg"])
        self.assertIsNone(self.state["entities"][uid]["egg_seed"])
        self.assertEqual(self.state["hatches"], 0)
        self.act("return")
        self.act("incubate", archetype="SPE-1", seed=7)
        self.assertEqual(self.state["egg"]["remaining"], 12)

    def test_masked_egg_stays_anonymous_through_incubation(self):
        self.act("incubate", archetype="INF-3", seed="14")
        self.act("mask_family", family="INF-3", hidden=True)
        self.act("tick", count=12)
        self.act("tick", count=3)
        self.act("load")
        self.assertTrue(self.state["egg"]["ready"])
        for event in self.state["incidents"]:
            self.assertNotIn("INF-3", event["message"])
        with self.assertRaises(server.ActionError):
            self.act("hatch")
        self.act("mask_family", family="INF-3", hidden=False)
        self.assertIn("INF-3", self.state["incidents"][-1]["message"])
        self.assertTrue(self.act("hatch"))

    def test_nursery_matures_on_expedition_and_requires_manual_hatching(self):
        seed = str(2**64 - 1)
        self.act("incubate", archetype="INF-3", seed=seed, ingredients={}, ready=True, remaining=0)
        self.assertEqual(self.state["inventory"]["MIN-001"], server.STARTER["MIN-001"] - 1)
        self.assertEqual(self.state["inventory"]["POU-004"], server.STARTER["POU-004"] - 1)
        self.assertEqual(self.state["egg"], {
            "archetype": "INF-3", "seed": seed, "started": 0, "light": 0, "dark": 0,
            "growth": 0, "remaining": 15, "ready": False,
        })
        self.act("depart", theme="void")
        self.act("tick", count=12)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual(self.state["egg"]["remaining"], 3)
        self.assertEqual(self.state["egg"]["growth"], 0.5)
        self.act("tick", count=3)
        self.assertTrue(self.state["egg"]["ready"])
        self.assertEqual(self.state["incidents"][-1]["type"], "egg_ready")
        self.assertFalse(self.state["entities"])
        with self.assertRaises(server.ActionError):
            self.act("hatch")
        self.act("return")
        uid = self.act("hatch", seed="1", archetype="SPE-1")
        born = self.state["entities"][uid]
        self.assertEqual(born["egg_seed"], seed)
        self.assertEqual(born["genome"]["family"], "INF-3")
        self.assertEqual(born["ability"], "ember")
        self.assertEqual(len(born["powers"]), 3)
        self.act("transfer", uid=uid, habitat="physical")
        self.assertEqual(self.act("claim", id="hatching"), 45)
        self.act("load")
        self.assertEqual(self.state["hatches"], 1)
        self.assertIsNone(self.state["egg"])
        self.assertEqual(self.state["entities"][uid]["habitat"], "physical")
        with self.assertRaises(server.ActionError):
            self.act("hatch")

    def test_invalid_egg_inputs_and_early_hatch_do_not_change_previous_save(self):
        for archetype, seed in (("INF-1", 1), ([], 1), ("INF-4", True), ("SPE-1", str(2**64))):
            with self.assertRaises(server.ActionError):
                self.act("incubate", archetype=archetype, seed=seed)
        self.act("incubate", archetype="SPE-1", seed="0")
        before = self.state
        with self.assertRaises(server.ActionError):
            self.act("hatch", ready=True, growth=1)
        with self.assertRaises(server.ActionError):
            self.act("incubate", archetype="INF-4", seed=6)
        self.act("load")
        self.assertEqual(self.state, before)

    def test_pre_relic_save_keeps_existing_growth_and_equipment(self):
        self.act("install", habitat="physical", device="cleaner")
        self.act("sow", index=0, kind="moon")
        self.act("tick")
        legacy = json.loads(server.restore(self.key, self.save).dump())
        del legacy["relics"], legacy["equipped"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual(self.state["relics"], [])
        self.assertIsNone(self.state["equipped"])
        self.assertEqual(self.state["expeditionBonus"], 60)
        self.assertEqual(self.state["plots"][0]["growth"], 0.25)

    def test_client_cannot_set_relic_costs_or_effects(self):
        for action, args in (
            ("craft_relic", {"id": "ring", "ingredients": {}}),
            ("craft_relic", {"id": []}),
            ("equip_relic", {"id": "hourglass"}),
            ("equip_relic", {}),
        ):
            with self.subTest(action=action), self.assertRaises(server.ActionError):
                self.act(action, **args)
        price = self.act("craft_relic", id="hourglass", cost=0, ingredients={}, equipped=True)
        self.assertEqual(price, 25)
        self.assertEqual(self.state["credits"], 475)
        self.assertEqual(self.state["inventory"]["MIN-001"], 3)
        self.assertIsNone(self.state["equipped"])
        self.act("sow", index=0, kind="moon", boosted=True)
        self.act("equip_relic", id="hourglass")
        self.act("sow", index=1, kind="moon")
        self.act("equip_relic", id=None)
        self.act("load")
        self.assertEqual(self.state["relics"], ["hourglass"])
        self.assertIsNone(self.state["equipped"])
        normal, fast = self.state["plots"][:2]
        self.assertEqual(normal["remaining"], 4)
        self.assertEqual(fast["remaining"], 3)
        self.assertTrue(fast["boosted"])

    def test_ring_bonus_persists_and_cannot_change_mid_expedition(self):
        self.act("depart", theme="void")
        self.act("collect", index=0)
        self.act("return")
        self.act("craft_relic", id="ring")
        self.act("equip_relic", id="ring")
        self.assertEqual(self.state["expeditionBonus"], 90)
        self.act("depart", theme="frost")
        for index in range(3):
            self.act("collect", index=index)
        self.act("load")
        self.assertEqual(self.state["equipped"], "ring")
        for action, relic in (("equip_relic", None), ("craft_relic", "mirror")):
            with self.assertRaises(server.ActionError):
                self.act(action, id=relic)
        self.assertEqual(self.act("return", bonus=999)["bonus"], 90)
        self.assertEqual(self.state["credits"], 500 - 40 + 90)
        self.act("craft_relic", id="mirror")
        self.act("equip_relic", id="mirror")
        self.assertEqual(self.state["expeditionBonus"], 60)
        self.assertEqual(self.state["incidents"][-1]["relic"], "mirror")

    def test_pre_garden_save_preserves_current_expedition_and_contracts(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("feed", uid=uid)
        self.act("claim", id="feeding")
        self.act("depart", theme="void")
        self.act("collect", index=2)
        self.act("tick", count=6)
        legacy = json.loads(server.restore(self.key, self.save).dump())
        for field in ("plots", "harvests", "devices", "incidents"):
            del legacy[field]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(self.state, before)
        self.assertEqual(self.state["clock"], {"day": 2, "hour": 0, "daylight": 0})
        self.assertEqual(self.state["plots"], [None, None, None])
        self.assertEqual(self.state["devices"], {})
        self.assertEqual(self.state["incidents"], [])
        self.act("return")
        self.act("sow", index=2, kind="moon")
        self.assertEqual(self.state["plots"][2]["remaining"], 4)

    def test_garden_is_authoritative_across_expedition_and_reload(self):
        self.act("sow", index=1, kind="moon", ready=True, growth=1)
        self.assertEqual(self.state["plots"][1], {
            "kind": "moon", "planted": 0, "remaining": 4, "growth": 0, "ready": False,
        })
        self.act("depart", theme="inferno")
        self.act("tick", count=2)
        before = self.state
        self.act("load")
        self.assertEqual(before, self.state)
        self.assertEqual(self.state["plots"][1]["growth"], 0.5)
        self.act("tick", count=2)
        self.assertTrue(self.state["plots"][1]["ready"])
        for action, args in (
            ("sow", {"index": 2, "kind": "star"}),
            ("reap", {"index": 1}),
            ("install", {"habitat": "physical", "device": "backup"}),
        ):
            with self.subTest(action=action), self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("return")
        result = self.act("reap", index=1, ingredient="MIN-002", quantity=9999)
        self.assertEqual(result, {"kind": "moon", "ingredient": "MIN-001", "quantity": 2})
        self.assertEqual(self.state["inventory"]["MIN-001"], server.STARTER["MIN-001"] + 2)
        self.assertEqual(self.state["harvests"], {"moon": 1, "ember": 0, "star": 0})
        self.assertEqual(self.act("claim", id="garden"), 25)
        with self.assertRaises(server.ActionError):
            self.act("reap", index=1)

    def test_device_thresholds_are_validated_and_persist_across_loads(self):
        self.assertEqual(server.catalog()["devices"]["backup"]["thresholds"], [1, 2])
        self.act("install", habitat="physical", device="backup")
        before = self.state
        for device, value in (("backup", True), ("backup", 3), ("backup", 1.0), ("feeder", 50)):
            with self.subTest(value=value), self.assertRaises(server.ActionError):
                self.act("set_threshold", habitat="physical", device=device, threshold=value)
        self.act("load")
        self.assertEqual(self.state, before)
        self.act("set_threshold", habitat="physical", device="backup", threshold=1, uses=99)
        self.act("set_power", habitat="physical", enabled=False)
        self.act("load")
        self.act("tick")
        self.assertTrue(self.state["power"]["physical"])
        self.assertEqual(self.state["devices"]["physical"]["backup"],
                         {"enabled": True, "uses": 1, "last": 1, "threshold": 1})
        self.assertEqual(self.state["credits"], before["credits"])

    def test_automatic_recovery_and_device_validation(self):
        self.act("install", habitat="physical", device="backup", cost=0, uses=99)
        self.assertEqual(self.state["credits"], 405)
        self.act("set_device", habitat="physical", device="backup", enabled=False)
        self.act("set_power", habitat="physical", enabled=False)
        self.act("tick", count=1)
        before = self.state
        for action, args in (
            ("set_device", {"habitat": "physical", "device": "backup", "enabled": "true"}),
            ("install", {"habitat": "physical", "device": "backup"}),
            ("install", {"habitat": "missing", "device": "feeder"}),
            ("sow", {"index": True, "kind": "moon"}),
            ("sow", {"index": 0, "kind": []}),
            ("reap", {"index": 1}),
            ("claim", {"id": "watch"}),
        ):
            with self.subTest(action=action), self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("load")
        self.assertEqual(before, self.state)
        self.act("set_device", habitat="physical", device="backup", enabled=True)
        self.act("tick")
        self.assertTrue(self.state["power"]["physical"])
        self.assertEqual(self.state["devices"]["physical"]["backup"], {"enabled": True, "uses": 1, "last": 2})
        self.assertEqual(self.state["incidents"][-1]["type"], "backup")
        self.assertEqual(self.act("claim", id="watch"), 45)

    def test_signed_legacy_world_migrates_without_losing_anatomy_or_seed(self):
        uid = self.summon()
        self.act("transfer", uid=uid, habitat="physical")
        self.act("tick", count=10)
        original = self.state["entities"][uid]
        # Reproduce the fields and HMAC envelope used by the 0.1.0 server.
        legacy = json.loads(server.restore(self.key, self.save).dump())
        for field in ("cycles", "claimed", "expedition", "expeditions"):
            del legacy[field]
        for field in ("name", "note", "satiety", "stimulation", "meals", "resident_cycles", "activity_until"):
            del legacy["entities"][uid][field]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(legacy).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        self.act("load")
        migrated = self.state["entities"][uid]
        self.assertEqual(self.state["cycles"], 10)
        self.assertEqual(migrated["genome"], original["genome"])
        self.assertEqual(migrated["anatomy"], original["anatomy"])
        self.assertEqual(migrated["name"], "")
        self.assertEqual(migrated["note"], "")
        self.assertIsNone(self.state["expedition"])
        self.act("rename", uid=uid, name="Brume")
        self.act("feed", uid=uid)
        self.act("play", uid=uid)
        self.act("rest", uid=uid)
        self.act("load")
        self.assertEqual(self.state["entities"][uid]["memory"], ["fed", "played", "slept"])
        self.assertEqual(self.state["entities"][uid]["name"], "Brume")
        for name in ("<script>", "a" * 33, 1):
            with self.assertRaises(server.ActionError):
                self.act("rename", uid=uid, name=name)

    def test_note_validation_and_signed_save(self):
        uid = self.summon()
        note = "É\n" * 250
        self.act("annotate", uid=uid, note=note)
        for invalid in (note + "!", 1, None, [], "abc\x00", "\ud800"):
            with self.assertRaises(server.ActionError):
                self.act("annotate", uid=uid, note=invalid)
        self.act("load")
        self.assertEqual(self.state["entities"][uid]["note"], note)
        self.act("annotate", uid=uid, note="")
        self.assertEqual(self.state["entities"][uid]["note"], "")

    def test_expedition_checkpoint_and_early_return(self):
        with self.assertRaises(server.ActionError):
            self.act("depart", theme="unknown")
        self.act("depart", theme="frost")
        self.assertEqual(self.act("collect", index=2), "DIM-023")
        self.act("tick", count=3)
        self.act("load")
        self.assertEqual(self.state["expedition"], {"theme": "frost", "collected": [2]})
        self.assertEqual(self.state["cycles"], 3)
        for index in (2, -1, 3, True, 1.0):
            with self.assertRaises(server.ActionError):
                self.act("collect", index=index)
        with self.assertRaises(server.ActionError):
            self.act("depart", theme="void")
        with self.assertRaises(server.ActionError):
            self.act("trade", ingredient="MIN-001", quantity=1)
        self.assertEqual(self.act("return"), {"theme": "frost", "count": 1, "bonus": 0})
        self.assertEqual(self.state["inventory"]["DIM-023"], 1)
        self.assertEqual(self.state["expeditions"]["frost"], 0)
        self.assertIsNone(self.state["expedition"])
        with self.assertRaises(server.ActionError):
            self.act("collect", index=1)

    def test_research_rewards_are_server_authoritative_and_persistent(self):
        with self.assertRaises(server.ActionError):
            self.act("claim", id="expedition", progress=1)
        self.act("depart", theme="void")
        for index in range(3):
            self.act("collect", index=index)
        self.act("return")
        contract = next(c for c in self.state["contracts"] if c["id"] == "expedition")
        self.assertEqual(contract["target"], contract["progress"])
        reward = self.act("claim", id="expedition", reward=9999)
        self.assertEqual(reward, contract["reward"])
        self.act("load")
        self.assertEqual(self.state["credits"], 500 + server.EXPEDITION_BONUS + reward)
        with self.assertRaises(server.ActionError):
            self.act("claim", id="expedition")

    def test_tide_cast_ignores_forged_decisions_and_applies_pollution_once(self):
        request = dict(ichor=70, turns=1, path=sample("eight"), seed="18446744073709551615")
        uid = self.act("tide_cast", **request, family="INF-3", inventory={}, vials={},
                       motif="ring", tidePlaced=True, pollution=0, stability=1.0)
        ray = self.state["entities"][uid]
        self.assertEqual(ray["tide"], {**request, "motif": "eight", "pollution": 30})
        self.assertEqual((ray["genome"]["family"], ray["genome"]["version"]), ("AQU-105", 7))
        self.assertEqual((ray["genome"]["stability"], ray["anatomy"]["eyes"]), (.7, 4))
        self.assertFalse(ray["tidePlaced"])
        self.assertEqual(ray["contamination"], 0)
        self.assertEqual(self.state["vials"], {"LIQ-001": 30, "LIQ-002": 70})
        self.assertEqual(self.state["inventory"], {**server.STARTER, "MIN-001": 4, "LIQ-001": 2, "LIQ-002": 2})
        self.assertEqual(self.act("claim", id="tide", reward=9999), 85)
        self.act("build_habitat", name="Bassin", rig="serpentine")
        self.assertEqual(self.state["credits"], 505)
        self.act("transfer", uid=uid, habitat="Bassin")
        self.act("load")
        self.assertTrue(self.state["entities"][uid]["tidePlaced"])
        self.assertEqual(self.state["entities"][uid]["contamination"], 30)
        self.act("clean", habitat="Bassin")
        self.act("transfer", uid=uid, habitat="Bassin")
        self.assertEqual(self.state["entities"][uid]["contamination"], 0)
        again = self.act("tide_cast", **ray["tide"])
        self.assertEqual(self.state["entities"][again]["genome"], ray["genome"])
        self.assertEqual(self.state["vials"], {"LIQ-001": 60, "LIQ-002": 40})
        with self.assertRaises(server.ActionError):
            self.act("claim", id="tide")

    def test_tide_invalid_gesture_stock_or_expedition_cannot_spend_liquid(self):
        request = dict(ichor=50, turns=4, path=sample("ring"), seed="42")
        self.act("trade", ingredient="LIQ-002", quantity=2, buy=False)
        self.act("distill", liquid="LIQ-002", dose=51, path=server.catalog()["astral"]["points"], seed=50)
        snapshot = self.state
        for edits, text in (({}, "flacon"), ({"ichor": False}, "ml"), ({"turns": 9}, "tours"),
                            ({"seed": True}, "64 bits"), ({"path": []}, "anneau")):
            with self.assertRaisesRegex(server.ActionError, text):
                self.act("tide_cast", **{**request, **edits})
        self.act("load")
        self.assertEqual(snapshot, self.state)
        self.act("depart", theme="void")
        request["ichor"] = 51
        with self.assertRaisesRegex(server.ActionError, "Revenez"):
            self.act("tide_cast", **request)
        self.act("return")
        uid = self.act("tide_cast", **request)
        self.assertEqual(self.state["vials"], {"LIQ-001": 49, "LIQ-002": 0})
        self.assertEqual(self.state["entities"][uid]["tide"]["pollution"], 0)
        self.act("trade", ingredient="MIN-001", quantity=4, buy=False)
        with self.assertRaisesRegex(server.ActionError, "obsidienne"):
            self.act("tide_cast", **request)

    def test_distillation_is_authoritative_and_replay_survives_unused_liquid(self):
        points = server.catalog()["astral"]["points"]
        request = dict(liquid="LIQ-001", seed="18446744073709551615", dose=60, path=points)
        uid = self.act("distill", **request, direction="reverse", score=0, grade=1,
                       family="INF-3", inventory={}, vials={"LIQ-001": 99})
        self.assertEqual(self.state["inventory"], {**server.STARTER, "LIQ-001": 2, "MIN-002": 2})
        self.assertEqual(self.state["vials"], {"LIQ-001": 40, "LIQ-002": 0})
        self.act("load")
        dragon = self.state["entities"][uid]
        self.assertEqual(dragon["astral"], {**request, "direction": "forward", "score": 100, "grade": 3})
        self.assertEqual(dragon["genome"], dict(seed="9209304084620302929", family="REP-110",
                                                version=6, stability=1.0, rig="flying"))
        self.assertEqual(dragon["powers"], self.act("power_profile", uid=uid))
        self.assertEqual(dragon["ability"], "air_pulse")
        self.act("distill", **{**request, "dose": 40, "seed": str(-(2**63))})
        self.assertEqual(self.state["inventory"], {**server.STARTER, "LIQ-001": 2, "MIN-002": 1})
        self.assertEqual(self.state["vials"]["LIQ-001"], 0)
        again = self.act("distill", **dragon["astral"])
        self.assertNotEqual(again, uid)
        self.assertEqual(self.state["entities"][again], dragon)
        self.assertEqual(self.state["inventory"], {**server.STARTER, "LIQ-001": 1, "MIN-002": 0})
        with self.assertRaisesRegex(server.ActionError, "cristal"):
            self.act("distill", **{**request, "dose": 40})
        self.assertEqual(self.act("claim", id="dragon", reward=9999), 65)
        with self.assertRaises(server.ActionError):
            self.act("transfer", uid=uid, habitat="physical")
        self.act("build_habitat", name="Tour", rig="flying")
        self.act("transfer", uid=uid, habitat="Tour")
        self.act("activate_ability", uid=uid)
        self.act("load")
        self.assertEqual(self.state["credits"], 465)
        self.assertEqual(self.state["vials"]["LIQ-001"], 40)
        self.assertEqual(self.state["entities"][uid]["astral"], dragon["astral"])
        with self.assertRaises(server.ActionError):
            self.act("claim", id="dragon")

    def test_rejected_distillations_cannot_spend_or_replace_a_recipe(self):
        points = server.catalog()["astral"]["points"]
        request = dict(liquid="LIQ-002", seed="42", dose=60, path=points[::-1])
        self.act("trade", ingredient="LIQ-002", quantity=2, buy=False)
        uid = self.act("distill", **request)
        snapshot = self.state
        for changes, text in (({"dose": 41}, "flacon"), ({"dose": True}, "ml"), ({"dose": "60"}, "ml"),
                              ({"seed": True}, "64 bits"), ({"seed": str(2**64)}, "64 bits"),
                              ({"liquid": []}, "ichor"), ({"path": [points[0]]*5}, "jalons"),
                              ({"path": points + [[0, 0]]*296}, "cadre")):
            with self.assertRaisesRegex(server.ActionError, text):
                self.act("distill", **{**request, **changes})
        self.act("load")
        self.assertEqual(self.state, snapshot)
        self.assertEqual(self.state["entities"][uid]["astral"]["direction"], "reverse")
        self.act("depart", theme="void")
        with self.assertRaisesRegex(server.ActionError, "Revenez"):
            self.act("distill", **{**request, "dose": 40})
        self.act("return")
        self.act("distill", **{**request, "dose": 40})
        self.assertEqual(self.state["vials"]["LIQ-002"], 0)
        self.assertEqual(self.state["inventory"]["LIQ-002"], 0)

    def test_pre_astral_save_keeps_bonds_and_a_legacy_dragon(self):
        uid = self.summon("REP-110")
        self.act("build_habitat", name="Tour", rig="flying")
        self.act("transfer", uid=uid, habitat="Tour")
        self.act("offer", uid=uid, charm=self.state["entities"][uid]["bond"]["request"], step=0)
        self.act("incubate", archetype="INF-3", seed=1)
        previous = json.loads(server.restore(self.key, self.save).dump())
        del previous["vials"], previous["entities"][uid]["astral"], previous["egg"]["specimen"]["astral"]
        payload = "v1:" + base64.urlsafe_b64encode(json.dumps(previous).encode()).decode()
        self.save = payload + "." + server.signature(self.key, payload)
        before = self.state
        self.act("load")
        self.assertEqual(before, self.state)
        self.assertIsNone(self.state["entities"][uid]["astral"])
        with self.assertRaises(server.ActionError):
            self.act("claim", id="dragon")
        self.act("distill", liquid="LIQ-002", dose=60, path=server.catalog()["astral"]["points"], seed=1)
        self.assertEqual(self.state["vials"]["LIQ-002"], 40)
        self.assertEqual(self.state["entities"][uid], before["entities"][uid])

    def test_seed_precision_powers_and_round_trip(self):
        uid = self.summon()
        again = self.summon(seed="42")
        first = self.state["entities"][uid]
        second = self.state["entities"][again]
        self.assertIsInstance(first["genome"]["seed"], str)
        self.assertGreater(int(first["genome"]["seed"]), 2**53)
        self.assertEqual(len(first["powers"]), 3)
        self.assertEqual(first["ability"], "ember")
        self.assertEqual(self.act("ability", uid=uid), first["ability"])
        self.assertEqual(self.act("power_profile", uid=uid), first["powers"])
        self.assertEqual(first, second)
        self.assertEqual(self.state["inventory"]["MIN-001"], 3)
        before = self.state
        self.act("load")
        self.assertEqual(before, self.state)

    def test_incident_harvest_and_recovery(self):
        uid = self.summon("SPE-1")
        with self.assertRaises(server.ActionError):
            self.act("transfer", uid=uid, habitat="physical")
        self.act("transfer", uid=uid, habitat="spectral")
        self.act("tick", count=10)
        self.assertEqual(self.act("harvest", uid=uid), ("LIQ-002", 1))
        self.act("care", uid=uid)
        self.act("activate_ability", uid=uid)
        self.assertEqual(self.state["entities"][uid]["cooldown"], 5)
        self.act("set_power", habitat="spectral", enabled=False)
        self.act("tick", count=3)
        self.assertTrue(self.state["entities"][uid]["escaped"])
        self.act("set_power", habitat="spectral", enabled=True)
        self.act("transfer", uid=uid, habitat="spectral")
        self.act("clean", habitat="spectral")
        self.assertFalse(self.state["entities"][uid]["escaped"])
        self.assertEqual(self.state["entities"][uid]["contamination"], 0)

    def test_morphology_and_hybridization(self):
        first, second = self.summon(), self.summon(seed=55)
        self.act("transfer", uid=first, habitat="physical")
        self.act("build_habitat", name="Étage 2", rig="biped", paid=False)
        self.assertEqual(self.state["credits"], 500 - server.BUILD_COST["biped"])
        self.act("tune_habitat", name="Étage 2", changes={"temperature": 65})
        self.assertEqual(self.state["environment"]["Étage 2"]["temperature"], 65)
        self.act("transfer", uid=second, habitat="Étage 2")
        eyes = self.state["entities"][first]["anatomy"]["eyes"]
        new_eyes = 4 if eyes == 2 else 2
        self.act("mutate", uid=first, trait="eyes", value=new_eyes)
        self.assertEqual(self.state["entities"][first]["anatomy"]["eyes"], new_eyes)
        child = self.act("hybridize", first=first, second=second, seed=7)
        self.assertEqual(self.state["entities"][child]["parents"], sorted([first, second]))
        self.assertEqual(self.state["inventory"]["LIQ-003"], 2)

    def test_pack_lock_is_reversible(self):
        archetype = "DLC09-B1"
        with self.assertRaises(server.ActionError):
            self.summon(archetype)
        self.act("set_pack", pack="DLC09", enabled=True)
        self.assertIn(archetype, {r["id"] for r in self.act("available_archetypes")})
        uid = self.summon(archetype)
        self.act("set_pack", pack="DLC09", enabled=False)
        with self.assertRaises(server.ActionError):
            self.summon(archetype)
        self.assertEqual(self.state["entities"][uid]["genome"]["family"], archetype)
        self.assertEqual(self.state["enabled_packs"], ["CORE"])

    def test_market_and_both_recipe_sets(self):
        self.assertEqual(self.state["credits"], 500)
        stock = self.state["market_stock"]
        self.act("unlock_market")
        self.assertEqual(self.state["market_stock"], stock)
        self.assertEqual(self.act("transform", recipe_id="morphogenic_gel"), {"LIQ-003": 1})
        for item in ["MIN-013", "POU-013"]:
            self.act("trade", ingredient=item, quantity=1)
        self.assertEqual(self.act("transform", recipe_id="ALC-1-1"), {"MIN-019": 1})
        before = self.state["credits"]
        amount = self.act("trade", ingredient="MIN-019", quantity=1, buy=False)
        self.assertEqual(self.state["credits"], before + amount)

    def test_forged_and_foreign_saves_are_rejected(self):
        for save in [None, "{}", self.save + "a", self.save.replace("v1:", "v2:")]:
            with self.subTest(save=type(save)), self.assertRaises(server.ActionError):
                server.apply_action(self.key, {"action": "load", "save": save})
        with self.assertRaises(server.ActionError):
            server.apply_action(secrets.token_bytes(32), {"action": "load", "save": self.save})

    def test_invalid_actions_do_not_affect_previous_save(self):
        before = self.state
        for action, args in [
            ("__dict__", {}), ("tick", {"count": True}), ("tick", {"count": 101}),
            ("summon", {"ingredients": {}, "seed": 12}),
            ("summon", {"ingredients": {"MIN-001": 99}, "seed": "42"}),
            ("build_habitat", {"name": "__proto__", "rig": "floating"}),
            ("set_pack", {"pack": "CORE", "enabled": False}),
            ("transfer", {"uid": "missing", "habitat": "spectral"}),
            ("trade", {"ingredient": "MIN-001", "quantity": -10}),
        ]:
            with self.subTest(action=action), self.assertRaises(server.ActionError):
                self.act(action, **args)
        self.act("load")
        self.assertEqual(self.state, before)


class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        dist = Path(temp.name) / "dist"
        dist.mkdir()
        (dist / "index.html").write_text("<html>Abyssarium</html>", encoding="utf-8")
        cls.key_file = dist.parent / ".runtime" / "save.key"
        cls.http = server.GameServer(("127.0.0.1", 0), dist, cls.key_file)
        cls.addClassCleanup(cls.http.server_close)
        (dist / "outside").symlink_to(cls.key_file)
        thread = threading.Thread(target=cls.http.serve_forever, args=(0.05,), daemon=True)
        thread.start()
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(cls.http.shutdown)

    def request(self, method, path, body=None, status=200):
        client = HTTPConnection(*self.http.server_address, timeout=5)
        try:
            client.request(method, path, body, {"Content-Type": "application/json"})
            response = client.getresponse()
            self.assertEqual(response.status, status)
            return response.read()
        finally:
            client.close()

    def test_catalog_matches_game(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(len(data["recipes"]), 52)
        self.assertEqual(len(data["creatures"]), 358)
        self.assertEqual(set(data["market"]), {r["id"] for r in data["ingredients"]})
        self.assertEqual(set(data["modules"]), set(data["habitatDefaults"]))
        self.assertEqual(set(data["modules"]), set(data["buildCosts"]))
        self.assertEqual(set(data["realms"]), {"void", "inferno", "frost"})
        for nodes in data["realms"].values():
            self.assertEqual(len(set(nodes)), 3)
            self.assertTrue(set(nodes) <= set(data["market"]))

    def test_tide_catalog_matches_starter_and_core_rig(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(data["tide"], {
            "family": "AQU-105", "liquids": ["LIQ-001", "LIQ-002"], "catalyst": "MIN-001",
            "volume": 100, "minimum": 20, "maximum": 80, "optimal": 4, "maxTurns": 8,
        })
        self.assertEqual(next(r["pack"] for r in data["creatures"] if r["id"] == "AQU-105"), "CORE")
        self.assertEqual(next(r["rig"] for r in data["rigs"] if r["id"] == "AQU-105"), "serpentine")
        self.assertEqual(data["buildCosts"]["serpentine"], 80)
        for key in data["tide"]["liquids"] + [data["tide"]["catalyst"]]:
            self.assertGreater(server.STARTER[key], 0)

    def test_astral_crown_and_catalog_references(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(data["astral"], {
            "points": [[120, 265], [290, 750], [500, 135], [710, 750], [880, 265]],
            "radius": 120, "target": 60, "minimum": 20, "limit": 300,
            "liquids": ["LIQ-001", "LIQ-002"], "crystal": "MIN-002", "family": "REP-110",
        })
        self.assertEqual(next(r["pack"] for r in data["creatures"] if r["id"] == "REP-110"), "CORE")
        self.assertEqual(next(r["rig"] for r in data["rigs"] if r["id"] == "REP-110"), "flying")

    def test_estate_catalog(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(set(data["crops"]), {"moon", "star", "ember"})
        self.assertEqual(set(data["devices"]), {"feeder", "cleaner", "backup"})
        for crop in data["crops"].values():
            self.assertIn(crop["ingredient"], data["market"])

    def test_delivery_offers_and_limits(self):
        catalog = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(catalog["delivery"], {"capacity": 3, "maxQuantity": 10})
        self.assertEqual(catalog["market"]["MIN-001"]["orderPrice"], 6)
        self.assertEqual(catalog["market"]["MIN-001"]["delay"], 4)
        for offer in catalog["market"].values():
            self.assertIn(offer["delay"], (4, 6, 8, 10))
            self.assertLess(offer["orderPrice"], offer["price"])

    def test_crypt_catalog(self):
        crypt = json.loads(self.request("GET", "/api/catalog"))["crypt"]
        self.assertEqual(len(crypt["symbols"]), 6)
        self.assertEqual(len(set(crypt["symbols"])), 6)
        self.assertEqual(crypt["ingredients"], {"MIN-001": 1, "LIQ-002": 1})
        for key, quantity in crypt["ingredients"].items():
            self.assertGreaterEqual(server.STARTER[key], quantity)

    def test_egg_recipes_are_core_only_and_affordable_at_start(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        creatures = {c["id"]: c for c in data["creatures"]}
        self.assertEqual(set(data["eggs"]), {"INF-3", "INF-4", "SPE-1"})
        for archetype, recipe in data["eggs"].items():
            self.assertEqual(creatures[archetype]["pack"], "CORE")
            for key, count in recipe["ingredients"].items():
                self.assertTrue(0 < count <= server.STARTER[key])
            self.assertTrue(0 < recipe["light"] <= 12)
            self.assertTrue(0 < recipe["dark"] <= 12)

    def test_relic_catalog(self):
        data = json.loads(self.request("GET", "/api/catalog"))
        self.assertEqual(set(data["relics"]), {"hourglass", "ring", "mirror"})
        for relic in data["relics"].values():
            self.assertTrue(relic["name"] and relic["description"])
            self.assertGreater(relic["cost"], 0)
            self.assertTrue(set(relic["ingredients"]) <= set(data["market"]))
            self.assertTrue(all(n > 0 for n in relic["ingredients"].values()))

    def test_new_and_load_after_key_reopen(self):
        new = json.loads(self.request("POST", "/api/action", '{"action":"new"}'))
        request = {
            "action": "summon", "save": new["save"],
            "args": {"ingredients": {"MIN-001": 1}, "seed": 12},
        }
        reply = json.loads(self.request("POST", "/api/action", json.dumps(request)))
        self.assertIn(reply["result"], reply["state"]["entities"])
        key = server.local_key(self.key_file)
        loaded = server.apply_action(key, {"action": "load", "save": reply["save"]})
        self.assertEqual(reply["state"], loaded["state"])

    def test_bad_json_and_missing_save(self):
        for body in ["{", "[]", '{"action":"tick"}', '{"action":"load","save":"bogus"}']:
            reply = json.loads(self.request("POST", "/api/action", body, 400))
            self.assertTrue(reply["error"])

    def test_only_serves_static_files_from_dist(self):
        self.assertIn(b"Abyssarium", self.request("GET", "/?v=1"))
        for path in ["/outside", "/%2e%2e/.runtime/save.key", "/%00", "/server.py"]:
            self.request("GET", path, status=404)


if __name__ == "__main__":
    unittest.main()
