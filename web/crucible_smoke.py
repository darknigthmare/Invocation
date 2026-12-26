"""Creuset astral. Run after npm run build, with Playwright and Chromium."""
from smoke import controls, run


def check(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()

    def draft():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).astral")

    def onscreen():
        assert page.locator(".crucible button").evaluate_all("""buttons => buttons.every(button => {
            const b = button.getBoundingClientRect()
            return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight
        })""")

    def draw(*indices):
        for n, index in enumerate(indices):
            box = page.locator(".a-node circle:first-child").nth(index).bounding_box()
            page.mouse.move(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
            if n == 0:
                page.mouse.down()
        page.mouse.up()

    click("open:estate")
    initial = click("travel:crucible", "new")["state"]
    button("astral-target").wait_for()
    assert button("astral-trace").is_disabled()
    onscreen()
    page.mouse.move(560, 240)
    page.mouse.down()
    page.mouse.move(560, 415)
    page.wait_for_function("parseInt(document.querySelector('.a-gauge output').innerText) > 5")
    page.mouse.up()
    dose = draft()["dose"]
    assert 5 < dose < 100
    page.wait_for_timeout(350)
    assert draft()["dose"] == dose
    click("astral-target")
    click("astral-step:1")
    assert draft()["dose"] == 61
    click("astral-step:-1")
    click("astral-trace")
    draw(1, 2)
    assert button("astral-cast").is_disabled()
    click("astral-clear")
    draw(0, 1, 2)
    partial = draft()
    assert partial["dose"] == 60 and len(partial["path"]) > 3
    assert page.locator(".a-node.lit").count() == 3
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    restored = click("load:slot1", "load")["state"]
    button("astral-clear").wait_for()
    assert restored["inventory"] == initial["inventory"] and partial == draft()
    onscreen()
    draw(2, 3, 4)
    assert button("astral-cast").is_enabled()
    capture("couronne-mobile")
    result = click("astral-cast", "distill")
    uid, state = result["result"], result["state"]
    dragon = state["entities"][uid]
    assert dragon["genome"]["seed"] == "17391622491408317143"
    assert state["vials"]["LIQ-001"] == 40 and dragon["anatomy"]["wings"] == 4
    assert state["inventory"]["MIN-002"] == initial["inventory"]["MIN-002"] - 1
    button("astral-build").wait_for()
    onscreen()
    capture("dragon-mobile")
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.suggested_filename.startswith("Abyssarium-Creuset-")
    assert shot.value.path().read_bytes().startswith(b"\x89PNG")
    assert click("claim:dragon", "claim")["result"] == 65
    click("astral-build", "build_habitat")
    home = click("astral-house", "transfer")["state"]
    assert home["entities"][uid]["habitat"] == "Volière"
    button("portrait").wait_for()
    page.keyboard.press("y")
    button("remake:" + uid).wait_for()
    assert not button("claim:dragon").count()
    click("remake:" + uid)
    assert draft()["path"] == dragon["astral"]["path"]
    click("astral-pour")
    onscreen()
    capture("fiole-mobile")
    click("astral-rest")
    assert draft()["dose"] == 40
    click("astral-trace")
    click("astral-guide:reverse")
    seed = page.locator(".a-seed input")
    seed.fill("18446744073709551616")
    assert button("astral-cast").is_disabled()
    seed.fill("18446744073709551615")
    assert button("astral-cast").is_enabled()
    second = click("astral-cast", "distill")
    unit = second["state"]["entities"][second["result"]]
    assert unit["astral"]["seed"] == "18446744073709551615"
    assert unit["astral"]["direction"] == "reverse" and unit["anatomy"]["tail"] == "feathered"
    assert second["state"]["inventory"]["LIQ-001"] == state["inventory"]["LIQ-001"]
    assert second["state"]["vials"]["LIQ-001"] == 0
    page.keyboard.press("F2")
    with page.expect_download() as export:
        click("backup-export")
    assert b'"astral"' in export.value.path().read_bytes().replace(b'\\', b'')
    click("close")
    click("astral-notes")
    click("dragon-compare")
    click("traits")
    assert "Précision" in page.locator(".comparison").inner_text()
    page.set_viewport_size({"width": 1120, "height": 720})
    capture("dragon-comparaison")
    click("end-compare")
    assert "2 / 4" in page.locator("#panel").inner_text()
    click("tab:journal")
    assert page.get_by_role("img", name="Couronne du dragon").count() == 2
    click("remake:" + uid)
    assert draft()["seed"] == "42" and draft()["dose"] == 60
    assert not errors, errors
    print("Pour, interrupted crown, mobile restore, photo, contract, transfer, remainder and export OK")


if __name__ == "__main__":
    run(check)
