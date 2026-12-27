"""One resident, one authoritative inventory and a replayable duet receipt."""
import re
from uuid import uuid4

import bonds


def check(ok, error="Invalid duet"):
    if not ok:
        raise ValueError(error)


def begin(world, uid, step, charm):
    """Seal player one's choice before sending the clue. No debit yet."""
    check(world.duplex is None or world.duplex["outcome"] is not None, "Duet pending")
    world._bond_partner(uid)
    status = world.bond_status(uid)
    check(type(step) is int and step == status["step"] and status["request"], "Stale offering")
    check(charm in bonds.CHARMS, "Invalid charm")
    stock = world.inventory.get("MIN-002", 0)
    check(stock > 0, "Duet crystal missing")
    world.duplex = {
        "id": uuid4().hex, "uid": uid, "step": step, "cycle": world.cycles,
        "charm": charm, "wanted": status["request"], "answer": None,
        "outcome": None, "stock": stock,
    }
    return world.duplex["id"]


def pending(world, ticket):
    pact = world.duplex
    check(pact and pact["id"] == ticket, "Stale duet")
    return pact


def cancel(world, ticket):
    pact = pending(world, ticket)
    check(pact["outcome"] is None, "Stale duet")
    world.duplex = None


def answer(world, ticket, need):
    """Host alone commits the pair. Identical retries read the old receipt."""
    pact = pending(world, ticket)
    check(need in bonds.CHARMS, "Invalid charm")
    if pact["outcome"] is not None:
        check(pact["answer"] == need, "Stale duet")
        return "duplicate"
    uid = pact["uid"]
    entity = world._bond_partner(uid)
    status = world.bond_status(uid)
    check(status["step"] == pact["step"] and status["request"] == pact["wanted"]
          and world.cycles == pact["cycle"], "Stale duet")
    if pact["charm"] != need:
        outcome = "retry"
    else:
        if need == pact["wanted"]:
            check(world.inventory.get("MIN-002", 0) > 0, "Duet crystal missing")
        outcome = world.offer(uid, need, pact["step"])
        if outcome != "wrong":
            world.inventory["MIN-002"] -= 1
            entity.trust = min(100, entity.trust + 2)
            world._record("duplex", "Accord de verre · Deux voix, un cristal.",
                          entity=uid, habitat=entity.habitat, charm=need)
    pact.update(answer=need, outcome=outcome, stock=world.inventory.get("MIN-002", 0))
    return outcome


def validate(world):
    pact = world.duplex
    if pact is None:
        return
    check(type(pact) is dict and pact.keys() == {
        "id", "uid", "step", "cycle", "charm", "wanted", "answer", "outcome", "stock"
    })
    check(type(pact["id"]) is str and re.fullmatch("[0-9a-f]{32}", pact["id"]))
    uid, step, cycle, stock = (pact[k] for k in ("uid", "step", "cycle", "stock"))
    check(type(uid) is str and uid in world.entities)
    check(type(step) is int and type(cycle) is int and 0 <= cycle <= world.cycles)
    check(type(stock) is int and stock >= 0)
    latest = bonds.step(world.bonds.get(uid, bonds.new_bond()))
    check(0 <= step <= latest)
    charm, wanted, need = (pact[k] for k in ("charm", "wanted", "answer"))
    check(charm in bonds.CHARMS and wanted in bonds.CHARMS)
    if need is None:
        check(pact["outcome"] is None and stock > 0)
        return
    check(need in bonds.CHARMS)
    if charm != need:
        expected = "retry"
    elif wanted != need:
        expected = "wrong"
    else:
        check(step < latest)
        expected = "bonded" if step % 3 == 2 else "correct"
    check(pact["outcome"] == expected)
