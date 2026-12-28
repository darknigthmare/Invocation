"""Measure the opt-in cinematic passes in an isolated WebGL2 scene."""

from pathlib import Path
import json
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent


def local(route):
    # No server or game state. Test the same ES modules the game imports.
    path = route.request.url.split("https://lab.invalid/", 1)[-1]
    if not path:
        return route.fulfill(
            content_type="text/html",
            body="""<!doctype html>
        <meta charset="utf-8"><script type="importmap">
        {"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}
        </script>""",
        )
    if ".." in path or not path.startswith(("node_modules/three/build/", "node_modules/three/examples/jsm/", "src/", "optics-lab.mjs")):
        return route.abort()
    return route.fulfill(path=ROOT / path, content_type="text/javascript")


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=[
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--disable-gpu-compositing",
            ],
        )
        page = browser.new_page()
        page.route("**/*", local)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto("https://lab.invalid/")
        try:
            result = page.evaluate("async()=> (await import('/optics-lab.mjs')).measure()")
        finally:
            browser.close()
            assert not errors, errors
    print(json.dumps(result, ensure_ascii=False))
    for grid in result["grids"]:
        assert grid["cells"] > 1000 and grid["warm"] > grid["rest"]
        assert grid["stable"] and grid["bytes"] == grid["cells"] * 4
    assert result["shutter"] > 5 and not result["frozenShutter"]
    light = result["lights"]
    assert light["bounced"]["r"] > light["bounced"]["b"] * 5 + 2
    assert light["reflected"]["r"] > light["reflected"]["b"] * 5 + 12
    assert light["both"]["peak"] > 100
    for negative in ("matte", "empty", "low"):
        assert light[negative]["peak"] == 0 and light[negative]["r"] == 0
    assert result["webgl"] == 0 and result["projectionRestored"]
    assert result["temporalError"] < result["singleError"] * 0.8
    assert result["moving"] < result["movingSingle"] * 0.8
    assert result["revealed"] <= 2 and result["photo"] == 0 and result["cut"] <= 2


if __name__ == "__main__":
    run()
