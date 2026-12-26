"""Exercise the expedition loop against a built copy in headless Chromium."""
from smoke import controls, run


def expedition(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    click("open:portal")
    page.wait_for_selector(".destination")
    assert page.locator(".destination").count() == 3
    page.evaluate("document.fonts.ready")
    capture("atlas")
    page.set_viewport_size({"width": 390, "height": 844})
    click("realm:frost")
    assert page.locator(".body").evaluate("e => e.scrollWidth <= e.clientWidth")
    capture("mobile-atlas")
    page.set_viewport_size({"width": 940, "height": 620})
    click("realm:void")
    initial = click("depart", "depart")["state"]
    assert initial["expedition"] == {"theme": "void", "collected": []}
    capture("void")
    with page.expect_download() as photo:
        page.keyboard.press("F8")
    assert photo.value.suggested_filename.startswith("Abyssarium-void-")
    pixels = photo.value.path().read_bytes()
    assert pixels[:4] == b"\x89PNG"
    assert int.from_bytes(pixels[16:20], "big") >= page.viewport_size["width"]
    print("Portal entry OK")
    collected = []
    for i in range(3):
        click("use")
        page.wait_for_function(
            """document.querySelector('#trail-label')?.textContent.startsWith('Recueillir')"""
        )
        if i == 2:
            click("use")
            assert button("unlock").is_disabled()
            assert page.locator(".rune").first.evaluate(
                "e => Math.abs(e.offsetWidth-e.offsetHeight) <= 1"
            )
            capture("cadran")
            click("turn:1")
            page.keyboard.press("ArrowRight")
            click("ring:1")
            click("turn:-1")
            click("ring:2")
            click("turn:1")
            assert button("unlock").is_enabled()
        if i == 1:
            capture("eclat")
        response = click("unlock" if i == 2 else "use", "collect")
        collected.append(response["result"])
        assert response["state"]["expedition"]["collected"] == list(range(i + 1))
        assert page.locator(".discovery.found").count() == i + 1
        print("Recovered", collected[-1])
        if i == 0:
            click("bag")
            assert "Acquis" in page.locator("#panel").inner_text()
            click("close")
            page.keyboard.press("F2")
            click("save:slot1")
            page.reload()
            click("open:saves")
            restored = click("load:slot1", "load")["state"]
            assert restored["expedition"] == response["state"]["expedition"]
            page.wait_for_function("document.querySelector('.trail')?.textContent.includes('m')")
            assert page.locator(".finds").inner_text() == "1 / 3"
    assert collected == ["POU-001", "ANA-002", "COS-004"]
    click("use")
    paid = click("leave-rift", "return")
    assert paid["result"] == {"theme": "void", "count": 3, "bonus": 60}
    state = paid["state"]
    for item in collected:
        assert state["inventory"][item] == initial["inventory"].get(item, 0) + 1
    page.keyboard.press("c")
    paid = click("claim:expedition", "claim")
    assert paid["state"]["credits"] == initial["credits"] + 100
    assert button("claim:expedition").is_disabled()
    click("close")
    print("Lock, bonuses and contract OK")
    for theme in ("inferno", "frost"):
        page.keyboard.press("p")
        click("realm:" + theme)
        if theme == "inferno":
            capture("portail")
        trip = click("depart", "depart")["state"]
        assert trip["expedition"]["theme"] == theme
        capture(theme)
        if theme == "frost":
            # Leaving at an uncollected shard used to keep its focus in the hall.
            click("use")
            page.wait_for_function(
                """document.querySelector('#trail-label')?.textContent.startsWith('Recueillir')"""
            )
        click("return")
        assert click("leave-rift", "return")["result"]["bonus"] == 0
        button("go:portal").wait_for(state="visible")
        assert button("go:portal").is_visible()
    assert not errors, errors
    print("Three worlds, navigation, manual puzzle, saving and return OK")


if __name__ == "__main__":
    run(expedition, 1280, 800)
