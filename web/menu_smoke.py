"""Compare the main menu of two HTTP builds at their native pixel sizes.

Pass the previous web/dist and a new output directory. Set --current if
the current HTTP build is elsewhere. The version footer is outside #menu.
"""
import argparse
import hashlib
import shutil
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from server import GameServer


def capture(browser, dist, folder, key):
    with GameServer(("127.0.0.1", 0), dist=dist, key_file=key) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for width, height in ((1280, 720), (390, 844)):
                # Start in the requested viewport. Resizing can change tile
                # boundaries and rounding when gradients are composited.
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
                try:
                    page.add_init_script("""localStorage.setItem('abyssarium.1.settings',
                        JSON.stringify({quality:'1',motion:false,cinema:true,volume:0}))""")
                    page.goto(f"http://127.0.0.1:{server.server_port}/")
                    page.locator("#menu button").first.wait_for()
                    page.evaluate("document.fonts.ready")
                    page.evaluate("""async () => {
                        const background = new Image()
                        background.src = '/abyssarium.webp'
                        await background.decode()
                        for (let i=0; i<3; i++) await new Promise(requestAnimationFrame)
                    }""")
                    page.locator("#menu").screenshot(path=folder / f"menu-{width}.png", animations="disabled")
                finally:
                    page.close()
        finally:
            server.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--current", type=Path, default=Path(__file__).parent / "dist")
    args = parser.parse_args()
    for dist in (args.reference, args.current):
        if not (dist / "index.html").is_file():
            parser.error(f"Missing index.html in {dist}")
    args.output.mkdir(parents=True, exist_ok=False)
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=[
                "--disable-gpu", "--force-color-profile=srgb", "--disable-checker-imaging",
                "--run-all-compositor-stages-before-draw", "--disable-partial-raster",
                "--disable-threaded-animation", "--disable-threaded-scrolling", "--disable-skia-runtime-opts",
            ],
        )
        print("Chromium", browser.version)
        try:
            for name, dist in (("reference", args.reference), ("current", args.current)):
                folder = args.output / name
                folder.mkdir()
                capture(browser, dist.resolve(), folder, Path(tmp) / "key")
        finally:
            browser.close()
    different = []
    for width in (1280, 390):
        file = f"menu-{width}.png"
        previous, current = [(args.output / name / file).read_bytes() for name in ("reference", "current")]
        print(file, hashlib.sha256(previous).hexdigest(), hashlib.sha256(current).hexdigest())
        if previous != current:
            different.append(file)
    if different:
        raise SystemExit("PNG comparison failed for " + ", ".join(different))


if __name__ == "__main__":
    main()
