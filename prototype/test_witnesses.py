"""Chronology and isolation of the returning voice in the gallery."""
import copy
import json
import unittest

from estate import BREACH
from witnesses import answer
from world import World


class TestWitnesses(unittest.TestCase):
    def setUp(self):
        self.w = w = World({"MIN-001": 9})
        w.build_habitat('C', 'biped')
        w.build_habitat('D', 'biped')
        for i, room in enumerate(('physical', 'spectral', 'C', 'D')):
            uid = w.summon(["origin", "form", "stability"], {"MIN-001": 1}, i,
                           archetype="SPE-1" if i == 1 else "INF-3", experimental=True)
            w.transfer(uid, room)

    def advance(self):
        for _ in range(BREACH["delay"]):
            self.w.tick()

    def hit(self, *rooms):
        for room in rooms:
            self.w.start_breach(room)
        self.advance()
        for room in rooms:
            self.w.isolate_breach(room)
            for m in self.w.breaches[room]["target"]:
                self.w.press_symbol(room, m)

    def load(self):
        before = self.w.dump()
        self.w = World.load(before)
        self.assertEqual(self.w.dump(), before)

    def test_silence_after_early_isolation_or_vacancy(self):
        w = self.w
        w.start_breach("spectral")
        w.isolate_breach("spectral")
        w.start_breach("C")
        w.build_habitat("E", "biped")
        w.transfer(next(k for k, e in w.entities.items() if e.habitat == "C"), "E")
        self.advance()
        self.assertNotIn("voices", json.loads(w.dump()))
        self.load()

    def test_two_different_aisles_not_combined(self):
        self.hit("physical", "D")
        self.assertEqual(sum(event["type"] == "apparition" for event in self.w.incidents), 0)
        other = copy.deepcopy(self.w.voices["groups"]["1"])
        self.w.build_habitat("A", "biped")
        self.load()
        self.assertEqual(self.w.voices["order"], ["physical", "spectral", "C", "D", "A"])
        self.hit("C")
        case = self.w.voices["groups"]["0"]
        self.assertEqual(case["hits"], 2)
        self.assertNotEqual(case["voices"][0]["mark"], case["voices"][1]["mark"])
        self.assertEqual(sum(event["type"] == "apparition" for event in self.w.incidents), 1)
        for note in reversed(case["voices"]):
            answer(self.w, 0, note["mark"])
            self.load()
        self.assertEqual(self.w.voices["groups"]["0"]["resolved"], 1)
        self.assertEqual(other, self.w.voices["groups"]["1"])

    def test_simultaneous_and_third_shock_dont_replace_evidence(self):
        self.hit("physical", "spectral", "C")
        case = self.w.voices["groups"]["0"]
        self.assertEqual(case["hits"], 3)
        first, second = case["voices"]
        self.assertEqual(answer(self.w, 0, second["mark"]), "correct")
        self.load()
        self.hit("physical")
        self.assertEqual(answer(self.w, 0, second["mark"]), "wrong")
        self.assertEqual(answer(self.w, 0, second["mark"]), "correct")
        self.assertEqual(answer(self.w, 0, first["mark"]), "silence")
        self.assertRaises(ValueError, answer, self.w, 0, first["mark"])
        self.hit("physical")
        self.hit("physical")
        self.load()
        case = self.w.voices["groups"]["0"]
        self.assertEqual((case["hits"], case["resolved"], case["step"]), (6, 1, 0))
        self.assertEqual(case["last"]["voices"], [first, second])
        self.assertEqual(len(case["voices"]), 2)

    def test_no_forged_testimony_or_progress(self):
        self.hit("physical", "spectral")
        for patch in ({"cycle": 0}, {"uid": "missing"}, {"room": "D"}, {"mark": False}):
            save = json.loads(self.w.dump())
            save["voices"]["groups"]["0"]["voices"][0].update(patch)
            self.assertRaises(ValueError, World.load, json.dumps(save))
        for k, value in (("step", 2), ("step", True), ("resolved", 2), ("hits", 0), ("voices", None)):
            save = json.loads(self.w.dump())
            save["voices"]["groups"]["0"][k] = value
            self.assertRaises(ValueError, World.load, json.dumps(save))
        for aisle, symbol in ((0, True), (False, 1), (-1, 0), (0, 6), (0, -1), (1, 0)):
            self.assertRaises(ValueError, answer, self.w, aisle, symbol)
