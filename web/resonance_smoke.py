"""Probe the same occupied pane, break it, reload and rebuild its three bands."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings', JSON.stringify({
        quality:'0.55',motion:true,cinema:false,manualClock:true,volume:62,captions:true,spatialAudio:true
    }))""")
    page.reload()
    click("open:brief")
    page.locator(".relief summary").click()
    page.select_option("#relief-count", "2")
    click("relief", "new")
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("ward:1")
    reading = page.locator(".ward-reading")
    bands = page.locator(".ward-glass .whole")

    def snapshot():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).save")

    initial = snapshot()
    assert bands.count() == 3
    click("ward-call")
    assert "derrière" in reading.inner_text()
    capture("oreille-verre")
    click("ward-tap")
    assert "Verre" in reading.inner_text()
    assert snapshot() == initial
    for _ in range(3):
        session = click("tick:1", "tick")
    assert bands.count() == 0
    click("ward-call")
    assert "brèche" in reading.inner_text()
    click("ward-tap")
    assert "bois" in reading.inner_text()
    assert snapshot() == session["save"]
    capture("oreille-cadre")
    click("isolate", "isolate_breach")
    target = [el.get_attribute("data-mark") for el in page.locator("[data-mark]").all()]
    assert len(target) == 3
    click("mark:" + target[0], "press_symbol")
    assert bands.count() == 1
    page.evaluate("""const k='abyssarium.1.settings'
        localStorage.setItem(k, JSON.stringify({...JSON.parse(localStorage.getItem(k)),
           motion:false,volume:0,textSize:'130'}))""")
    page.reload()
    click("load:auto", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    page.set_viewport_size({"width": 320, "height": 780})
    click("ward:1")
    assert bands.count() == 1
    assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    click("ward-call")
    assert "brèche" in reading.inner_text()
    for i in (1, 2):
        click("mark:" + target[i], "press_symbol")
        assert bands.count() == i + 1
    click("ward-call")
    assert "derrière" in reading.inner_text()
    capture("oreille-mobile")
    assert not errors, errors
    print("Pane, voice, glass and wood, saved seal, mute and reduced motion at 320px OK")


if __name__ == "__main__":
    run(journey, 1160, 765, scale=0.63, software_ui=True)
