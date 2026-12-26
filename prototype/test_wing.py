"""Glass wing plans, unpowered routes and the glass orchid economy."""
import json
import unittest
from itertools import product

from estate import LOG_LIMIT
from world import World

# Enumerate the legal footprints independently of the game's adjacency function.
# In each pair the first slot belongs to the store and the second to the dome.
FOOTPRINTS = {(1, 4), (3, 4), (3, 6), (4, 5), (4, 6), (4, 8), (5, 8), (6, 8)}
PLANS = FOOTPRINTS | {(b, a) for a, b in FOOTPRINTS}
EDGES = {(0, 1), (1, 2), (3, 4), (4, 5), (6, 7), (7, 8),
         (0, 3), (3, 6), (1, 4), (4, 7), (2, 5), (5, 8)}


def linked(a, b):
    return (a, b) in EDGES or (b, a) in EDGES


class GlassWingTests(unittest.TestCase):
    def setUp(self):
        self.world = World(credits=0)

    def rejected(self, operation, *args):
        saved = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), saved)

    def reload(self):
        saved = self.world.dump()
        self.world = World.load(saved)
        self.assertEqual(self.world.dump(), saved)

    def advance(self, hours):
        for _ in range(hours):
            self.world.tick()

    def plant(self):
        self.world.wing_walk("store")
        self.world.wing_seed()
        self.world.wing_walk("dome")
        self.world.wing_plant()

    def test_all_legal_plans_reachable_and_disconnections_rejected_atomically(self):
        pending, seen = [(4, 3)], set()
        while pending:
            plan = pending.pop()
            if plan in seen:
                continue
            seen.add(plan)
            for i, slot in product(range(2), range(9)):
                room = ("store", "dome")[i]
                self.world = w = World()
                w.wing["rooms"].update(store=plan[0], dome=plan[1])
                w.wing.update(at=room, power=False, seed=True)
                candidate = list(plan)
                if slot == plan[1-i]:
                    candidate[1-i] = plan[i]
                candidate[i] = slot
                result = tuple(candidate)
                with self.subTest(plan=plan, room=room, slot=slot):
                    if result not in PLANS or result == plan:
                        self.rejected(w.wing_move, room, slot)
                        continue
                    w.wing_move(room, slot)
                    self.reload()
                    self.assertEqual(self.world.wing["rooms"], {"gate": 7, "store": result[0], "dome": result[1]})
                    self.assertEqual(self.world.wing["at"], room)
                    self.assertTrue(self.world.wing["seed"])
                    self.assertFalse(self.world.wing["power"])
                    pending.append(result)
        self.assertEqual(seen, PLANS)
        self.assertEqual(len(seen), 16)

    def test_every_room_has_a_walkable_exit_without_power_in_every_plan(self):
        for store, dome in PLANS:
            rooms = {"gate": 7, "store": store, "dome": dome}
            for start, destination in product(rooms, repeat=2):
                with self.subTest(rooms=rooms, start=start, destination=destination):
                    self.world = w = World()
                    w.wing.update(rooms=rooms, at=start, power=False)
                    if linked(rooms[start], rooms[destination]):
                        w.wing_walk(destination)
                        self.assertEqual(w.wing["at"], destination)
                    else:
                        self.rejected(w.wing_walk, destination)
                    at = w.wing["at"]
                    if at != "gate":
                        if not linked(rooms[at], 7):
                            w.wing_walk("store" if at == "dome" else "dome")
                        w.wing_walk("gate")
                    w.wing_power()
                    self.assertTrue(w.wing["power"])

    def test_invalid_moves_locations_and_inventory_requests_are_atomic(self):
        w = self.world
        for room in (None, {}, [], "invalid", "DOME", 1, True):
            self.rejected(w.wing_move, room, 1)
            self.rejected(w.wing_walk, room)
        for slot in (False, True, 1.0, -1, 9, [], {}, "1", None, 7):
            self.rejected(w.wing_move, "dome", slot)
        self.rejected(w.wing_move, "gate", 4)
        for operation in (w.wing_seed, w.wing_plant, w.wing_harvest):
            self.rejected(operation)
        w.wing_walk("store")
        self.rejected(w.wing_power)
        w.wing_walk("dome")
        self.rejected(w.wing_plant)
        self.rejected(w.wing_power)
        w.wing_walk("store")
        w.wing_seed()
        self.rejected(w.wing_seed)
        self.rejected(w.wing_plant)
        w.wing_walk("dome")
        w.wing_plant()
        self.rejected(w.wing_plant)
        w.wing_walk("store")
        self.rejected(w.wing_seed)
        w.wing_walk("dome")
        self.advance(2)
        self.rejected(w.wing_harvest)
        self.rejected(w.claim, "architect")

    def test_power_outage_preserves_partial_charge_and_seed_on_reload(self):
        self.world.wing_power()
        self.world.wing_walk("store")
        self.rejected(self.world.wing_seed)
        self.world.wing_walk("gate")
        self.world.wing_power()
        self.world.wing_walk("store")
        self.world.wing_seed()
        self.world.wing_walk("gate")
        self.world.wing_power()
        self.reload()
        self.world.wing_walk("store")
        self.world.wing_walk("dome")
        self.rejected(self.world.wing_plant)
        self.assertTrue(self.world.wing["seed"])
        self.world.wing_walk("store")
        self.world.wing_walk("gate")
        self.world.wing_power()
        self.world.wing_walk("store")
        self.world.wing_walk("dome")
        self.world.wing_plant()
        self.assertFalse(self.world.wing["seed"])
        self.assertEqual(self.world.wing["growth"], 0)
        self.advance(1)
        self.world.wing_walk("store")
        self.world.wing_walk("gate")
        self.world.wing_power()
        self.world.sow(0, "moon")
        self.advance(24)
        self.reload()
        self.assertEqual(self.world.wing["growth"], 1)
        self.assertFalse(self.world.wing["power"])
        self.assertEqual(self.world.reap(0)["quantity"], 2)
        self.assertTrue(all(self.world.power.values()))
        self.world.set_power("physical", False)
        self.world.wing_power()
        self.advance(2)
        self.assertEqual(self.world.wing["growth"], 3)
        self.assertFalse(self.world.power["physical"])
        self.world.wing_power()
        self.world.wing_walk("store")
        self.world.wing_walk("dome")
        self.rejected(self.world.wing_harvest)
        self.advance(12)
        self.assertEqual(self.world.wing["growth"], 3)
        self.assertEqual(sum(e["type"] == "wing_ready" for e in self.world.incidents), 1)

    def test_expedition_keeps_growth_and_defers_every_action(self):
        self.plant()
        self.world.depart("frost")
        self.advance(3)
        self.reload()
        w = self.world
        for operation, args in ((w.wing_move, ("dome", 8)), (w.wing_walk, ("store",)),
                                (w.wing_power, ()), (w.wing_seed, ()), (w.wing_plant, ()), (w.wing_harvest, ())):
            self.rejected(operation, *args)
        self.advance(30)
        w.return_home()
        self.assertEqual(w.wing_harvest(), {"ingredient": "MIN-001", "quantity": 2})
        self.assertEqual(w.inventory, {"MIN-001": 2})
        self.assertEqual(w.credits, 0)
        self.assertIsNone(w.wing["growth"])
        self.assertEqual(w.wing["harvests"], 1)
        self.assertEqual([e["type"] for e in w.incidents],
                         ["wing_walk", "wing_seed", "wing_walk", "wing_plant", "wing_ready", "wing_harvest"])
        self.assertEqual(w.incidents[-2]["cycle"], 3)
        self.rejected(w.wing_harvest)
        for _ in range(LOG_LIMIT // 2):
            w.wing_walk("store")
            w.wing_walk("dome")
        self.assertTrue(all(e["type"] == "wing_walk" for e in w.incidents))
        self.reload()
        self.assertEqual(self.world.claim("architect"), 45)
        self.reload()
        self.rejected(self.world.claim, "architect")
        self.assertEqual(self.world.credits, 45)

    def test_veins_rotate_after_every_harvest_and_reward_the_final_layout(self):
        total = 0
        # The second run misses the active vein. It must still move on to 6.
        for n, (slot, expected) in enumerate(((8, 3), (8, 2), (6, 3), (8, 3), (1, 3)), 1):
            self.plant()
            self.advance(3)
            self.world.wing_move("dome", slot)
            self.reload()
            result = self.world.wing_harvest()
            self.assertEqual(result, {"ingredient": "MIN-001", "quantity": expected})
            total += expected
            self.assertEqual(self.world.wing["harvests"], n)
            self.assertEqual(self.world.inventory["MIN-001"], total)
            self.world.wing_move("dome", 3)
            self.world.wing_walk("store")
            self.world.wing_walk("gate")
        self.assertEqual(self.world.claim("architect"), 45)
        self.assertEqual(self.world.credits, 45)
        self.rejected(self.world.claim, "architect")

    def test_world_load_rejects_stranded_or_impossible_states(self):
        raw = json.loads(self.world.dump())
        for fields in ({"at": "other"}, {"rooms": {"gate": 7, "store": 4, "dome": 0}},
                       {"growth": 1}, {"harvests": 1}, {"seed": True, "growth": 0}):
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                World.load(json.dumps({**raw, "wing": {**raw["wing"], **fields}}))


class SentinelTests(unittest.TestCase):
    def setUp(self):
        self.world = World({"POU-004": 2, "LIQ-002": 1}, credits=500)

    def occupy(self, room):
        ingredient = "LIQ-002" if room == "spectral" else "POU-004"
        uid = self.world.summon(["origin", "form", "stability"], {ingredient: 1}, 42)
        self.world.transfer(uid, room)
        return uid

    def advance(self, hours):
        for _ in range(hours):
            self.world.tick()

    def reload(self):
        self.world = World.load(self.world.dump())

    def test_scout_visits_checkpoints_in_order_on_all_sixteen_plans(self):
        for store, dome in PLANS:
            with self.subTest(store=store, dome=dome):
                self.world = World()
                rooms = self.world.wing["rooms"]
                rooms.update(store=store, dome=dome)
                self.world.wing_patrol(True)
                previous, leg = "gate", 0
                visited = []
                for _ in range(4):
                    self.advance(1)
                    self.reload()
                    scout = self.world.wing["scout"]
                    self.assertTrue(linked(rooms[previous], rooms[scout["at"]]))
                    if scout["leg"] != leg:
                        visited.append(scout["at"])
                        leg = scout["leg"]
                    previous = scout["at"]
                self.assertEqual(visited, ["store", "dome", "gate"])
                self.assertEqual(scout["rounds"], 1)
                self.advance(96)
                self.assertEqual(scout["rounds"], 25)
                self.assertEqual([e["type"] for e in self.world.incidents], ["wing_patrol"])

    def test_move_recalculates_next_door_and_pauses_keep_the_leg(self):
        w = self.world
        for invalid in ("true", 1, 0, None, [], {}, 1.0):
            with self.assertRaises(ValueError):
                w.wing_patrol(invalid)
        self.assertEqual(w.incidents, [])
        w.wing_power()
        w.wing_patrol(True)
        w.wing_patrol(True)
        self.advance(4)
        self.assertEqual(w.wing["scout"]["at"], "gate")
        w.wing_power()
        self.advance(1)
        w.wing_move("dome", 8)
        w.wing_power()
        self.reload()
        self.advance(12)
        w = self.world
        self.assertEqual(w.wing["scout"], {"at": "store", "enabled": True, "leg": 1, "rounds": 0, "rescues": 0})
        w.wing_power()
        self.advance(1)
        # The gate now sits between the two rooms. Crossing it is not a full lap.
        self.assertEqual(w.wing["scout"]["at"], "gate")
        self.assertEqual(w.wing["scout"]["rounds"], 0)
        w.wing_walk("store")
        w.wing_patrol(False)
        w.wing_patrol(False)
        self.reload()
        self.advance(10)
        w = self.world
        self.assertEqual(w.wing["scout"]["leg"], 1)
        self.assertEqual(w.wing["scout"]["at"], "gate")
        w.wing_patrol(True)
        self.advance(1)
        self.assertEqual(w.wing["scout"]["at"], "dome")
        self.advance(1)
        self.assertEqual(w.wing["scout"]["rounds"], 1)
        self.assertEqual(w.wing["at"], "store")
        self.assertEqual([e["enabled"] for e in w.incidents if e["type"] == "wing_patrol"], [True, False, True])

    def test_two_deadline_rescues_ordered_by_urgency_leave_manual_seals(self):
        phantom, imp = self.occupy("spectral"), self.occupy("physical")
        stock = self.world.inventory.copy()
        self.world.start_breach("spectral")
        self.advance(1)
        self.world.start_breach("physical")
        self.advance(1)
        self.world.wing_patrol(True)
        self.advance(1)
        self.reload()
        w = self.world
        self.assertIsNotNone(w.breaches["spectral"]["isolated"])
        self.assertIsNone(w.breaches["physical"]["isolated"])
        self.advance(1)
        rescues = [e for e in w.incidents if e["type"] == "wing_rescue"]
        self.assertEqual([(e["habitat"], e["cycle"]) for e in rescues], [("spectral", 3), ("physical", 4)])
        self.assertIn("Chambre spectrale", rescues[0]["message"])
        self.assertIn("Myr", rescues[0]["message"])
        self.assertEqual(w.entities[phantom].contamination, 4)
        self.assertEqual(w.entities[imp].contamination, 4)
        self.assertEqual(w.wing["scout"], {"at": "gate", "enabled": True, "leg": 0, "rounds": 0, "rescues": 2})
        self.assertEqual(w.inventory, stock)
        self.assertEqual((w.credits, w.sealed), (500, 0))
        for contract in ("warden", "watch", "architect"):
            with self.assertRaises(ValueError):
                w.claim(contract)
        for symbol in w.breaches["spectral"]["target"]:
            w.press_symbol("spectral", symbol)
        self.assertEqual(w.claim("warden"), 40)
        self.advance(4)
        self.assertEqual(w.wing["scout"]["rescues"], 2)
        self.assertEqual(w.wing["scout"]["rounds"], 1)
        self.assertEqual(w.breaches["physical"]["progress"], 0)

    def test_only_one_rescue_per_hour_and_no_action_on_open_or_isolated_breaches(self):
        w = self.world
        self.occupy("spectral")
        self.occupy("physical")
        w.start_breach("spectral")
        w.start_breach("physical")
        w.wing_power()
        w.wing_patrol(True)
        self.advance(2)
        w.wing_power()
        self.advance(1)
        self.assertIsNotNone(w.breaches["physical"]["isolated"])
        self.assertIsNone(w.breaches["spectral"]["isolated"])
        w.press_symbol("physical", w.breaches["physical"]["target"][0])
        self.reload()
        self.advance(10)
        w = self.world
        self.assertEqual(w.breaches["physical"]["progress"], 1)
        self.assertIsNone(w.breaches["spectral"]["isolated"])
        self.assertEqual(w.wing["scout"]["rescues"], 1)
        self.assertEqual(sum(e["type"] == "breach_open" for e in w.incidents), 1)
        self.assertFalse(any(e["type"] == "breach_isolated" for e in w.incidents))

    def test_intervention_away_is_independent_of_backup_and_manual_control(self):
        w = self.world
        self.occupy("physical")
        w.install("physical", "backup")
        w.start_breach("physical")
        w.set_power("physical", False)
        w.wing_patrol(True)
        w.depart("inferno")
        with self.assertRaises(ValueError):
            w.wing_patrol(False)
        self.advance(5)
        self.assertTrue(w.power["physical"])
        self.assertEqual(w.devices["physical"]["backup"]["uses"], 1)
        self.assertEqual(w.wing["scout"]["rescues"], 1)
        self.assertEqual(w.wing["scout"]["rounds"], 1)
        self.assertEqual(w.credits, 405)
        w.return_home()
        with self.assertRaises(ValueError):
            w.isolate_breach("physical")
        self.assertEqual(w.sealed, 0)
