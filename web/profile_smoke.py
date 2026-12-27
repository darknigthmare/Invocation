"""Measure the live hall using the same JSON export a player can request.

Example after npm run build
    python -B profile_smoke.py --output hall.json --frames 200
Use --software only to check the pipeline on a host without a GPU.
Viewport emulation does not constitute a test on a physical phone.
"""
import argparse
import json
import shutil
import statistics
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from server import GameServer


def measure(origin, pw, args):
    flags = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=flags)
    try:
        page = browser.new_page(viewport={"width": args.width, "height": args.height}, device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.set_default_timeout(120000)
        page.goto(origin)
        page.evaluate("""q => localStorage.setItem('abyssarium.1.settings',
          JSON.stringify({quality:q,motion:true,volume:0,performanceHUD:true}))""", args.quality)
        page.reload()
        page.locator('[data-act="new"]').click()
        page.locator("#loading").wait_for(state="hidden")
        page.locator("#meter").wait_for()
        page.wait_for_function("() => document.querySelector('#meter').textContent.includes('P99')")
        # Read the WebGL renderer's public diagnostic string in this local
        # test only. The game itself exports frame data without a device ID.
        renderer = page.locator("#viewport canvas").evaluate("""el=>{
          const gl=el.getContext('webgl2')
          const ext=gl.getExtension('WEBGL_debug_renderer_info')
          return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
        }""")
        print(args.width, args.height, renderer, flush=True)
        page.evaluate("""async n=>{
          for(let i=0;i<n;i++) await new Promise(requestAnimationFrame)
        }""", args.frames)
        page.keyboard.press("Escape")
        page.locator('#panel [data-act="open:settings"]').click()
        with page.expect_download() as downloaded:
            page.locator('[data-act="profile-export"]').click()
        report = json.loads(downloaded.value.path().read_text())
        intervals = report['intervalsMs']
        assert not errors, errors
        assert report['scene'] == 'hall' and report['frames'] == len(intervals) >= args.frames
        assert abs(statistics.median(intervals) - report['medianMs']) < .011
        assert (report['p99Ms'] is None) == (len(intervals) < 100)
        assert report['width'] == int(args.width * float(args.quality))
        assert report['height'] == int(args.height * float(args.quality))
        report['viewport'] = [args.width, args.height]
        report['renderer'] = renderer
        report['browser'] = browser.version
        report['softwareRequested'] = args.software
        print({k: v for k, v in report.items() if k != 'intervalsMs'})
        args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    finally:
        browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width", type=int, default=1920)
    parser.add_argument("--height", type=int, default=1080)
    parser.add_argument("--quality", choices=["0.55", "0.8", "1", "1.25"], default="1")
    parser.add_argument("--frames", type=int, default=200)
    parser.add_argument("--software", action="store_true")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if not 1 <= args.frames <= 600 or min(args.width, args.height) <= 0:
        parser.error("Choose positive dimensions and 1 to 600 intervals.")
    with tempfile.TemporaryDirectory() as tmp, GameServer(
        ("127.0.0.1", 0), key_file=Path(tmp) / "key"
    ) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            measure(f"http://127.0.0.1:{server.server_port}", pw, args)
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
