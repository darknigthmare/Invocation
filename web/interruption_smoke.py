"""QA-009. Close Chromium at both boundaries of each native autosave write.

Run with python -B web/interruption_smoke.py after npm ci in web. The game
client talks to GameServer without the 3D scene. Add --standalone after
npm run build:static for the bundled WebAssembly engine. Each case uses
a disposable profile. A full localStorage quota is not a full physical disk.
"""
import argparse
import shutil
import subprocess
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from server import GameServer

WEB = Path(__file__).resolve().parent
SEED = "18446744073709551615"


def client(root, standalone):
    # Bundle only the actual client entry, with the selected edition's Vite constant.
    # No test copy of the slot rotation logic, no files in dist or the repo.
    root.mkdir()
    if standalone:
        dist = WEB / "dist"
        shutil.copytree(dist / "engine", root / "engine")
        worker, = (dist / "assets").glob("runtime.worker-*.js")
        shutil.copyfile(worker, root / "runtime.worker.js")
    (root / "index.html").write_text('<meta charset="utf-8"><link rel="icon" href="data:,">', "utf-8")
    subprocess.run([
        "node", "--input-type=module", "-e", """
        import {build} from 'esbuild'
        await build({
          entryPoints: ['src/game.js'], bundle: true, format: 'esm', outfile: process.argv[1],
          define: {'import.meta.env.MODE': JSON.stringify(process.argv[2])}
        })
        """, str(root / "client.js"), "standalone" if standalone else "production",
    ], cwd=WEB, check=True)


def open_tab(context, origin):
    page = context.new_page()
    page.goto(origin)
    page.evaluate("""async () => {
        const {game, read} = await import('/client.js')
        await game.init()
        window.game = game
        window.slots = () => ({auto: read('auto'), previous: read('previous')})
    }""")
    return page


def interrupt(page, slot, phase):
    # A debugger stop is synchronous. Timers, storage events and arbitrary
    # sleeps cannot reliably cut between the two calls in game.record().
    debug = page.context.new_cdp_session(page)
    debug.send("Debugger.enable")
    paused = []
    debug.on("Debugger.paused", lambda event: paused.append(event))
    page.evaluate("""([slot, phase]) => {
        const write = Storage.prototype.setItem
        Storage.prototype.setItem = function stopWrite(key, value) {
            if (this !== localStorage || key !== 'abyssarium.1.' + slot)
                return write.call(this, key, value)
            if (phase === 'before') debugger
            write.call(this, key, value)
            if (phase === 'after') debugger
        }
        void game.act('summon', {archetype: 'INF-3', seed: '43', ingredients: {'MIN-001': 1}})
    }""", [slot, phase])
    deadline = time.monotonic() + 90
    while not paused and time.monotonic() < deadline:
        page.wait_for_timeout(20)  # Pump protocol events, never resume the renderer.
    assert paused and paused[0]["callFrames"][0]["functionName"] == "stopWrite", (slot, phase)
    # Both transports have applied the new state but storage is stopped at
    # precisely this write. Inspect the in-memory candidate without resuming.
    candidate = debug.send("Debugger.evaluateOnCallFrame", {
        "callFrameId": paused[0]["callFrames"][0]["callFrameId"],
        "expression": "({state: game.state, save: game.save, result: game.uid})",
        "returnByValue": True,
    })["result"]["value"]
    page.close()
    assert page.is_closed()
    return candidate


