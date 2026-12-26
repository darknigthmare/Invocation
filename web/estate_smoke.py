"""Play through the greenhouse, a power failure and the estate log in Chromium."""
from smoke import controls, run


def estate(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    initial = click("new", "new")["state"]
    assert initial["clock"]["hour"] == 18
    click("open:estate")
    capture("plan")
    click("travel:garden")
    click("bed:0")
    sown = click("sow:moon", "sow")["state"]
    assert sown["plots"][0]["remaining"] == 4
    assert sown["credits"] == initial["credits"]
    grown = click("tick:4", "tick")["state"]
    assert grown["plots"][0]["ready"] and grown["clock"]["hour"] == 22
    capture("floraison")
    reaped = click("reap", "reap")["state"]
    assert reaped["plots"] == [None, None, None]
    assert reaped["inventory"]["MIN-001"] == initial["inventory"]["MIN-001"] + 2
    growing = click("sow:star", "sow")["state"]
    assert growing["plots"][0]["kind"] == "star"
    click("close")
    print("Greenhouse, time and inventory OK")

    click("open:estate")
    click("travel:habitat")
    click("tab:rooms")
    click("go:devices")
    installed = click("install:backup", "install")["state"]
    assert installed["credits"] == growing["credits"] - 95
    for enabled in (False, True):
        state = click("device:backup", "set_device")["state"]
        assert state["devices"]["physical"]["backup"]["enabled"] is enabled
        assert state["credits"] == installed["credits"]
    capture("automates")
    click("rooms")
    assert not click("power", "set_power")["state"]["power"]["physical"]
    result = click("tick:3", "tick")["state"]
    assert result["power"]["physical"]
    assert result["devices"]["physical"]["backup"] == {"enabled": True, "uses": 1, "last": 6}
    assert result["clock"]["day"] == 2 and result["clock"]["hour"] == 1
    assert [entry["type"] for entry in result["incidents"]] == [
        "sow", "ripe", "reap", "sow", "install", "set_device", "set_device", "outage", "backup",
    ]
    click("close")
    print("Relay, overnight outage and automatic intervention OK")

    click("open:pause")
    click("open:saves")
    click("save:slot1")
    page.reload()
    click("open:saves")
    restored = click("load:slot1", "load")["state"]
    assert restored == result
    assert restored["plots"][0]["growth"] == 0.25
    assert restored["clock"]["hour"] == 1
    click("open:estate")
    click("open:log")
    messages = page.locator("#panel .event p").all_text_contents()
    assert messages == [entry["message"] for entry in reversed(result["incidents"])]
    capture("registre")
    click("close")
    click("open:contracts")
    for reward in ("garden", "mechanic", "watch"):
        assert button("claim:" + reward).is_enabled()
    assert button("claim:herbarium").is_disabled()
    click("close")
    click("go:habitat")
    click("tab:rooms")
    page.select_option('[data-field=room]', "spectral")
    assert not click("power", "set_power")["state"]["power"]["spectral"]
    click("close")
    click("open:log")
    page.locator("#panel .alarm:visible").first.click()
    assert page.locator("[data-field=room]").input_value() == "spectral"
    assert click("power", "set_power")["state"]["power"]["spectral"]
    click("close")
    assert not page.locator("#hud .alarm").count()
    assert not errors, errors
    print("Manual save, reload, log and contracts OK")


if __name__ == "__main__":
    run(estate, 1100, 720)
