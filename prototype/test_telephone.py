"""Ordinary saves and input replay at the switchboard."""

import json
import unittest
from itertools import product

from cli import new_world
import telephone as phone
from world import World


def turn(w, move, value=None, family=None):
    return phone.turn(w, phone.view(w)["revision"], move, value, family)


def start(rate=100):
    w = new_world()
    w.set_pack("DLC10", True)
    turn(w, "rate", rate)
    return w


def advance(w, n=3):
    for _ in range(n):
        w.tick()


def enter(w):
    call = w.exchange["line"]
    code = phone.order(call["case"], call["family"], call["when"])[1]
    turn(w, "lift")
    for d in code:
        turn(w, "dial", int(d))
    return turn(w, "send")


class Exchange(unittest.TestCase):
    def test_six_rates_on_real_hours_and_no_change_to_core_saves(self):
        w = new_world()
        advance(w, 60)
        self.assertNotIn("exchange", json.loads(w.dump()))
        self.assertIsNone(phone.view(w))
        for rate in phone.RATES:
            w = start(rate)
            for i in range(100):
                advance(w)
                if w.exchange["line"]:
                    turn(w, "hang")
                if i % 7 == 0:
                    w = World.load(w.dump())
            self.assertEqual((w.exchange["slots"], w.exchange["calls"]), (100, rate))
        # Selecting the same rate does not force the next centile.
        w = start(1)
        advance(w)
        turn(w, "hang")
        for _ in range(99):
            turn(w, "rate", 0)
            turn(w, "rate", 1)
            advance(w)
        self.assertEqual(w.exchange["calls"], 1)

    def test_every_incident_and_caller_with_no_replayed_payments(self):
        w = start()
        budget = w.credits
        seen = set()
        for i in range(150):
            advance(w)
            c = w.exchange["line"]
            seen.add((c["family"], c["case"]))
            before = w.exchange["revision"]
            result = enter(w)
            self.assertTrue(result["connected"])
            self.assertEqual(result["bonus"], phone.REWARD if i < 10 else 0)
            self.assertEqual(result["token"], i < 15)
            w = World.load(w.dump())
            with self.assertRaisesRegex(ValueError, "Stale"):
                phone.turn(w, before + 4, "send")
        self.assertEqual(seen, set(product(phone.CALLERS, range(10))))
        self.assertEqual(w.credits, budget + 10 * phone.REWARD)
        self.assertEqual(len(w.exchange["awards"]), 15)
        self.assertEqual(phone.view(w)["trophies"], list(range(10)))

    def test_demo_has_no_prize_and_uses_readable_clues(self):
        w = start(0)
        for family in phone.CALLERS:
            for case in range(10):
                turn(w, "demo", case, family)
                slip = phone.view(w)["line"]["slip"]
                self.assertEqual(len(slip), 5 if case == 7 else 3)
                strip, target = phone.order(case, family, 0)
                self.assertEqual(strip, slip)
                self.assertRegex(target, r"^[0-9]{3}$")
                self.assertEqual(enter(w), dict(connected=True, bonus=0, token=False))
        self.assertEqual(w.exchange["stamps"], [])
        self.assertEqual(w.exchange["awards"], {})
        self.assertEqual(World.load(w.dump()).credits, w.credits)

    def test_direction_labels_unique_and_consistent(self):
        zeroes, solutions = 0, set()
        for family, case in product(phone.CALLERS, range(10)):
            for hour in (0, 3, 102, 618):
                slip, target = phone.order(case, family, hour)
                zeroes += int(target.startswith("0"))
                solutions.add(target)
                digits = [s["digit"] for s in slip]
                if case == 0:
                    route = digits[::-1]
                elif case in (1, 4, 5):
                    keys = {
                        1: ["I", "II", "III"],
                        4: ["Grave", "Médium", "Aigu"],
                        5: ["9 m", "5 m", "1 m"],
                    }
                    lookup = {s["label"]: s["digit"] for s in slip}
                    route = [lookup[k] for k in keys[case]]
                elif case == 6:
                    i = next(i for i, s in enumerate(slip) if s["label"] == "Présidence")
                    route = [digits[(i + j) % 3] for j in range(3)]
                elif case == 7:
                    route = [s["digit"] for s in slip if s["label"] != "Grève"]
                else:
                    route = [{2: d + 5, 3: d + 2, 8: 9 - d, 9: d * 2}[case] % 10 for d in digits]
                self.assertEqual(route, list(map(int, target)))
        self.assertGreater(zeroes, 40)
        self.assertGreater(len(solutions), 300)

    def test_incoming_suspension_for_pack_rate_and_individual_mask(self):
        w = start()
        advance(w)
        caller = w.exchange["line"]["family"]
        turn(w, "lift")
        turn(w, "dial", 0)
        turn(w, "dial", 2)
        for state in ("rate", "pack", "mask"):
            if state == "rate":
                turn(w, "rate", 0)
            elif state == "mask":
                w.mask_family(caller, True)
            else:
                w.set_pack("DLC10", False)
            advance(w, 45)
            self.assertEqual(w.exchange["slots"], 1)
            self.assertIsNone((phone.view(w) or {}).get("line"))
            w = World.load(w.dump())
            with self.assertRaisesRegex(ValueError, "Silent"):
                phone.turn(w, w.exchange["revision"], "dial", 1)
            if state == "rate":
                turn(w, "rate", 100)
            elif state == "mask":
                w.mask_family(caller, False)
            else:
                w.set_pack("DLC10", True)
            self.assertEqual(phone.view(w)["line"]["digits"], "02")
        turn(w, "erase")
        self.assertEqual(w.exchange["line"]["digits"], "0")
        for _ in range(2):
            turn(w, "dial", 0)
        self.assertFalse(turn(w, "send")["connected"])
        self.assertEqual(w.exchange["line"]["errors"], 1)
        self.assertEqual(w.exchange["line"]["digits"], "")
        self.assertEqual(w.exchange["awards"], {})

    def test_invite_fifteen_in_bound_edition_exact_cost_and_one_trust_bonus(self):
        w = start()
        w.inventory = {}
        for i in range(15):
            advance(w)
            enter(w)
        f = phone.CALLERS[0]
        with self.assertRaisesRegex(ValueError, "stock"):
            phone.invite(w, w.exchange["revision"], f)
        self.assertFalse(w.exchange["invited"])
        w.inventory = {"MIN-001": 15}
        for f in phone.CALLERS:
            w.mask_family(f, True)
            self.assertNotIn(f, phone.view(w)["keepsakes"])
            with self.assertRaises(ValueError):
                phone.invite(w, w.exchange["revision"], f)
            w.mask_family(f, False)
            uid = phone.invite(w, w.exchange["revision"], f)
            w = World.load(w.dump())
            e = w.entities[uid]
            self.assertEqual(e.genome, phone.guest(f))
            self.assertEqual(e.anatomy, phone.rules()["guests"][f]["anatomy"])
            self.assertEqual((e.trust, e.anatomy["arms"], e.anatomy["eyes"]), (60, 2, 2))
            self.assertEqual(phone.view(w)["keepsakes"][f], uid)
            with self.assertRaises(ValueError):
                phone.invite(w, w.exchange["revision"], f)
        self.assertEqual(len(w.entities), 15)
        self.assertEqual(w.inventory["MIN-001"], 0)

    def test_reject_bad_history_and_out_of_sequence_digits(self):
        w = start()
        advance(w)
        for op, value in (
            ("dial", 3),
            ("erase", None),
            ("send", None),
            ("rate", True),
            ("rate", 40),
            ("demo", 1),
        ):
            before = w.dump()
            with self.assertRaises(ValueError):
                turn(w, op, value, phone.CALLERS[2])
            self.assertEqual(w.dump(), before)
        turn(w, "lift")
        for d in (-1, 10, True, "7", 1.0, {}):
            with self.assertRaises(ValueError):
                turn(w, "dial", d)
        for name, value in (
            ("rate", True),
            ("slots", 2),
            ("stamps", [1]),
            ("awards", {"JOK-1": 1}),
            ("invited", {"JOK-1": "x"}),
            ("calls", 3),
            ("revision", False),
        ):
            data = json.loads(w.dump())
            data["exchange"][name] = value
            with self.assertRaises(ValueError):
                World.load(json.dumps(data))
        for name, value in (
            ("digits", "⑩"),
            ("digits", "3456"),
            ("when", 0),
            ("demo", 1),
            ("case", True),
            ("family", "INF-3"),
            ("up", 1),
            ("errors", 9),
        ):
            data = json.loads(w.dump())
            data["exchange"]["line"][name] = value
            with self.assertRaises(ValueError):
                World.load(json.dumps(data))
