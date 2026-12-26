"""Delegate one breach, suspend the round and finish the seal by hand."""
from smoke import controls, run


def watch(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()
    click("open:brief")
    click("watch")
    button("ward:1").wait_for()
    page.keyboard.press("u")
    click("open:myr")
    start = click("patrol", "wing_patrol")["state"]
    assert start["wing"]["scout"]["enabled"] and not start["sealed"]
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.suggested_filename.startswith("Abyssarium-Myr-")
    assert shot.value.path().read_bytes().startswith(b"\x89PNG")
    click("close")
    click("open:clock")
    rescued = click("tick:1", "tick")["state"]
    assert rescued["wing"]["scout"]["rescues"] == 1
    assert rescued["breaches"]["spectral"]["phase"] == "isolated"
    assert not rescued["sealed"] and rescued["credits"] == 430
    assert any(e.get("habitat") == "spectral" and "Myr" in e["message"] for e in rescued["incidents"])
    click("close")
    click("open:myr")
    capture("secours")
    stopped = click("patrol", "wing_patrol")["state"]["wing"]["scout"]
    assert not stopped["enabled"]
    click("close")
    page.reload()
    state = click("load:auto", "load")["state"]
    assert state["wing"]["scout"] == stopped
    click("open:clock")
    assert click("tick:3", "tick")["state"]["wing"]["scout"] == stopped
    click("close")
    click("open:myr")
    assert "Reprendre" in button("patrol").text_content()
    click("patrol", "wing_patrol")
    click("close")
    click("open:clock")
    resumed = click("tick:6", "tick")["state"]
    assert resumed["wing"]["scout"]["rounds"] >= 1
    assert resumed["wing"]["scout"]["rescues"] == 1
    click("close")
    click("open:myr")
    click("go:gallery")
    click("ward:1")
    page.locator('[data-progress="0"]').wait_for()
    click("mark:5")
    page.locator('[data-progress="1"]').wait_for()
    click("mark:0")
    page.locator('[data-progress="2"]').wait_for()
    final = click("mark:1", "press_symbol")["state"]
    assert final["sealed"] == 1 and not final["breaches"]
    assert final["credits"] == 430
    assert not errors, errors
    print("Myr portrait, emergency, pause, reload, resumed patrol and manual seal OK")


if __name__ == "__main__":
    run(watch)
