"""Browser acceptance check. Build dist first. Requires Playwright and Chromium."""
import os
import shutil
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from server import GameServer


def controls(page):
    page.set_default_timeout(45000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def button(action):
        return page.locator(f'[data-act="{action}"]:visible').first

    def click(action, operation=None):
        if not operation:
            button(action).click()
            return
        with page.expect_response(
            lambda r: r.url.endswith("/api/action") and r.request.post_data_json["action"] == operation
        ) as event:
            button(action).click()
        response = event.value.json()
        assert "error" not in response, response
        page.wait_for_function(
            "s => JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save === s",
            arg=response["save"],
        )
        return response

    def capture(name):
        if "SCREENSHOTS" in os.environ:
            page.wait_for_timeout(650)
            page.screenshot(path=Path(os.environ["SCREENSHOTS"]) / (name + ".jpg"),
                            animations="disabled", quality=94)

    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    return button, click, capture, errors


def check(page):
    button, click, capture, errors = controls(page)
    page.wait_for_selector("#menu")
    page.evaluate("document.fonts.ready")
    capture("menu")
    click("new", "new")
    page.wait_for_selector("#viewport canvas:visible")
    assert page.evaluate("!!document.querySelector('canvas').getContext('webgl2')")
    capture("sanctuaire")
    click("go:market")
    click("tab:bag")
    click("trade:MIN-002")
    click("hold")
    assert "Cristal" in page.locator(".carried").inner_text()
    click("rotate")
    capture("fiole")
    click("use")
    page.wait_for_timeout(1800)
    click("go:ritual")
    click("trace")
    capture("trace")
    centers = []
    for rune in ["origin", "form", "stability"]:
        b = page.locator(f'[data-rune="{rune}"]').bounding_box()
        centers.append((b["x"] + b["width"]/2, b["y"] + b["height"]/2))
    page.mouse.move(*centers[0])
    page.mouse.down()
    for pt in centers[1:]:
        page.mouse.move(*pt, steps=7)
    page.mouse.up()
    assert page.locator(".stroke polyline").get_attribute("points")
    capture("rituel")
    reply = click("invoke", "summon")
    uid = reply["result"]
    state = reply["state"]
    assert state["inventory"]["MIN-002"] == 2 and state["inventory"]["MIN-001"] == 4
    assert state["entities"][uid]["genome"]["family"] == "INF-3"
    page.wait_for_timeout(2700)
    capture("manifestation")
    click("use")
    capture("transfert")
    click("move:physical", "transfer")
    capture("habitat")
    click("go:habitat")
    cared = click("care", "care")["state"]["entities"][uid]
    assert cared["trust"] > state["entities"][uid]["trust"]
    fed = click("feed", "feed")["state"]["entities"][uid]
    assert fed["meals"] == 1 and fed["satiety"] > cared["satiety"]
    assert "Se nourrit" in page.locator("#panel").text_content()
    played = click("play", "play")["state"]["entities"][uid]
    assert played["stimulation"] > fed["stimulation"] and played["energy"] < fed["energy"]
    assert "Joue" in page.locator("#panel").text_content()
    rested = click("rest", "rest")["state"]["entities"][uid]
    assert rested["energy"] > played["energy"]
    assert "Dort" in page.locator("#panel").text_content()

    click("tab:profile")
    assert "Repos · Jeu · Repas · Soin reçu" in page.locator("#panel").text_content()
    nickname = "Éclat d’Opale"
    page.locator("#nickname").fill(nickname)
    renamed = click("rename", "rename")["state"]
    assert renamed["entities"][uid]["name"] == nickname
    assert nickname in page.locator('[data-field="uid"] option:checked').text_content()
    note = "Aime les cristaux & les jeux.\nConfiance < 100 %."
    page.locator("#field-note").fill(note)
    assert click("annotate", "annotate")["state"]["entities"][uid]["note"] == note
    capture("identite")
    click("tab:habitat")
    advanced = click("tick:10", "tick")["state"]["entities"][uid]
    assert advanced["behavior"] == "friendly"
    assert "Se rapproche" in page.locator("#panel").text_content()
    reward = click("harvest", "harvest")
    assert reward["result"][0] == "POU-004" and reward["result"][1] >= 1
    click("inspect")
    click("zoom:in")
    page.mouse.move(500, 300)
    page.mouse.down()
    page.mouse.move(605, 280, steps=4)
    page.mouse.up()
    capture("observation")
    with page.expect_download() as download:
        click("photo")
    assert download.value.suggested_filename.startswith("Abyssarium-INF-3-")
    assert download.value.path().read_bytes().startswith(b"\x89PNG")
    click("leave")
    click("studies")
    assert "Alchimiste" in page.locator("#panel").inner_text()
    click("close")
    click("open:contracts")
    assert button("claim:feeding").is_enabled()
    assert button("claim:raising").is_disabled()
    paid = click("claim:feeding", "claim")
    assert paid["result"] == 25
    assert paid["state"]["credits"] == reward["state"]["credits"] + paid["result"]
    assert button("claim:feeding").is_disabled()
    capture("contrats")
    click("close")
    click("open:pause")
    click("open:saves")
    click("save:slot1")
    page.reload()
    click("open:saves")
    restored = click("load:slot1", "load")["state"]
    assert restored["entities"][uid]["habitat"] == "physical"
    assert restored["entities"][uid]["genome"] == state["entities"][uid]["genome"]
    assert restored["entities"][uid]["name"] == nickname
    assert restored["entities"][uid]["memory"] == rested["memory"]
    assert restored["credits"] == paid["state"]["credits"]
    click("open:contracts")
    assert button("claim:feeding").is_disabled()
    assert "Reçue" in button("claim:feeding").text_content()
    click("close")
    click("go:habitat")
    click("tab:profile")
    assert page.locator("#nickname").input_value() == nickname
    assert page.locator("#field-note").input_value() == note
    click("close")
    click("go:grimoire")
    click("tab:journal")
    assert state["entities"][uid]["genome"]["seed"] in page.locator("#panel").inner_text()
    assert page.locator(".stroke polyline").get_attribute("points")
    capture("journal")
    click("close")
    page.set_viewport_size({"width": 390, "height": 844})
    click("go:ritual")
    assert page.locator("#panel").evaluate("e => e.scrollWidth <= e.clientWidth")
    capture("mobile-rituel")
    click("close")
    capture("mobile-jeu")
    click("open:pause")
    click("home")
    capture("mobile-menu")
    assert button("load:auto").is_visible()
    assert not errors, errors
    print("WebGL 2, offering, tracing, ritual, transfer, care, identity, claims, harvest, save and load OK")


def run(scenario, width=1120, height=720, scale=1, *, bundled=False, software_ui=False):
    with tempfile.TemporaryDirectory() as tmp, GameServer(
        ("127.0.0.1", 0), key_file=Path(tmp) / "key"
    ) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(
            executable_path=None if bundled else shutil.which("chromium"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                 + (["--disable-gpu-compositing"] if software_ui else []),
        )
        try:
            page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=scale)
            page.goto(f"http://127.0.0.1:{server.server_port}")
            scenario(page)
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    run(check)
