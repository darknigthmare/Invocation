"""Small, in-memory rendezvous for two players on the same game server."""
import re
import secrets
from threading import Lock
from time import monotonic

from bonds import CHARMS


def require(ok):
    if not ok:
        raise ValueError("Invalid relay message")


def clean_card(value, role):
    """Keep only one public game card. Never forward a save, SDP or notes."""
    require(type(value) is dict)
    kind, ticket = value.get("kind"), value.get("id")
    require(type(ticket) is str and re.fullmatch(r"[a-f0-9]{32}", ticket))
    result = {"kind": kind, "id": ticket}
    if role == "guest":
        require(kind == "reply" and value.get("need") in CHARMS)
        return dict(result, need=value["need"])
    require(kind in ("call", "receipt"))
    stock = value.get("stock")
    require(type(stock) is int and 0 <= stock <= 2**53-1)
    if kind == "receipt":
        require(value.get("need") in CHARMS)
        require(value.get("outcome") in ("correct", "bonded", "wrong", "retry"))
        return dict(result, stock=stock, need=value["need"], outcome=value["outcome"])
    clue = value.get("clue")
    require(type(clue) is str and 0 < len(clue) < 250 and clue.isprintable())
    return dict(result, stock=stock, clue=clue)


class Relay:
    """Pair once. A code is not a read credential. Each end gets its own key."""
    def __init__(self, clock=monotonic):
        self.clock = clock
        self.lock = Lock()
        self.rooms = {}

    def exchange(self, request):
        require(type(request) is dict)
        with self.lock:
            now = self.clock()
            self.rooms = {k: v for k, v in self.rooms.items() if v["expires"] > now}
            op = request.get("op")
            if op == "open":
                if len(self.rooms) >= 64:
                    return {"stage": "busy"}
                while True:
                    code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(10))
                    if code not in self.rooms:
                        break
                key = secrets.token_urlsafe(24)
                self.rooms[code] = {"host": key, "expires": now+180, "seq": 0}
                return {"stage": "waiting", "code": code, "key": key}
            code = request.get("code")
            require(type(code) is str and re.fullmatch("[A-Z2-9]{10}", code))
            room = self.rooms.get(code)
            if room is None:
                return {"stage": "lost"}
            if op == "join":
                if "guest" in room:
                    return {"stage": "lost"}
                key = room["guest"] = secrets.token_urlsafe(24)
                room["expires"] = now+900
                return {"stage": "ready", "key": key}
            key = request.get("key")
            require(type(key) is str and re.fullmatch("[a-zA-Z0-9_-]{32}", key))
            role = next((name for name in ("host", "guest")
                         if name in room and secrets.compare_digest(room[name], key)), None)
            if role is None:
                return {"stage": "lost"}
            if op == "close":
                del self.rooms[code]
                return {"stage": "lost"}
            require(op in ("read", "post"))
            if "guest" not in room:
                return {"stage": "waiting"}
            if op == "post":
                card = clean_card(request.get("card"), role)
                room["seq"] += 1
                room[role + "_card"] = (room["seq"], card)
            after = request.get("after", 0)
            require(type(after) is int and after >= 0)
            seq, card = room.get("guest_card" if role == "host" else "host_card", (0, None))
            if seq > after:
                return {"stage": "ready", "seq": seq, "card": card}
            return {"stage": "ready"}
