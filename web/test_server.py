"""Gameplay and HTTP integration tests for the browser adapter."""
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
