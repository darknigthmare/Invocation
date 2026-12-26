"""Check a backup across two local origins. Build either edition first."""
import hashlib
import json
import secrets
import shutil
import sys
import tempfile
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from server import GameServer, apply_action, restore
from smoke import controls

PREFIX = "abyssarium.1."


@contextmanager
def serve(dist, key_file, static):
    address = ("127.0.0.1", 0)
    server = (ThreadingHTTPServer(address, partial(SimpleHTTPRequestHandler, directory=dist))
              if static else GameServer(address, dist=dist, key_file=key_file))
    with server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()


def fixture(key):
    data = apply_action(key, {"action": "new"})

    def act(action, **args):
        nonlocal data
        data = apply_action(key, {"action": action, "args": args, "save": data["save"]})
        return data["result"]

    args = dict(archetype="INF-3", seed="18446744073709551615", glyphs=["origin", "form", "stability"],
                path=[], ingredients={"MIN-001": 1})
    uid = act("summon", **args)
    act("transfer", uid=uid, habitat="physical")
    act("annotate", uid=uid, note="Note privée · énergie < 75 %\nConstruire l’enclos.")
    act("attune", uid=uid)
    act("turn_ring", ring=0, step=1)
    order = act("order", ingredient="MIN-001", quantity=2)
    return dict(save=data["save"], time=1700000000000, uid=uid, studies=["summon","transfer"],
                journal=[dict(cycle=0, uid=uid, args=args)], orderId=order,
                draft=dict(archetype="INF-3", seed="42", glyphs=[], path=[], partial=[[185, 322], [210, 341]]),
                weighing={'ingredient':'MIN-001','target':2,'count':1},
                cycles=0, place="crypt", mix={"MIN-001": 1}, total=1, credits=data["state"]["credits"])


def test(browser, src, dst, key, static, bad=None):
    page = browser.new_page(viewport={"width": 420, "height": 780})
    button, click, capture, errors = controls(page)

    def slot(name):
        return page.evaluate("k => JSON.parse(localStorage.getItem(k))", PREFIX + name)

    def select(raw, valid=True):
        page.evaluate("document.querySelector('#backup-status').textContent = ''")
        with page.expect_file_chooser() as picker:
            click("backup-import")
        picker.value.set_files({"name": "partie.json", "mimeType": "application/json", "buffer": raw})
        page.wait_for_function("""() => document.querySelector('#backup-target') ||
            /invalide|incompatible|endommagé|version|maximum|autre serveur/.test(
              document.querySelector('#backup-status')?.textContent || '')""")
        assert bool(page.locator("#backup-target").count()) == valid, page.locator(".backup").inner_text()

    world = fixture(key)
    page.goto(src)
    if static:
        page.evaluate("key=>localStorage.setItem('abyssarium.1.profileKey',key)", key.hex())
    page.evaluate("v=>localStorage.setItem('abyssarium.1.auto',JSON.stringify(v))", world)
    click("open:saves")
    with page.expect_download() as download:
        click("backup-export")
    raw = download.value.path().read_bytes()
    assert key.hex().encode() not in raw
    print("Export OK")
    page.goto(dst)
    click("open:saves")
    select(raw)
    assert slot("slot1") is None
    capture("import-preview")
    assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    click("backup-cancel")
    assert slot("slot1") is None
    select(raw)
    click("backup-confirm")
    button("load:slot1").wait_for()
    copy = slot("slot1")
    assert slot("auto") is None and slot("previous") is None
    local = bytes.fromhex(page.evaluate("localStorage.getItem('abyssarium.1.profileKey')")) if static else key
    assert (local != key) == static
    assert restore(local, copy["save"]).dump() == restore(key, world["save"]).dump()
    for field in ("journal", "draft", "orderId", "uid", "place", "studies", "weighing"):
        assert copy[field] == world[field]
    print("World, order, seal, 64-bit seed, draft and journal OK")
    page.evaluate("v=>localStorage.setItem('abyssarium.1.auto',JSON.stringify(v))", copy)
    select(raw)
    page.select_option("#backup-target", "slot1")
    page.once("dialog", lambda d: d.dismiss())
    click("backup-confirm")
    assert button("backup-cancel").is_visible()
    click("backup-cancel")
    envelope = json.loads(raw)
    select(b"{", False)
    select(b"x" * (3 * 1024**2 + 1), False)
    select(json.dumps({**envelope, "version": 999}).encode(), False)
    select(json.dumps({**envelope, "sha256": ""}).encode(), False)

    def tampered(data):
        payload = json.dumps(data)
        return json.dumps({**envelope, "payload": payload, "sha256": hashlib.sha256(payload.encode()).hexdigest()}).encode()

    data = json.loads(envelope["payload"])
    data["meta"]["journal"][0]["args"]["path"] = [["<img src=x>", 0]]
    select(tampered(data), False)
    if static:
        data = json.loads(envelope["payload"])
        state = json.loads(data["world"])
        state["entities"][world["uid"]]["name"] = '<svg onload="window.injected=true">'
        data["world"] = json.dumps(state, sort_keys=True)
        select(tampered(data), False)
    assert slot("auto") == copy and slot("slot1") == copy and slot("slot2") is None
    assert not page.evaluate("window.injected")
    assert not errors, errors
    print("Cancelled overwrite, invalid version, size, corruption and injection checks OK")
    if bad:
        page.goto(bad)
        click("open:saves")
        select(raw, False)
        assert not slot("slot1")
        print("Unrelated server key rejected")
    page.close()


def run():
    dist = Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).parent / "dist").resolve()
    static = (dist / "engine/game.json").exists()
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        key = Path(tmp) / "key"
        key.write_bytes(secrets.token_bytes(32))
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        with serve(dist, key, static) as src, serve(dist, key, static) as dst:
            if static:
                test(browser, src, dst, key.read_bytes(), True)
            else:
                with serve(dist, Path(tmp)/"other", False) as bad:
                    test(browser, src, dst, key.read_bytes(), False, bad)
        browser.close()


if __name__ == "__main__":
    run()