def check(context, origin, slot, phase):
    page = open_tab(context, origin)
    baseline = page.evaluate("""async seed => {
        await game.act('new')
        const uid = await game.act('summon', {archetype: 'INF-3', seed, ingredients: {'MIN-001': 1}})
        await game.act('transfer', {uid, habitat: 'physical'})
        await game.act('rename', {uid, name: 'Éclat d’Opale'})
        for (const [device, threshold] of [['feeder', 50], ['cleaner', 20], ['backup', 1]]) {
            await game.act('install', {habitat: 'physical', device})
            await game.act('set_threshold', {habitat: 'physical', device, threshold})
        }
        await game.act('tick', {count: 2})
        return {uid, state: game.state, ...slots()}
    }""", SEED)
    assert baseline["auto"]["save"] != baseline["previous"]["save"]
    candidate = interrupt(page, slot, phase)
    original, new = baseline["uid"], candidate["result"]
    assert original != new and set(candidate["state"]["entities"]) == {original, new}
    assert candidate["state"]["inventory"]["MIN-001"] == baseline["state"]["inventory"]["MIN-001"] - 1

    # Inspect untouched storage before load(), which itself saves the loaded game.
    page = open_tab(context, origin)
    disk = page.evaluate("slots()")
    rotated = (slot, phase) != ("previous", "before")
    committed = (slot, phase) == ("auto", "after")
    assert disk["previous"] == baseline["auto" if rotated else "previous"], (slot, phase)
    if committed:
        assert disk["auto"]["save"] == candidate["save"]
    else:
        assert disk["auto"] == baseline["auto"]
    loaded = page.evaluate("""async () => {
        await game.act('load', {}, 'auto')
        return {state: game.state, uid: game.uid, journal: game.journal.map(row => row.uid)}
    }""")
    expected = candidate if committed else baseline
    assert loaded["state"] == expected["state"]
    assert loaded["uid"] == (new if committed else original)
    assert loaded["journal"] == ([new, original] if committed else [original])
    resident = loaded["state"]["entities"][original]
    assert resident["name"] == "Éclat d’Opale"
    assert resident["genome"] == baseline["state"]["entities"][original]["genome"]
    assert disk["auto"]["journal"][-1]["args"]["seed"] == SEED
    assert {key: unit["threshold"] for key, unit in loaded["state"]["devices"]["physical"].items()} == {
        "feeder": 50, "cleaner": 20, "backup": 1,
    }
    page.close()
    print(f"{slot} / {phase} OK, {len(loaded['journal'])} resident(s)")


def check_quota(pw, origin, folder):
    """Fill the actual browser quota in a new profile, retry, then restart Chromium."""
    def launch():
        return pw.chromium.launch_persistent_context(folder, executable_path=shutil.which("chromium"))

    with launch() as context:
        page = open_tab(context, origin)
        # Observe delivery in an independent document. Quota recovery tests a
        # clean browser restart after the browser has propagated the retry.
        # The four abrupt-close cases above intentionally have no such wait.
        observer = context.new_page()
        observer.goto(origin)
        observer.evaluate("""() => {
            window.committed = null
            window.addEventListener('storage', event => {
                if (event.key === 'abyssarium.1.auto' && event.newValue)
                    window.committed = JSON.parse(event.newValue).uid
            })
        }""")
        checks = page.evaluate("""async () => {
            await game.act('new')
            const saved = slots().auto
            // Write at most one chunk of each size. Replacing a single
            // five-megabyte string repeatedly would flood the storage queue.
            const chunks = []
            for(let n = 2 ** 22; n >= 1; n /= 2) {
                try {
                    localStorage.setItem('filler.' + n, 'x'.repeat(n))
                    chunks.push('filler.' + n)
                } catch(error) {
                    if(error.name !== 'QuotaExceededError') throw error
                }
            }
            const uid = await game.act('summon', {archetype: 'INF-3', seed: '43', ingredients: {'MIN-001': 1}})
            const refused = game.unsaved && slots().auto.save === saved.save
            for(const key of chunks) localStorage.removeItem(key)
            const restored = game.record('auto') && !game.unsaved && slots().previous.save === saved.save
                && slots().auto.uid === uid
            return {refused, restored, uid, state: game.state}
        }""")
        assert checks["refused"] and checks["restored"]
        observer.wait_for_function("uid => window.committed === uid", arg=checks["uid"], timeout=60000)
        page.close()
        observer.close()
    with launch() as context:
        page = open_tab(context, origin)
        resumed = page.evaluate("""async () => {
            await game.act('load', {}, 'auto')
            return {state: game.state, uid: game.uid, count: game.journal.length}
        }""")
        assert resumed == {"state": checks["state"], "uid": checks["uid"], "count": 1}
    print("Browser quota, retry and full browser restart OK")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--standalone", action="store_true")
    standalone = parser.parse_args().standalone
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "client"
        client(root, standalone)
        address = ("127.0.0.1", 0)
        if standalone:
            server = ThreadingHTTPServer(address, partial(SimpleHTTPRequestHandler, directory=root))
        else:
            server = GameServer(address, dist=root, key_file=Path(tmp) / "key")
        with server:
            origin = f"http://127.0.0.1:{server.server_port}"
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as pw:
                    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
                    for slot in ("previous", "auto"):
                        for phase in ("before", "after"):
                            with browser.new_context() as context:
                                check(context, origin, slot, phase)
                    browser.close()
                    check_quota(pw, origin, Path(tmp) / "quota-profile")
            finally:
                server.shutdown()


if __name__ == "__main__":
    main()
