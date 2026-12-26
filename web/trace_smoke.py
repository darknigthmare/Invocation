"""Recover a broken pointer stroke, leave and return, reset and draw again."""
from smoke import controls, run


def tracing(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    start = click("new", "new")["state"]
    click("go:ritual")

    def draft():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).draft")

    def center(name):
        selector = ".trace-tip" if name == "tip" else f'[data-rune="{name}"]'
        box = page.locator(selector).bounding_box()
        return (box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)

    def draw(first, *rest):
        page.mouse.move(*center(first))
        page.mouse.down()
        for name in rest:
            page.mouse.move(*center(name), steps=3)
        page.mouse.up()

    click("trace")
    draw("origin", "form", "stability")
    validated = draft()
    assert validated["glyphs"] == ["origin", "form", "stability"]
    assert validated["path"] and not validated["partial"]
    click("trace")
    draw("stability", "form")
    partial = draft()
    assert partial["glyphs"] == validated["glyphs"] and partial["path"] == validated["path"]
    assert 0 < len(partial["partial"]) <= 300
    assert page.locator(".slate .lit").count() == 2
    draw("origin")
    assert draft() == partial
    assert "trop loin" in page.locator(".trace-title p").inner_text()
    capture("trace-interrompu")
    page.keyboard.press("Escape")
    assert button("invoke").is_enabled()
    click("trace")
    assert page.locator(".trace-tip").is_visible()
    click("cancel-trace")
    page.reload()
    restored = click("load:auto", "load")["state"]
    assert restored["inventory"] == start["inventory"]
    assert draft() == partial
    page.set_viewport_size({"width": 390, "height": 844})
    click("go:ritual")
    click("trace")
    assert page.locator(".slate .lit").count() == 2
    assert page.locator("#trace").evaluate("e => e.scrollWidth <= e.clientWidth")
    capture("trace-reprise")
    draw("tip", "origin")
    assert draft()["glyphs"] == ["stability", "form", "origin"]
    assert not draft()["partial"]
    print("Single gesture, interrupted stroke, reload and mobile resumption OK")

    click("trace")
    for event in ("pointercancel", "lostpointercapture"):
        page.mouse.move(*center("origin"))
        page.mouse.down()
        page.mouse.move(*center("form"))
        page.locator(".slate").dispatch_event(event, {"pointerId": 1})
        assert draft()["partial"]
        page.mouse.up()
        click("reset-trace")
        assert not draft()["partial"]
        assert not page.locator(".slate .lit").count()
        assert draft()["glyphs"] == ["stability", "form", "origin"]
    for name in ("form", "origin", "stability"):
        page.locator(f'[data-rune="{name}"]').press("Enter")
    assert draft()["glyphs"] == ["form", "origin", "stability"]
    assert button("invoke").is_enabled()
    assert not errors, errors
    print("Cancellation, lost capture, reset and keyboard input OK")


if __name__ == "__main__":
    run(tracing, 940, 620)
