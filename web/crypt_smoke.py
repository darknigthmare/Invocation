"""Restore a resident's echo, including a restart during alignment."""
from smoke import controls, run


def journey(page, uid):
    """Same actions on a local server or a static WebAssembly deployment."""
    button, click, capture, errors = controls(page)

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def fit():
        panel = page.locator('#panel .body')
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")

    def turn(i):
        row = page.locator(f'[data-ring="{i}"]')
        target = int(row.get_attribute("data-target"))
        position = int(row.get_attribute("data-position"))
        delta = (target - position + 3) % 6 - 3
        for _ in range(abs(delta)):
            click(("forward:" if delta > 0 else "reverse:") + str(i))
            position = (position + (1 if delta > 0 else -1)) % 6
            page.locator(f'[data-ring="{i}"][data-position="{position}"]').wait_for()
        assert row.locator(".ring-goal span").inner_text() == row.locator(".ring-turn span").inner_text()
        assert 'aligned' in row.get_attribute('class')

    total = save()["total"]
    click("open:estate")
    capture("plan-crypte")
    click("travel:crypt")
    page.locator('.echo-nav').wait_for()
    assert save()["place"] == 'crypt'
    capture("crypte")
    click("use")
    click("attune:" + uid)
    button("restore").wait_for()
    assert button("restore").is_disabled()
    # Aim at the reading mark of the middle 3D ring, outside the panel.
    click("close")
    view = page.viewport_size
    dial = page.locator('.echo-targets [data-act="dial:1"]')
    dial.wait_for()
    before = dial.get_attribute("title")
    page.mouse.click(view["width"] * .5, view["height"] * .17)
    page.wait_for_function("""old => document.querySelector('.echo-targets [data-act="dial:1"]')?.title !== old""", arg=before)
    click("use")
    assert page.locator('[data-ring="1"]').get_attribute("data-position") == "1"
    click("release-seal")
    click("attune:" + uid)
    turn(0)
    capture("reliquaire")
    assert button("restore").is_disabled()
    click("close")
    page.keyboard.press("F2")
    click("save:slot2")
    page.reload()
    click("open:saves")
    click("load:slot2")
    page.locator('.echo-nav').wait_for()
    click("use")
    assert page.locator(".resonator.aligned").count() == 1
    assert "Intérieur" in page.locator(".resonator.aligned").inner_text()
    desktop = page.viewport_size
    page.set_viewport_size({"width": 360, "height": 780})
    turn(1)
    fit()
    capture("mobile-crypte")
    page.set_viewport_size(desktop)
    turn(2)
    assert button("restore").is_enabled()
    capture("sceau")
    click("close")
    capture("projection")
    with page.expect_download() as download:
        click("photo")
    assert download.value.suggested_filename.startswith("Abyssarium-crypte-")
    click("use")
    click("restore")
    page.locator('#veil').wait_for(state="hidden")
    echo = save()["uid"]
    assert save()["total"] == total + 1 and echo != uid and save()["place"] == "hall"
    print("Crypt, cancellation, manual save, three rings and restoration OK")

    page.keyboard.press("KeyL")
    lineage = page.locator('[data-field="lineage"]')
    lineage.wait_for()
    assert lineage.input_value() == echo
    assert "Source de l’écho" in page.locator(".kin-up").inner_text()
    capture("lignee")
    click("kincompare:" + uid)
    assert page.locator('[data-portrait="0"]').input_value() == echo
    assert page.locator('[data-portrait="1"]').input_value() == uid
    assert "Écho à gauche" in page.locator('.comparison-foot').inner_text()
    capture("double")
    click("end-compare")
    assert lineage.input_value() == echo
    click("lineage:" + uid)
    assert lineage.input_value() == uid
    assert button("lineage:" + echo).is_visible()
    click("tab:journal")
    assert "Empreinte de " + uid[:6] in page.locator("#panel").inner_text()
    assert "undefined" not in page.locator("#panel").inner_text()
    click("close")
    click("open:contracts")
    click("claim:echo")
    page.locator('[data-act="claim:echo"]:disabled').wait_for()
    click("close")
    page.reload()
    click("load:auto")
    click("go:crypt")
    click("use")
    assert button("attune:" + uid).is_disabled()
    assert button("attune:" + echo).is_disabled()
    click("close")
    click("sanctuary")
    assert save()["place"] == "hall"
    assert not errors, errors
    print("Lineage navigation, related 3D pair, journal and single reward OK")


def crypt(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    click("new", "new")
    page.keyboard.press("Digit8")
    page.locator('.echo-nav').wait_for()
    click("use")
    click("go:ritual")
    for glyph in ("origin", "form", "stability"):
        click("glyph:" + glyph)
    resident = click("invoke", "summon")["result"]
    click("use")
    click("move:physical", "transfer")
    journey(page, resident)
    click("go:habitat")
    click("tab:build")
    click("build", "build_habitat")
    state = click("move:Cellule 3", "transfer")["state"]
    echo, = [e for e in state["entities"].values() if e["echo_of"] == resident]
    assert echo["habitat"] == "Cellule 3" and state["entities"][resident]["habitat"] == "physical"
    assert not errors, errors
    print("Both residents in separate habitats OK")


if __name__ == "__main__":
    run(crypt)
