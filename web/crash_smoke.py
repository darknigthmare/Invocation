"""Stop only a disposable Chromium test browser during a save, then transfer.

Run after npm run build:static. Uses Linux /proc to verify the exact process
owned by the test. The browser exit is abrupt. The host OS remains powered.
The second browser uses a separate storage directory, origin and profile key.
"""
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parent


def harness(root):
    root.mkdir()
    shutil.copytree(WEB / "dist/engine", root / "engine")
    worker, = (WEB / "dist/assets").glob("runtime.worker-*.js")
    shutil.copyfile(worker, root / "runtime.worker.js")
    (root / "index.html").write_text(
        '<meta charset="utf-8"><link rel="icon" href="data:,"><div id="panel"><div class="body"></div></div>',
        "utf-8")
    subprocess.run(["node", "--input-type=module", "-e", """
        import {build} from 'esbuild'
        await build({
          stdin:{contents:`export {game, read} from './src/game.js'
            export {backupTools,backupAction} from './src/backup.js'
            export {checkpoints} from './src/checkpoints.js'`,resolveDir:process.cwd()},
          bundle:true,format:'esm',outfile:process.argv[1],
          define:{'import.meta.env.MODE':'"standalone"'}
        })
    """, str(root / "client.js")], cwd=WEB, check=True)


class Static(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        if self.command != "GET":
            super().log_message(fmt, *args)


def origin(server):
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}"


def browser(pw, folder, url):
    context = pw.chromium.launch_persistent_context(
        folder, executable_path=shutil.which("chromium"), accept_downloads=True)
    page = context.pages[0]
    page.goto(url)
    page.set_default_timeout(90000)
    page.evaluate("""async () => {
        const {game,read,backupTools,backupAction,checkpoints}=await import('/client.js')
        await game.init()
        Object.assign(window,{game,read,checkpoints})
        const draw=()=>document.querySelector('.body').innerHTML=backupTools()
        window.openTools=draw
        document.addEventListener('click',event=>{
          const el=event.target.closest('button[data-act]')
          if(!el)return
          const [key,id]=el.dataset.act.split(':')
          void backupAction(key,id,draw,()=>{})
        })
        draw()
    }""")
    return page


def stop_at(page, phase, folder):
    """Stop synchronously at the requested store boundary before process termination."""
    cdp = page.context.new_cdp_session(page)
    cdp.send("Debugger.enable")
    paused = []
    cdp.on("Debugger.paused", lambda event: paused.append(event))
    bcdp = page.context.browser.new_browser_cdp_session()
    pid, = [p["id"] for p in bcdp.send("SystemInfo.getProcessInfo")["processInfo"] if p["type"] == "browser"]
    cmd = Path(f"/proc/{pid}/cmdline").read_bytes().split(b"\0")
    # Never signal a running user browser, even when the process API changes.
    if f"--user-data-dir={folder}".encode() not in cmd or not folder.name.startswith("abyss-test-"):
        raise RuntimeError("Not the disposable test profile")
    page.evaluate("""phase=>{
        const set=Storage.prototype.setItem
        Storage.prototype.setItem=function writeSlot(key,value){
          if(key==='abyssarium.1.auto'&&phase==='before-auto')debugger
          const result=set.call(this,key,value)
          if(key==='abyssarium.1.auto'&&phase==='after-auto')debugger
          return result
        }
        const put=IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put=function checkpoint(slot,key){
          const request=put.call(this,slot,key)
          if(key==='latest'&&phase==='pending-db')debugger
          return request
        }
        const room=game.state.patrolQueue[0]
        void game.act('wing_duet',{room,deadline:game.state.breaches[room].deadline})
          .then(()=>{if(phase==='committed')debugger})
    }""", phase)
    deadline = time.monotonic()+90
    while not paused and time.monotonic() < deadline:
        page.wait_for_timeout(20)
    assert paused, phase
    candidate = cdp.send("Debugger.evaluateOnCallFrame", {
        "callFrameId": paused[0]["callFrames"][0]["callFrameId"],
        "expression": "game.state", "returnByValue": True,
    })["result"]["value"]
    with page.context.expect_event("close", timeout=12000):
        os.kill(pid, signal.SIGKILL)
    assert page.is_closed()
    return candidate


def verify(pw, root, src, dest, phase):
    source = root / ("abyss-test-"+phase)
    page = browser(pw, source, src)
    baseline = page.evaluate("""async ()=>{
        await game.act('new',{scenario:'watch'})
        await game.act('wing_patrol',{enabled:true})
        await game.act('wing_orders',{priority:'forecast',support:true})
        if(!game.checkpointReady)throw Error('Missing checkpoint')
        return game.state
    }""")
    page.context.close()  # Flush the initial browser key to the disposable profile.
    page = browser(pw, source, src)
    page.evaluate("game.act('load',{},'auto')")
    candidate = stop_at(page, phase, source)
    assert candidate["inventory"]["MIN-002"] == baseline["inventory"]["MIN-002"]-1
    assert candidate["cycles"] == baseline["cycles"]+1
    page = browser(pw, source, src)
    # Check the durable pair independently from the localStorage writes.
    last = page.evaluate("(async()=>{const {latest}=await checkpoints();return latest.cycles})()")
    if phase == "committed":
        assert last == candidate["cycles"]
    else:
        assert last == baseline["cycles"]
    # Also demonstrate disaster recovery with an unreadable primary.
    if phase == "committed":
        page.evaluate("localStorage.setItem('abyssarium.1.auto','{broken')")
    raw = page.evaluate("localStorage.getItem('abyssarium.1.auto')")
    page.locator('[data-act="backup-check"]').click()
    row = page.locator(".recovery-row").first
    row.wait_for()
    expected = candidate if "Cycle 1" in row.inner_text() else baseline
    assert expected["cycles"] >= last
    if phase == "before-auto":
        assert expected == baseline
    if phase == "committed":
        assert expected == candidate and "Secours" in row.inner_text()
    with page.expect_download() as save:
        page.locator('[data-act="backup-extract:0"]').click()
    path = root / (phase+".json")
    save.value.save_as(path)
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == raw
    assert json.loads(path.read_text(encoding="utf-8"))["format"] == "Abyssarium"
    page.context.close()
    other = browser(pw, root / ("destination-"+phase), dest)
    assert other.evaluate("read('auto')") is None
    with other.expect_file_chooser() as picker:
        other.locator('[data-act="backup-import"]').click()
    picker.value.set_files(path)
    other.locator('[data-act="backup-confirm"]').click()
    other.wait_for_function("read('slot1') !== null")
    resumed = other.evaluate("async()=>{await game.act('load',{},'slot1');return game.state}")
    assert resumed == expected, [k for k in expected if resumed[k] != expected[k]]
    other.context.close()
    print(phase, "durable", last, "transferred", expected["cycles"], expected["clock"],
          "crystals", expected["inventory"]["MIN-002"], "full world identical")


def main():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        root = Path(tmp)
        harness(root / "www")
        address = ("127.0.0.1", 0)
        handler = partial(Static, directory=root / "www")
        with ThreadingHTTPServer(address, handler) as a, ThreadingHTTPServer(address, handler) as b:
            try:
                src, dest = origin(a), origin(b)
                for phase in ("before-auto", "after-auto", "pending-db", "committed"):
                    verify(pw, root, src, dest, phase)
            finally:
                a.shutdown()
                b.shutdown()


if __name__ == "__main__":
    main()
