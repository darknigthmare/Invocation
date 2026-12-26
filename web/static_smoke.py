"""Acceptance test for npm run build:static. Only dist/ is served to Chromium."""
import json
import shutil
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from crypt_smoke import journey


class StaticFiles(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Match the deployment's MIME enforcement for JS workers and Wasm.
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        if self.command not in ("GET", "HEAD"):
            super().log_message(fmt, *args)


def play(page):
    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()

    def snapshot(slot="auto"):
        return page.evaluate("k => JSON.parse(localStorage.getItem('abyssarium.1.' + k))", slot)

    def check_canvas():
        canvas = page.locator("#viewport canvas")
        canvas.wait_for(state="visible")
        assert canvas.evaluate("c => !c.getContext('webgl2').isContextLost()")

    def check_resident():
        click("go:habitat")
        assert page.locator('[data-field="uid"]').input_value() == uid
        assert "Enclos physique" in page.locator("#panel").inner_text()
        assert page.locator('[data-act="care"]').is_enabled()

    version = json.loads(Path(__file__).with_name("package.json").read_text("utf-8"))["version"]
    assert page.locator("#utilities span").inner_text() == "v" + version

    # Pre-game access to the bestiary must work without creating a save.
    click("open:grimoire")
    page.locator('[data-act="target:INF-3"], #toast:visible').first.wait_for()
    assert page.locator('[data-act="target:INF-3"]').is_visible(), "Missing default archetype"
    assert page.locator('[data-act^="target:"]').count() >= 358
    assert snapshot() is None
    click("close")
    click("new")
    check_canvas()
    initial = snapshot()
    assert initial["save"] and initial["total"] == 0
    click("go:ritual")
    assert page.locator('[data-field="archetype"]').input_value() == "INF-3"
    seed = "12345678901234567890"
    page.locator('[data-key="seed"]').fill(seed)
    for glyph in ("origin", "form", "stability"):
        click("glyph:" + glyph)
    click("invoke")
    page.wait_for_function("() => JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.uid")
    summoned = snapshot()
    uid = summoned["uid"]
    assert summoned["total"] == 1 and summoned["save"] != initial["save"]
    assert summoned["journal"][0]["args"]["seed"] == seed
    click("use")
    click("move:physical")
    page.locator("#veil").wait_for(state="hidden")
    transferred = snapshot()
    assert transferred["uid"] == uid and transferred["save"] != summoned["save"]
    check_resident()
    click("close")
    click("open:pause")
    click("open:saves")
    click("save:slot1")
    manual = snapshot("slot1")
    assert manual["uid"] == uid and manual["save"] == snapshot()["save"]
    print("Local catalog, WebGL 2, ritual, transfer and manual save OK")

    # Recover in a new worker, then check that a subsequent action still
    # updates the world and leaves the manual copy alone.
    page.reload()
    click("load:auto")
    check_canvas()
    check_resident()
    click("care")
    page.wait_for_function(
        "() => JSON.parse(localStorage.getItem('abyssarium.1.auto')).studies.includes('care')"
    )
    assert snapshot()["save"] != manual["save"]
    assert snapshot("slot1") == manual
    click("tab:profile")
    assert "Soin reçu" in page.locator("#panel").inner_text()
    page.reload()
    click("open:saves")
    click("load:slot1")
    check_canvas()
    check_resident()
    click("tab:profile")
    assert "Soin reçu" not in page.locator("#panel").inner_text()
    click("close")
    click("go:grimoire")
    click("tab:journal")
    assert "Graine " + seed in page.locator("#panel").inner_text()
    click("close")
    print("Autosave, care and manual rollback OK")

    # Let the worker advance to the next hatch through the nursery's
    # own clock. The resulting specimen must survive a fresh worker too.
    click("go:alchemy")
    click("tab:nursery")
    click("incubate")
    page.locator('#panel [data-act^="tick:"]:visible').click()
    click("hatch")
    page.wait_for_function("() => JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.total === 2")
    hatched = snapshot()
    assert hatched["uid"] and hatched["uid"] != uid
    assert snapshot("slot1") == manual
    page.reload()
    click("load:auto")
    check_canvas()
    assert snapshot()["uid"] == hatched["uid"]
    click("go:grimoire")
    click("tab:journal")
    assert "Éclosion" in page.locator("#panel").inner_text()
    assert page.locator('[data-act="compare"]:visible').is_enabled()
    click("close")
    journey(page, uid)


def check(browser, origin):
    context = browser.new_context(viewport={"width": 1060, "height": 720})
    context.set_default_timeout(60000)
    errors = []

    # Intercept the whole context before navigation, including worker fetches.
    def restrict(route):
        request = route.request
        url = urlsplit(request.url)
        if url.scheme in ("blob", "data"):
            return route.continue_()
        if (
            not request.url.startswith(origin + "/")
            or request.method not in ("GET", "HEAD")
            or url.path == "/api"
            or url.path.startswith("/api/")
        ):
            errors.append(f"Unexpected request: {request.method} {request.url}")
            return route.abort()
        route.continue_()

    def console(message):
        if message.type == "error" or "WebGL: INVALID_" in message.text:
            errors.append(message.text)

    context.route("**/*", restrict)
    context.on("console", console)
    context.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    page = context.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("websocket", lambda socket: errors.append(f"WebSocket {socket.url}"))
    page.add_init_script("""
        localStorage.setItem('abyssarium.1.settings', JSON.stringify({quality:'0.55',motion:false}))
        window.addEventListener('webglcontextlost', () => console.error('WebGL context lost'), true)
    """)
    try:
        page.goto(origin + "/")
        play(page)
        assert page.workers, "No local simulation worker"
    except Exception:
        print("Browser diagnostics:", errors, page.locator("#toast").all_text_contents())
        raise
    finally:
        context.close()
    assert not errors, errors
    print("Static WebGL 2, local catalog, ritual, transfer, manual reload, hatching and autosave OK")


if __name__ == "__main__":
    dist = Path(__file__).parent / "dist"
    assert (dist / "index.html").is_file(), "Run npm run build:static first"
    handler = partial(StaticFiles, directory=dist)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        try:
            check(browser, f"http://127.0.0.1:{server.server_port}")
        finally:
            browser.close()
            server.shutdown()
