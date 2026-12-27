"""Play a full custom shift and check the field guide on a clean profile."""
from smoke import controls, run


def relief(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()
    click("open:grimoire")
    click("tab:heraldry")
    menu = page.locator('select[data-field="folio"]')
    assert menu.locator("option").count() == 212
    menu.select_option("COS-1")
    assert page.locator(".house-emblem").is_visible()
    assert not button("target:COS-1").count()
    capture("blasons")
    click("close")
    click("open:brief")
    page.locator(".relief summary").click()
    page.select_option("#relief-count", "3")
    page.check("#relief-outage")
    page.check("#relief-scarce")
    page.locator(".relief").scroll_into_view_if_needed()
    capture("personnaliser")
    print("Guide and rules OK")
    state = click("relief", "new")["state"]
    assert state["relief"]["count"] == 3 and not state["power"]["spectral"]
    assert state["inventory"]["MIN-002"] == 1
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    capture("menace")
    page.keyboard.press("u")
    click("open:myr")
    click("patrol", "wing_patrol")
    click("priority:outage", "wing_orders")
    state = click("support", "wing_orders")["state"]
    assert state["patrolQueue"][0] == "spectral"
    page.locator('[data-act="priority:outage"][aria-pressed=true]').wait_for()
    capture("ordres")
    state = click("tick:1", "tick")["state"]
    assert len(state["patrolQueue"]) == 1 and state["inventory"]["MIN-002"] == 0
    assert state["wing"]["scout"]["assists"] == 1
    state = click("tick:1", "tick")["state"]
    assert not state["patrolQueue"] and state["wing"]["scout"]["rescues"] == 2
    print("Two patrols and one assist OK")
    click("go:gallery")
    click("ward:1")
    click("ward-power", "set_power")
    click("close")
    page.reload()
    state = click("load:auto", "load")["state"]
    assert state["wing"]["scout"]["priority"] == "outage"
    button("ward:1").wait_for()
    assert state["power"]["spectral"]
    for i, room in enumerate(["physical", "spectral", "Enclos des braises"]):
        click(f"ward:{i}")
        for mark in state["breaches"][room]["target"]:
            state = click(f"mark:{mark}", "press_symbol")["state"]
        assert room not in state["relief"]["pending"]
        click("close")
    click("open:report")
    assert page.locator(".shift-list .done").count() == 2
    click("open:contracts")
    state = click("claim:warden", "claim")["state"]
    page.locator('#panel[data-page="report"]').wait_for()
    assert page.locator(".shift-list .done").count() == 3 and state["credits"] == 470
    capture("rapport")
    assert not errors, errors
    print("Three seals, power, reload, report and reward OK")


if __name__ == "__main__":
    run(relief, 1280, 900)
