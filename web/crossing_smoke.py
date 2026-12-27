"""Both oaths, the physical gates and return after a save in the middle of the constellation."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(160000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("ERROR", m.text[:280]) if m.type == "error" else None)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.7',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()

    def trail(text):
        page.wait_for_function(
            "s=>document.querySelector('#trail-label')?.textContent.startsWith(s)", arg=text)

    for side in [1, 2]:
        if side == 1:
            click("open:portal")
            click("realm:void")
        else:
            page.keyboard.press("p")
            click("realm:frost")
        start = click("oaths", "depart")["state"]
        assert start["expedition"]["fork"]["side"] == 0
        click("use")
        trail("Choisir")
        capture("arches-" + str(side))
        click("use")
        state = click("vow:" + str(side), "crossing")["state"]
        assert state["expedition"]["fork"]["side"] == side
        click("oath-hint")
        first = page.locator(".vow-lamp.suggested").get_attribute("data-act")
        state = click(first, "crossing")["state"]
        assert not state["crossing"]["open"]
        page.reload()
        resumed = click("load:auto", "load")["state"]
        assert resumed["expedition"] == state["expedition"]
        assert resumed["crossing"] == state["crossing"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        trail("Reprendre")
        if side == 2:
            page.set_viewport_size({"width": 390, "height": 844})
        click("use")
        assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        capture("feux-" + str(side))
        click("oath-hint")
        for _ in range(5):
            n = page.locator(".vow-lamp.suggested").get_attribute("data-act")
            state = click(n, "crossing")["state"]
            if state["crossing"]["open"]:
                break
        assert state["crossing"]["open"]
        page.set_viewport_size({"width": 1140, "height": 760})
        click("cross-bridge")
        trail("Recueillir")
        capture("rive-" + str(side))
        found = click("use", "collect")
        assert found["state"]["expedition"]["collected"] == [side]
        click("use")
        home = click("leave-rift", "return")["state"]
        assert home["expedition"] is None
        assert home["passages"][start["expedition"]["theme"]][str(side)] == 1
        expected = start["inventory"].copy()
        key = found["result"]
        expected[key] = expected.get(key, 0) + 1
        assert home["inventory"] == expected
        print("Retour par le pont", side, "un seul butin", key)
    assert not errors, errors


if __name__ == "__main__":
    run(journey, 1140, 760, scale=.54)
