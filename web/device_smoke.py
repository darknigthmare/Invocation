"""Configure room automata and verify the resulting outage in Chromium."""
from smoke import controls, run


def devices(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false,diagnostics:true}))""")
    page.reload()
    click("new", "new")
    page.locator("#loading").wait_for(state="hidden")
    page.keyboard.press("b")

    def selected(action):
        return button(action).get_attribute("aria-pressed") == "true"

    for key, default, value in (("feeder", 35, 50), ("cleaner", 35, 20), ("backup", 2, 1)):
        before = click("install:" + key, "install")["state"]
        assert selected(f"threshold:{key}:{default}")
        after = click(f"threshold:{key}:{value}", "set_threshold")["state"]
        assert selected(f"threshold:{key}:{value}")
        assert page.locator(".machines button:focus").get_attribute("data-act") == f"threshold:{key}:{value}"
        assert after["devices"]["physical"][key]["threshold"] == value
        assert after["clock"] == before["clock"] and after["credits"] == before["credits"]
    assert "après 1 h de panne" in page.locator(".machines").text_content()
    capture("seuils")
    page.set_viewport_size({"width": 360, "height": 720})
    assert page.locator(".machines .tabs button").evaluate_all(
        "buttons => buttons.length === 8 && buttons.every(b => b.clientHeight >= 40 && b.scrollWidth <= b.clientWidth)"
    )
    page.select_option('[data-field=room]', "spectral")
    click("install:feeder", "install")
    assert selected("threshold:feeder:35")
    click("threshold:feeder:25", "set_threshold")
    page.select_option('[data-field=room]', "physical")
    assert selected("threshold:feeder:50")
    capture("seuils-mobile")

    click("rooms")
    interrupted = click("power", "set_power")["state"]
    assert not interrupted["power"]["physical"]
    click("close")
    alarm = page.locator("#hud .alarm-detail")
    assert "1 alerte" in alarm.text_content() and "Panne · Enclos physique" in alarm.text_content()
    assert alarm.locator("small").text_content() == "Relais dans 1 h"
    capture("alerte-mobile")
    alarm.press("Enter")
    assert "Relais dans 1 h" in page.locator("#panel .alarm").text_content()
    click("go:devices")
    assert page.locator(".machines").text_content().count("Hors tension") == 2
    click("close")
    page.keyboard.press("F2")
    click("save:slot1")
    page.reload()
    click("open:saves")
    assert click("load:slot1", "load")["state"] == interrupted
    page.locator("#loading").wait_for(state="hidden")
    page.keyboard.press("b")
    assert selected("threshold:backup:1")
    click("rooms")
    restored = click("tick:3", "tick")["state"]
    assert restored["power"]["physical"] and restored["incidents"][-1]["type"] == "backup"
    assert restored["devices"]["physical"]["backup"]["last"] == interrupted["cycles"] + 1
    assert not errors, errors
    print("Room thresholds, mobile controls, persistence and relay countdown OK")


if __name__ == "__main__":
    run(devices)
