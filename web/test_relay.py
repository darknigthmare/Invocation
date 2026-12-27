"""Private two-place codes, short expiry and a card-only channel."""
import unittest

if __package__:
    from . import server
    from .duplex_relay import Relay
else:
    import server
    from duplex_relay import Relay


class DuetRelay(unittest.TestCase):
    def setUp(self):
        self.now = 500
        self.server = Relay(lambda: self.now)
        self.room = self.server.exchange({"op": "open"})
        self.code = self.room["code"]
        self.host = self.room["key"]

    def exchange(self, op, key=None, **extra):
        return self.server.exchange({"op": op, "code": self.code, "key": key, **extra})

    def test_expire_without_peer(self):
        self.now += 181
        self.assertEqual(self.exchange("join"), {"stage": "lost"})

    def test_two_seats_and_no_third_player(self):
        self.assertEqual(self.exchange("read", self.host), {"stage": "waiting"})
        guest = self.exchange("join")["key"]
        self.assertNotEqual(guest, self.host)
        self.assertEqual(self.exchange("join"), {"stage": "lost"})
        self.assertEqual(self.exchange("read", "a"*32), {"stage": "lost"})
        self.assertEqual(self.exchange("read", self.host), {"stage": "ready"})
        self.now += 901
        self.assertEqual(self.exchange("read", guest), {"stage": "lost"})

    def test_keys_are_scoped_and_only_public_fields_cross(self):
        guest = self.exchange("join")["key"]
        call = {"kind": "call", "id": "a"*32, "clue": "Une plume…", "stock": 2}
        reply = {"kind": "reply", "id": call["id"], "need": "sun"}
        for role, data in [(self.host, reply), (guest, call), (guest, dict(reply, need="x")),
                           (self.host, dict(call, stock=True)), (self.host, dict(call, clue="\n"))]:
            with self.assertRaises(ValueError):
                self.exchange("post", role, card=data)
        self.exchange("post", self.host, card=dict(call, note="secret", uid="private"))
        read = self.exchange("read", guest)
        self.assertEqual(read["card"], call)
        self.assertNotIn("card", self.exchange("read", guest, after=read["seq"]))
        self.exchange("post", guest, card=dict(reply, save="private"))
        self.assertEqual(self.exchange("read", self.host)["card"], reply)
        self.exchange("close", guest)
        self.assertEqual(self.exchange("read", self.host), {"stage": "lost"})

    def test_resource_limit_recovers_on_expiry(self):
        for _ in range(63):
            self.server.exchange({"op": "open"})
        self.assertEqual(self.server.exchange({"op": "open"}), {"stage": "busy"})
        self.now += 180
        self.assertEqual(self.server.exchange({"op": "open"})["stage"], "waiting")
