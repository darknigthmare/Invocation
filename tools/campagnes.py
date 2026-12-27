"""Simulate complete routes via the game API and feed actual results to the web rank logic."""
from functools import reduce
from itertools import combinations
import json
from operator import xor
from pathlib import Path
import secrets
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "web"))
import server
from portable import import_world


class Campaign:
    def __init__(self, mode):
        self.mode = mode
        self.key = secrets.token_bytes(32)
        self.trace = []
        self.problems = []
        self.save = None
        self.act("new")

    def act(self, action, **args):
        reply = server.apply_action(self.key, {"action": action, "args": args, "save": self.save})
        self.save, self.state = reply["save"], reply["state"]
        state = {k: self.state[k] for k in ("credits", "cycles", "inventory", "market_stock", "relics", "wing", "contracts")}
        state["contracts"] = [{k: c[k] for k in ("id", "progress")} for c in state["contracts"]]
        for name in ("passages", "mortar"):
            if name in self.state:
                state[name] = self.state[name]
        self.trace.append({"action": action, "args": args, "result": reply["result"], "state": state})
        return reply["result"]

    def checkpoint(self):
        world = server.restore(self.key, self.save)
        restored = import_world(world.dump(), server.catalog())
        if world.dump() != restored.dump():
            raise ValueError("Portable balances differ")
        self.act("load")

    def empty_market(self):
        # Exhaust the current supply of crystals, then try a deferred order.
        quantity = self.state["market_stock"]["MIN-002"]
        self.act("trade", ingredient="MIN-002", quantity=quantity)
        before = self.save
        try:
            self.act("order", ingredient="MIN-002", quantity=1)
        except server.ActionError:
            if self.save != before or self.state["market_stock"]["MIN-002"] != 0:
                raise
            self.act("trade", ingredient="MIN-002", buy=False, quantity=1)
            self.problems.append("Cristaux épuisés, une revente libère une unité pour la livraison.")
        else:
            raise ValueError("Oversold")
        return self.act("order", ingredient="MIN-002", quantity=1)

    def spend_all(self):
        # All purchases are available at the start. Never edit money or stocks.
        for item, amount in (("MIN-001", 10), ("MIN-002", 10), ("LIQ-003", 10), ("LIQ-001", 10), ("ANA-001", 4)):
            self.act("trade", ingredient=item, quantity=amount)
        if self.state["credits"] != 0:
            raise ValueError("Prices changed")
        try:
            self.act("build_habitat", name="Delta", rig="biped")
        except server.ActionError:
            self.act("sow", index=1, kind="moon")
            self.act("tick", count=5)
            self.act("reap", index=1)
            self.act("claim", id="garden")
            self.act("trade", ingredient="LIQ-003", quantity=10, buy=False)
            self.act("trade", ingredient="MIN-002", quantity=10, buy=False)
            self.act("trade", ingredient="MIN-001", quantity=10, buy=False)
            self.problems.append("Solde nul, premier lys sans frais puis revente et contrat.")
        else:
            raise ValueError("Unpaid construction")
        return self.act("order", ingredient="MIN-001", quantity=1)

    def itinerary(self):
        give = self.act
        if self.mode == "rupture":
            order = self.empty_market()
        elif self.mode == "faillite":
            order = self.spend_all()
        else:
            order = give("order", ingredient="MIN-001", quantity=2)
            give("trade", ingredient="LIQ-001", quantity=1)
        give("sow", index=0, kind="moon")
        if self.mode == "disette":
            give("trade", ingredient="LIQ-003", quantity=5, buy=False)
            try:
                give("transform", recipe_id="evolving_chitin")
            except server.ActionError:
                give("transform", recipe_id="morphogenic_gel", batches=3)
                self.problems.append("Gel absent du sac, trois transmutations rétablissent le stock.")
            else:
                raise ValueError("Unpaid transmutation")
        elif self.mode == "artisan":
            give("mill", move="load", amount=2, version=0)
            for n in range(4):
                give("mill", move="press", version=n+1, amount=100)
            give("mill", move="collect", version=5)
        else:
            give("transform", recipe_id="morphogenic_gel")
        first, second = [give("summon", archetype="INF-3", ingredients={"MIN-001": 1}, seed=seed)
                         for seed in (42, 55)]
        give("transfer", uid=first, habitat="physical")
        give("build_habitat", name="Delta", rig="biped")
        give("transfer", uid=second, habitat="Delta")
        eyes = self.state["entities"][first]["anatomy"]["eyes"]
        give("mutate", uid=first, trait="eyes", value=4 if eyes == 2 else 2)
        give("care", uid=first)
        give("hybridize", first=first, second=second, seed=7)
        give("activate_ability", uid=second)
        self.checkpoint()
        give("install", habitat="physical", device="cleaner")
        give("set_threshold", habitat="physical", device="cleaner", threshold=20)
        give("start_breach", habitat="physical")
        give("wing_patrol", enabled=True)
        give("incubate", archetype="INF-3", seed=94)
        give("tick", count=1)
        for symbol in self.state["breaches"]["physical"]["target"]:
            give("press_symbol", habitat="physical", symbol=symbol)
        for i in range(3):
            bond = self.state["entities"][first]["bond"]
            give("offer", uid=first, charm=bond["request"], step=i)
        give("tick", count=19 if self.mode != "rupture" else 23)
        give("open_order", id=order)
        give("store_order", id=order)
        give("reap", index=0)
        give("harvest", uid=second)
        if self.mode != "artisan":
            for claim in ("warden", "watch", "bond"):
                give("claim", id=claim)
        give("craft_relic", id="hourglass")
        give("attune", uid=first)
        for ring, count in enumerate(self.state["crypt"]["target"]):
            for _ in range(min(count, 6-count)):
                give("turn_ring", ring=ring, step=-1 if count > 3 else 1)
        give("restore_echo")
        if self.mode != "artisan":
            give("depart", theme="inferno", forks=True)
            side = 1 if self.mode == "rupture" else 2
            give("crossing", move="vow", key=side, turns=0)
            panel = self.state["crossing"]
            path = next(order for count in range(6) for order in combinations(range(5), count)
                        if reduce(xor, (panel["links"][i] for i in order), panel["lit"]) == 31)
            for turn, i in enumerate(path):
                give("crossing", move="lever", key=i, turns=turn)
            give("collect", index=side)
        else:
            give("depart", theme="void")
            for i in range(3):
                give("collect", index=i)
        self.checkpoint()
        give("return")
        if not self.state["egg"]["ready"]:
            give("tick", count=self.state["egg"]["remaining"])
        give("hatch")
        self.checkpoint()
        return {"mode": self.mode, "trace": self.trace, "recoveries": self.problems}


if __name__ == "__main__":
    print(json.dumps([Campaign(name).itinerary() for name in ("artisan", "rupture", "faillite", "disette")]))
